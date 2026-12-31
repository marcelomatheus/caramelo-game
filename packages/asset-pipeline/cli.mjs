#!/usr/bin/env node
import path from 'node:path';
import {writeFile} from 'node:fs/promises';
import {inspectGLB} from './glb.mjs';
import {repoRoot,readManifest,validateManifest} from './manifest.mjs';

const [command,...args]=process.argv.slice(2);
const print=v=>console.log(JSON.stringify(v,null,2));
try{
  if(command==='inspect'&&args.length===1) print(await inspectGLB(args[0]));
  else if(command==='validate'&&args.length===1) print(await validateManifest(await readManifest(args[0])));
  else if(command==='optimize'&&(args.length===2||(args.length===3&&args[2]==='--meshopt'))){
    const [input,output,flag]=args;
    if(path.resolve(input)===path.resolve(output))throw Error('Refusing in-place optimization; preserve source GLB');
    const before=await inspectGLB(input);
    let optimize;
    try{({optimize}=await import('../../tools/validation/asset-optimizer/optimize.mjs'))}
    catch(error){throw Error('Install optional optimizer: cd tools/validation/asset-optimizer && npm ci. '+error.message)}
    await optimize(input,output,{meshopt:flag==='--meshopt'});
    const after=await inspectGLB(output);
    if(JSON.stringify([...before.clips].sort())!==JSON.stringify([...after.clips].sort())||before.skins!==after.skins)throw Error('Optimization altered animation clip IDs or skin count: discard output');
    print({before,after,deltaBytes:after.bytes-before.bytes});
  }else if(command==='manifest'&&args.length===6){
    const [input,id,license,credit,method,outputFile]=args;
    const values=await inspectGLB(input);
    const manifest={id,status:'prototype',source:{method,url:null,license,credit},output:{uri:path.relative(repoRoot,path.resolve(input)).replaceAll(path.sep,'/'),sha256:values.sha256,bytes:values.bytes,triangles:values.triangles,materials:values.materials},textures:values.textures,lod:[],clips:values.clips,scale:'meters',review:'pending'};
    await validateManifest(manifest);
    await writeFile(outputFile,JSON.stringify(manifest,null,2)+'\n',{flag:'wx'});
    print(manifest);
  }else throw Error('Usage:\n  node packages/asset-pipeline/cli.mjs inspect <file.glb>\n  node packages/asset-pipeline/cli.mjs validate <manifest.json>\n  node packages/asset-pipeline/cli.mjs optimize <source.glb> <out.glb> [--meshopt]\n  node packages/asset-pipeline/cli.mjs manifest <file.glb> <id> <license> <credit> <original-method> <new-manifest.json>');
}catch(error){console.error('Asset pipeline:',error.message);process.exitCode=1}
