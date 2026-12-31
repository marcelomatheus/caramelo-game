import type { Bounds2, Vec3 } from '@caramelo/shared';
export const VILLAGE_BOUNDS: Bounds2 = { minX: -31, maxX: 31, minZ: -26, maxZ: 26 };
export const VILLAGE_MARKERS: Readonly<Record<string, Vec3>> = {
  spawn: [0, 0, 12], moto: [0, 0, 4], bread: [-5.9, 0, -9],
  territory: [-20, 0, 9], scent: [8.5, 0, 8], miguel: [14, 0, -13],
  shelter: [19, 0, -10], bridge: [-23, 0, 0], feira: [22, 0, 4.8],
  home: [-5.9, 0, 17.7]
};
export const BUILDINGS = [
  {id:'padaria',x:-12.3,z:-9,yaw:Math.PI/2,w:6.4,d:7.2,h:3.1,tone:'sand'},
  {id:'casa-menta',x:-12.5,z:-19,yaw:Math.PI/2,w:6.5,d:7,h:2.9,tone:'mint'},
  {id:'casa-rosa',x:-12.3,z:17.8,yaw:Math.PI/2,w:6.6,d:7,h:2.8,tone:'rose'},
  {id:'casa-amarela',x:-14.2,z:8.0,yaw:0,w:6.2,d:5.6,h:2.85,tone:'ochre'},
  {id:'casa-azul',x:13.1,z:10.4,yaw:-Math.PI/2,w:6.5,d:6.5,h:2.9,tone:'blue'},
  {id:'casa-areia',x:13.2,z:20.0,yaw:-Math.PI/2,w:7,d:7,h:2.95,tone:'sand'},
  {id:'casa-fundo',x:22.9,z:19.9,yaw:Math.PI,w:7.5,d:6,h:2.8,tone:'mint'},
  {id:'abrigo',x:25.0,z:-12.1,yaw:-Math.PI/2,w:8.4,d:6,h:3.7,tone:'blue'}
] as const;
export function buildingBounds(b:{x:number;z:number;w:number;d:number;yaw:number}):Bounds2 {
  const c=Math.abs(Math.cos(b.yaw)),s=Math.abs(Math.sin(b.yaw));
  const rx=(b.w*c+b.d*s)/2,rz=(b.w*s+b.d*c)/2;
  return {minX:b.x-rx,maxX:b.x+rx,minZ:b.z-rz,maxZ:b.z+rz};
}
export function contains(bounds:Bounds2,x:number,z:number,margin=0):boolean {
  return x>=bounds.minX-margin&&x<=bounds.maxX+margin&&z>=bounds.minZ-margin&&z<=bounds.maxZ+margin;
}
