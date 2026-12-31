import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {inspectGLB,parseGLB} from './glb.mjs';
import {readManifest,validateManifest,repoRoot} from './manifest.mjs';
const fixture=path.join(repoRoot,'benchmarks/renderers/public/dog-proxy.glb');
const manifestFile=path.join(repoRoot,'assets/manifests/fixtures/dog-proxy.json');
test('inspects original skinned fixture and matches manifest',async()=>{
  const inspected=await inspectGLB(fixture);
  assert.equal(inspected.triangles,1176);assert.equal(inspected.skins,1);assert.deepEqual(inspected.clips,['run']);
  const verified=await validateManifest(await readManifest(manifestFile));assert.equal(verified.sha256,inspected.sha256);
});
test('rejects truncated/corrupt binary',async()=>{
  const source=await readFile(fixture);assert.throws(()=>parseGLB(source.subarray(0,40)),/length mismatch/);assert.throws(()=>parseGLB(Buffer.alloc(20)),/header/);
});
test('rejects missing license and unresolved provenance',async()=>{
  const manifest=await readManifest(manifestFile);manifest.source.license=null;
  await assert.rejects(validateManifest(manifest),/license\/provenance/);
  manifest.source.license='unknown';await assert.rejects(validateManifest(manifest),/license\/provenance/);
});
test('rejects missing file, path traversal, and altered hash',async()=>{
  const manifest=await readManifest(manifestFile);manifest.output.uri='missing/file.glb';
  await assert.rejects(validateManifest(manifest),/ENOENT/);
  manifest.output.uri='../outside.glb';await assert.rejects(validateManifest(manifest),/inside repo/);
  const fresh=await readManifest(manifestFile);fresh.output.sha256='f'.repeat(64);await assert.rejects(validateManifest(fresh),/sha256 mismatch/)
});
test('rejects falsified clip stats and excessive geometry budget',async()=>{
  const manifest=await readManifest(manifestFile);manifest.clips=['idle'];await assert.rejects(validateManifest(manifest),/Clip manifest/);
  const fresh=await readManifest(manifestFile);fresh.budget={maxTriangles:10};await assert.rejects(validateManifest(fresh),/Triangle budget/);
});
test('rejects a planned placeholder as shipping manifest',async()=>{
  const manifest=await readManifest(manifestFile);manifest.status='planned';await assert.rejects(validateManifest(manifest),/approved\/prototype/);
});
