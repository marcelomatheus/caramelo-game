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

/** Treat region edges as planes during the sweep, not just at the end.
 * This prevents rounding a wall via forbidden space outside the region. */
function boundaryHit(from:Point2,delta:Point2,b:Bounds2,radius:number):Hit2|null {
  const candidates:Hit2[]=[];
  const check=(start:number,d:number,min:number,max:number,isX:boolean)=>{
    if(d < -EPS && start+d<min){candidates.push({time:Math.max(0,(min-start)/d),nx:isX?1:0,nz:isX?0:1});}
    else if(d > EPS && start+d>max){candidates.push({time:Math.max(0,(max-start)/d),nx:isX?-1:0,nz:isX?0:-1});}
  };
  check(from.x,delta.x,b.minX+radius,b.maxX-radius,true);
  check(from.z,delta.z,b.minZ+radius,b.maxZ-radius,false);
  return candidates.sort((a,b)=>a.time-b.time)[0]??null;
}

export function insideWall(p:Point2,colliders:readonly Bounds2[],radius:number):boolean {
  return colliders.some(raw=>p.x>raw.minX-radius&&p.x<raw.maxX+radius&&p.z>raw.minZ-radius&&p.z<raw.maxZ+radius);
}
function validPoint(p:Point2,bounds:Bounds2,colliders:readonly Bounds2[],radius:number):boolean {
  return Number.isFinite(p.x)&&Number.isFinite(p.z)&&p.x>=bounds.minX+radius&&p.x<=bounds.maxX-radius&&p.z>=bounds.minZ+radius&&p.z<=bounds.maxZ-radius&&!insideWall(p,colliders,radius);
}

/** Return a genuinely unoccupied respawn point, even if de-overlap is trapped
 * by adjacent walls / region edges. Prefer requested, then authored fallback.
 * Last resort uses the rectangular free-space partition from all wall edges. */
export function safeSpawn(requested:Point2,fallback:Point2,radius:number,bounds:Bounds2,colliders:readonly Bounds2[]):Point2|null {
  if(bounds.maxX-bounds.minX<2*radius||bounds.maxZ-bounds.minZ<2*radius)return null;
  const wanted={x:Number.isFinite(requested.x)?requested.x:fallback.x,z:Number.isFinite(requested.z)?requested.z:fallback.z};
  for(const origin of [wanted,fallback]){
    const p=sweepCircle(origin,{x:0,z:0},radius,bounds,colliders);
    if(validPoint(p,bounds,colliders,radius))return p;
  }
  const center=clampToBounds(wanted,bounds,radius);
  const xs=new Set([center.x,bounds.minX+radius,bounds.maxX-radius]);
  const zs=new Set([center.z,bounds.minZ+radius,bounds.maxZ-radius]);
  for(const raw of colliders){
    const b=expand(raw,radius);
    for(const x of [b.minX,b.maxX])if(x>=bounds.minX+radius&&x<=bounds.maxX-radius)xs.add(x);
    for(const z of [b.minZ,b.maxZ])if(z>=bounds.minZ+radius&&z<=bounds.maxZ-radius)zs.add(z);
  }
  // Closest free point of the axis-aligned partition lies at an edge or at
  // the requested coordinate. Search only candidates closer than the best.
  let best:Point2|null=null,bestDist=Infinity;
  const sortedX=[...xs].sort((a,b)=>Math.abs(a-center.x)-Math.abs(b-center.x));
  const sortedZ=[...zs].sort((a,b)=>Math.abs(a-center.z)-Math.abs(b-center.z));
  for(const x of sortedX){
    const x2=(x-center.x)**2;if(x2>bestDist)break;
    for(const z of sortedZ){
      const distance=x2+(z-center.z)**2;if(distance>=bestDist)break;
      if(validPoint({x,z},bounds,colliders,radius)){best={x,z};bestDist=distance;}
    }
  }
  return best;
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
    const wall=firstCollision(pos,d,colliders,radius),edge=boundaryHit(pos,d,bounds,radius);
    const hit=edge&&(!wall||edge.time<wall.time)?edge:wall;
    if(!hit){pos={x:pos.x+d.x,z:pos.z+d.z};break}
    const t=Math.max(0,hit===edge?hit.time:hit.time-EPS);
    pos={x:pos.x+d.x*t,z:pos.z+d.z*t};
    d={x:d.x*(1-hit.time),z:d.z*(1-hit.time)};
    const dot=d.x*hit.nx+d.z*hit.nz;
    if(dot<0){d.x-=dot*hit.nx;d.z-=dot*hit.nz}
  }
  return clampToBounds(pos,bounds,radius);
}
