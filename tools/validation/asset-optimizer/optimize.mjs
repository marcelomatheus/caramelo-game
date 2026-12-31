import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {dedup,prune,resample,weld,meshopt} from '@gltf-transform/functions';
import {MeshoptDecoder,MeshoptEncoder} from 'meshoptimizer';

export async function optimize(input,output,{meshopt:useMeshopt=false}={}){
  await Promise.all([MeshoptDecoder.ready,MeshoptEncoder.ready]);
  const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder});
  const document=await io.read(input);
  await document.transform(dedup(),weld(),resample(),prune({keepLeaves:true}));
  if(useMeshopt)await document.transform(meshopt({encoder:MeshoptEncoder,level:'medium'}));
  await io.write(output,document);
}
