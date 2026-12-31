import type { Bounds2 } from '@caramelo/shared';

export interface Point2 {x:number;z:number}
export interface Hit2 {time:number;nx:number;nz:number}
const EPS=1e-6;
const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
export function expand(bounds:Bounds2,radius:number):Bounds2 {
  return {minX:bounds.minX-radius,maxX:bounds.maxX+radius,minZ:bounds.minZ-radius,maxZ:bounds.maxZ+radius};
}

/** Segment-vs-AABB slab test. Exact contact moving away or parallel is not a new hit. */
export function segmentHit(from:Point2, delta:Point2, b:Bounds2):Hit2|null {
  let enter=-Infinity,exit=Infinity,nx=0,nz=0;
  const axis=(p:number,d:number,min:number,max:number,axisX:boolean):boolean=>{
    if(Math.abs(d)<EPS)return p>min+EPS && p<max-EPS;
    let a=(min-p)/d,c=(max-p)/d;
    let normal=-1;
    if(a>c){[a,c]=[c,a];normal=1}
    if(a>enter){enter=a;nx=axisX?normal:0;nz=axisX?0:normal}
    exit=Math.min(exit,c);
    return enter<=exit;
  };
  if(!axis(from.x,delta.x,b.minX,b.maxX,true)||!axis(from.z,delta.z,b.minZ,b.maxZ,false))return null;
  if(enter>1||exit<0||enter<-EPS)return null;
  if(nx*delta.x+nz*delta.z>=-EPS)return null;
  return {time:Math.max(0,enter),nx,nz};
}

export function firstCollision(from:Point2,delta:Point2,colliders:readonly Bounds2[],radius:number):Hit2|null {
  let nearest:Hit2|null=null;
  for(const b of colliders){
    const hit=segmentHit(from,delta,expand(b,radius));
    if(hit && (!nearest || hit.time<nearest.time))nearest=hit;
  }
  return nearest;
}

function clampToBounds(p:Point2,b:Bounds2,radius:number):Point2 {
  return {x:clamp(p.x,b.minX+radius,b.maxX-radius),z:clamp(p.z,b.minZ+radius,b.maxZ-radius)};
}

/** Conservative capsule-footprint sweep: Minkowski-expanded boxes and up to 4 sliding contacts.
 * Proxies are treated as vertical walls regardless of jump height. */
export function sweepCircle(start:Point2,delta:Point2,radius:number,bounds:Bounds2,colliders:readonly Bounds2[]):Point2 {
  let pos=clampToBounds(start,bounds,radius);
  // Recover a spawn that overlaps a wall by shortest exit; normally authored spawns never overlap.
  for(let pass=0;pass<4;pass++){
    let changed=false;
    for(const raw of colliders){
      const b=expand(raw,radius);
      if(pos.x<=b.minX||pos.x>=b.maxX||pos.z<=b.minZ||pos.z>=b.maxZ)continue;
      const distances=[pos.x-b.minX,b.maxX-pos.x,pos.z-b.minZ,b.maxZ-pos.z];
      const axis=distances.indexOf(Math.min(...distances));
      if(axis===0)pos.x=b.minX-EPS;
      else if(axis===1)pos.x=b.maxX+EPS;
      else if(axis===2)pos.z=b.minZ-EPS;
      else pos.z=b.maxZ+EPS;
      changed=true;
    }
    pos=clampToBounds(pos,bounds,radius);
    if(!changed)break;
  }
  let d={...delta};
  for(let i=0;i<4 && Math.hypot(d.x,d.z)>EPS;i++){
    const hit=firstCollision(pos,d,colliders,radius);
    if(!hit){pos={x:pos.x+d.x,z:pos.z+d.z};break}
    const t=Math.max(0,hit.time-EPS);
    pos={x:pos.x+d.x*t,z:pos.z+d.z*t};
    d={x:d.x*(1-hit.time),z:d.z*(1-hit.time)};
    const dot=d.x*hit.nx+d.z*hit.nz;
    if(dot<0){d.x-=dot*hit.nx;d.z-=dot*hit.nz}
  }
  return clampToBounds(pos,bounds,radius);
}
