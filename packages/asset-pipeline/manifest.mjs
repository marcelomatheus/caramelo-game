import path from 'node:path';
import {realpath,readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {inspectGLB} from './glb.mjs';

export const repoRoot=fileURLToPath(new URL('../../',import.meta.url));
const fail=(message)=>{throw Error(message)};
const nonEmpty=(v)=>typeof v==='string'&&!!v.trim();
const unresolved=(v)=>!nonEmpty(v)||/^(unknown|tbd|todo|n\/a|none|unlicensed|pending|undefined|desconhecid[ao])$/i.test(v.trim());
function inRepo(root,p){
  const relative=path.relative(root,p);
  return relative!==''&&relative!=='..'&&!relative.startsWith('..'+path.sep)&&!path.isAbsolute(relative);
}
async function resolveArtifact(root,uri){
  if(typeof uri!=='string'||path.isAbsolute(uri)||uri.includes('\\')||uri.includes('://'))fail('output.uri must be a repo-relative path');
  const filename=path.resolve(root,uri);
  if(!inRepo(root,filename)||path.extname(filename).toLowerCase()!=='.glb')fail('output.uri must point inside repo to a GLB');
  const actual=await realpath(filename);
  if(!inRepo(await realpath(root),actual))fail('GLB escapes repository via symlink');
  return actual;
}
function positiveInt(value,label){if(!Number.isInteger(value)||value<=0)fail(label+' must be a positive integer')}
async function validateOutput(root,output,budget,manifestClips){
  if(!output||typeof output!=='object')fail('Missing output');
  if(!/^[a-f0-9]{64}$/.test(output.sha256??''))fail('Invalid SHA256');
  const inspected=await inspectGLB(await resolveArtifact(root,output.uri));
  for(const key of ['sha256','bytes','triangles','materials']){
    if(inspected[key]!==output[key])fail(key+' mismatch: expected '+output[key]+', actual '+inspected[key]);
  }
  if(!Array.isArray(manifestClips)||JSON.stringify([...manifestClips].sort())!==JSON.stringify([...inspected.clips].sort()))fail('Clip manifest does not match GLB');
  for(const name of ['maxBytes','maxTriangles','maxMaterials','maxTextureSize'])if(budget?.[name]!==undefined)positiveInt(budget[name],name);
  if(budget?.maxBytes!==undefined&&inspected.bytes>budget.maxBytes)fail('Byte budget exceeded');
  if(budget?.maxTriangles!==undefined&&inspected.triangles>budget.maxTriangles)fail('Triangle budget exceeded');
  if(budget?.maxMaterials!==undefined&&inspected.materials>budget.maxMaterials)fail('Material budget exceeded');
  if(budget?.maxTextureSize!==undefined&&inspected.textures.some(t=>!t.width||!t.height||Math.max(t.width,t.height)>budget.maxTextureSize))fail('Texture size unsupported or budget exceeded');
  if(budget?.requiredClips!==undefined&&(!Array.isArray(budget.requiredClips)||budget.requiredClips.some(c=>!inspected.clips.includes(c))))fail('Required animation missing');
  if(budget?.requireSkin&&inspected.skins===0)fail('Skin budget requires a rig');
  if(budget?.allowedExtensions!==undefined){
    if(!Array.isArray(budget.allowedExtensions)||inspected.extensionsRequired.some(ext=>!budget.allowedExtensions.includes(ext)))fail('Required glTF extension not allowed by budget');
  }
  return inspected;
}
/** Shipping/preview manifest validation; planned/reference-only catalogue entries deliberately fail. */
export async function validateManifest(manifest,root=repoRoot){
  if(typeof manifest?.id!=='string'||!/^[a-z0-9][a-z0-9._-]*$/.test(manifest.id))fail('Invalid asset id');
  if(!['approved','prototype'].includes(manifest.status))fail('Only approved/prototype assets can be validated; planned/reference-only are not shipping assets');
  if(unresolved(manifest.source?.method)||unresolved(manifest.source?.license)||unresolved(manifest.source?.credit))fail('Missing or unresolved license/provenance/credit');
  if(!/^original(?:-|$)/.test(manifest.source.method)&&(!nonEmpty(manifest.source.url)||!/^https:\/\//.test(manifest.source.url)))fail('External asset needs HTTPS source URL');
  if(manifest.scale!=='meters')fail('Expected scale: meters');
  if(!Array.isArray(manifest.textures)||!Array.isArray(manifest.lod))fail('textures and lod must be arrays');
  const result=await validateOutput(root,manifest.output,manifest.budget,manifest.clips);
  if(JSON.stringify(manifest.textures)!==JSON.stringify(result.textures))fail('Texture manifest mismatch');
  for(const lod of manifest.lod)await validateOutput(root,lod.output,lod.budget,lod.clips);
  return {id:manifest.id,status:manifest.status,...result};
}
export async function readManifest(file){return JSON.parse(await readFile(file,'utf8'))}
