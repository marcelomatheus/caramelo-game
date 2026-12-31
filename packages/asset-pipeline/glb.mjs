import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';

const fail=(message)=>{throw new Error(message)};
const uint=(v)=>Number.isInteger(v)&&v>=0;
const dataUri=(uri)=>typeof uri==='string'&&uri.startsWith('data:');
const checkArray=(v,label)=>Array.isArray(v)?v:fail(label+' must be an array');
const checkIndex=(arr,index,label)=>uint(index)&&index<arr.length?arr[index]:fail('Invalid '+label+' index '+index);

function imageSize(bytes,mime){
  if(mime==='image/png'&&bytes.length>=24&&bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))
    return {width:bytes.readUInt32BE(16),height:bytes.readUInt32BE(20)};
  if(mime==='image/ktx2'&&bytes.length>=28&&bytes.subarray(0,12).equals(Buffer.from([0xab,0x4b,0x54,0x58,0x20,0x32,0x30,0xbb,0x0d,0x0a,0x1a,0x0a])))
    return {width:bytes.readUInt32LE(20),height:bytes.readUInt32LE(24)};
  if(mime==='image/jpeg'&&bytes.length>4&&bytes[0]===255&&bytes[1]===216){
    const sof=new Set([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf]);
    let p=2;
    while(p+4<=bytes.length){
      if(bytes[p++]!==255)break;
      while(bytes[p]===255)p++;
      const marker=bytes[p++];
      if(marker===0xda||marker===0xd9)break;
      if(marker===1||(marker>=0xd0&&marker<=0xd7))continue;
      if(p+2>bytes.length)break;
      const n=bytes.readUInt16BE(p);
      if(n<2||p+n>bytes.length)break;
      if(sof.has(marker)&&n>=7)return {height:bytes.readUInt16BE(p+3),width:bytes.readUInt16BE(p+5)};
      p+=n;
    }
  }
  if(mime==='image/webp'&&bytes.length>=30&&bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP'){
    const mode=bytes.toString('ascii',12,16);
    if(mode==='VP8X')return {width:bytes.readUIntLE(24,3)+1,height:bytes.readUIntLE(27,3)+1};
    if(mode==='VP8 '&&bytes[23]===0x9d&&bytes[24]===1&&bytes[25]===0x2a)return {width:bytes.readUInt16LE(26)&0x3fff,height:bytes.readUInt16LE(28)&0x3fff};
    if(mode==='VP8L'&&bytes[20]===0x2f){const n=bytes.readUInt32LE(21);return {width:(n&0x3fff)+1,height:((n>>>14)&0x3fff)+1}}
  }
  return {width:null,height:null};
}

export function parseGLB(buffer){
  if(!Buffer.isBuffer(buffer)||buffer.length<20||buffer.toString('ascii',0,4)!=='glTF')fail('Invalid GLB magic/header');
  if(buffer.readUInt32LE(4)!==2)fail('Only GLB v2 supported');
  if(buffer.readUInt32LE(8)!==buffer.length)fail('GLB length mismatch');
  let offset=12,json=null,bin=null;
  while(offset<buffer.length){
    if(offset+8>buffer.length)fail('Truncated chunk header');
    const size=buffer.readUInt32LE(offset),type=buffer.readUInt32LE(offset+4);offset+=8;
    if(size%4!==0||offset+size>buffer.length)fail('Invalid GLB chunk length');
    if(!json&&type!==0x4e4f534a)fail('First chunk must be JSON');
    if(type===0x4e4f534a){if(json)fail('Duplicate JSON chunk');json=JSON.parse(buffer.toString('utf8',offset,offset+size))}
    if(type===0x004e4942){if(bin)fail('Duplicate BIN chunk');bin=buffer.subarray(offset,offset+size)}
    offset+=size;
  }
  if(!json||json.asset?.version!=='2.0')fail('Expected glTF 2.0 JSON');
  const buffers=checkArray(json.buffers??[],'buffers');
  for(const [i,b] of buffers.entries()){
    if(!uint(b.byteLength))fail('Invalid buffer length');
    if(b.uri&&!dataUri(b.uri))fail('GLB cannot reference external buffers');
    const virtualFallback=b.extensions?.EXT_meshopt_compression?.fallback===true&&(json.extensionsRequired??[]).includes('EXT_meshopt_compression');
    if(!b.uri&&!virtualFallback&&(i!==0||!bin||b.byteLength>bin.length||bin.length-b.byteLength>3))fail('Invalid embedded BIN buffer');
  }
  const views=checkArray(json.bufferViews??[],'bufferViews');
  for(const v of views){
    const b=checkIndex(buffers,v.buffer,'buffer');
    if(!uint(v.byteLength)||!uint(v.byteOffset??0)||(v.byteOffset??0)+v.byteLength>b.byteLength)fail('Invalid buffer view range');
    const compressed=v.extensions?.EXT_meshopt_compression;
    if(b.extensions?.EXT_meshopt_compression?.fallback===true&&!compressed)fail('Virtual Meshopt buffer requires compressed view');
    if(compressed){
      const source=checkIndex(buffers,compressed.buffer,'Meshopt buffer');
      if(!uint(compressed.byteOffset??0)||!uint(compressed.byteLength)||(compressed.byteOffset??0)+compressed.byteLength>source.byteLength)fail('Invalid Meshopt compressed view range');
    }
  }
  const accessors=checkArray(json.accessors??[],'accessors');
  for(const a of accessors){if(!uint(a.count))fail('Invalid accessor count');if(a.bufferView!==undefined)checkIndex(views,a.bufferView,'accessor bufferView')}
  let triangles=0,vertices=0,primitives=0;
  const materials=checkArray(json.materials??[],'materials');
  const meshes=checkArray(json.meshes??[],'meshes');
  for(const mesh of meshes)for(const p of checkArray(mesh.primitives,'primitives')){
    const position=checkIndex(accessors,p.attributes?.POSITION,'POSITION accessor');
    const count=p.indices!==undefined?checkIndex(accessors,p.indices,'indices accessor').count:position.count;
    const mode=p.mode??4;
    if(mode===4&&count%3!==0)fail('Triangle index/vertex count not divisible by 3');
    if(mode===4)triangles+=count/3;
    if(mode===5||mode===6)triangles+=Math.max(0,count-2);
    if(p.material!==undefined)checkIndex(materials,p.material,'material');
    vertices+=position.count;primitives++;
  }
  if(!meshes.length||!primitives)fail('No renderable mesh primitives');
  const textures=checkArray(json.images??[],'images').map((img,index)=>{
    let bytes,mime=img.mimeType;
    if(img.bufferView!==undefined){
      const v=checkIndex(views,img.bufferView,'image bufferView');
      if(v.buffer!==0||!bin)fail('Unsupported non-BIN image view');
      bytes=bin.subarray(v.byteOffset??0,(v.byteOffset??0)+v.byteLength);
    }else if(dataUri(img.uri)){
      const match=img.uri.match(/^data:([^;]+);base64,(.*)$/);
      if(!match)fail('Unsupported image data URI');
      mime=match[1];bytes=Buffer.from(match[2],'base64');
    }else fail('GLB cannot reference external images');
    return {name:img.name??'image-'+index,mime:mime??null,bytes:bytes.length,...imageSize(bytes,mime)};
  });
  const clips=checkArray(json.animations??[],'animations').map((a,index)=>{
    if(typeof a.name!=='string'||!a.name.trim())fail('Unnamed clip at index '+index);
    return a.name;
  });
  if(new Set(clips).size!==clips.length)fail('Duplicate clip names');
  return {bytes:buffer.length,sha256:createHash('sha256').update(buffer).digest('hex'),meshes:meshes.length,primitives,triangles,vertices,materials:materials.length,skins:(json.skins??[]).length,clips,textures,extensionsRequired:json.extensionsRequired??[],extensionsUsed:json.extensionsUsed??[]};
}

export async function inspectGLB(path){return parseGLB(await readFile(path))}
