import {describe,it,expect} from 'vitest';
import {advanceGroundMotion,createGroundSampler,JUMP_VELOCITY,type GroundState} from './groundMotion';
import {safeSpawn,sweepCircle,insideWall} from './collision';

const dt=1/60;
const initial=(x=0,y=0,z=0):GroundState=>({x,y,z,verticalVelocity:0,grounded:true});
describe('deterministic heightfield locomotion',()=>{
  it('follows a continuous ramp uphill and downhill while grounded',()=>{
    const ramp=createGroundSampler(x=>x*.4,0);
    let s=initial();
    for(let i=0;i<60;i++)s=advanceGroundMotion(s,{x:s.x+.055,z:0},dt,ramp);
    expect(s.x).toBeCloseTo(3.3);expect(s.y).toBeCloseTo(1.32);expect(s.grounded).toBe(true);
    for(let i=0;i<60;i++)s=advanceGroundMotion(s,{x:s.x-.055,z:0},dt,ramp);
    expect(s.x).toBeCloseTo(0);expect(s.y).toBeCloseTo(0);expect(s.grounded).toBe(true);
  });
  it('stops before a steep rise without teleporting vertically or horizontally',()=>{
    const cliff=createGroundSampler(x=>x>.45?4:0,0);
    const s=advanceGroundMotion(initial(),{x:1,z:0},dt,cliff);
    expect(s.x).toBeLessThanOrEqual(.45);expect(s.y).toBe(0);expect(s.grounded).toBe(true);
  });
  it('walks off a steep drop, falls, and lands at the new height',()=>{
    const drop=createGroundSampler(x=>x>=1?-2:0,0);
    let s=advanceGroundMotion(initial(.9),{x:1.02,z:0},dt,drop);
    expect(s.x).toBeCloseTo(1.02);expect(s.y).toBeGreaterThan(-.1);expect(s.grounded).toBe(false);
    for(let i=0;i<60;i++)s=advanceGroundMotion(s,{x:s.x,z:s.z},dt,drop);
    expect(s.y).toBe(-2);expect(s.verticalVelocity).toBe(0);expect(s.grounded).toBe(true);
  });
  it('takes off from an elevated ramp and lands on its changing ground, not original spawn height',()=>{
    const ramp=createGroundSampler(x=>2+x*.25,0);
    let s:GroundState={...initial(0,2),grounded:false,verticalVelocity:JUMP_VELOCITY};
    let peak=s.y;
    for(let i=0;i<90;i++){
      s=advanceGroundMotion(s,{x:s.x+.025,z:0},dt,ramp);peak=Math.max(peak,s.y);
      expect(s.y+1e-8).toBeGreaterThanOrEqual(ramp(s.x,s.z));
    }
    expect(peak).toBeGreaterThan(2.6);expect(s.x).toBeGreaterThan(2);
    expect(s.grounded).toBe(true);expect(s.y).toBeCloseTo(ramp(s.x,s.z));
  });
  it('has an authored finite flat fallback and rejects nonpositive/nonfinite steps',()=>{
    const sample=createGroundSampler(()=>NaN,3);
    expect(sample(10,20)).toBe(3);
    expect(createGroundSampler(undefined,NaN)(0,0)).toBe(0);
    const s=initial(0,3);
    expect(advanceGroundMotion(s,{x:1,z:0},NaN,sample)).toEqual(s);
  });
});
describe('safe respawn and region edge sweep',()=>{
  const bounds={minX:-5,maxX:5,minZ:-5,maxZ:5};
  it('falls back to authored clear spawn if a save is trapped against an edge',()=>{
    const wall={minX:3.8,maxX:5,minZ:-5,maxZ:5};
    const p=safeSpawn({x:4.8,z:0},{x:0,z:0},.34,bounds,[wall]);
    expect(p).not.toBeNull();expect(insideWall(p!,[wall],.34)).toBe(false);
    expect(p!.x).toBeLessThan(3.8);
  });
  it('returns null for an entirely obstructed or too narrow region',()=>{
    expect(safeSpawn({x:0,z:0},{x:0,z:0},.34,bounds,[bounds])).toBeNull();
    const narrow={...bounds,maxX:-4.8};
    expect(safeSpawn({x:0,z:0},{x:0,z:0},.34,narrow,[])).toBeNull();
  });
  it('cannot go around a wall touching the region edge by travelling outside the bounds',()=>{
    const barrier={minX:-5,maxX:-4,minZ:-.2,maxZ:.2};
    const start={x:-4.4,z:-3};
    const p=sweepCircle(start,{x:-20,z:8},.34,bounds,[barrier]);
    expect(p.x).toBeGreaterThanOrEqual(-4.66-1e-8);expect(p.z).toBeLessThan(-.54+1e-5);
    expect(insideWall(p,[barrier],.34)).toBe(false);
  });
});
