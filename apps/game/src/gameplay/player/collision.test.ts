import {describe,it,expect} from 'vitest';
import {sweepCircle,segmentHit} from './collision';
const b={minX:-20,maxX:20,minZ:-20,maxZ:20};
const wall={minX:0,maxX:1,minZ:-4,maxZ:4};
describe('planar kinematic sweep',()=>{
  it('does not tunnel across a thin wall during a large delta',()=>{
    const pos=sweepCircle({x:-4,z:0},{x:10,z:0},.3,b,[wall]);
    expect(pos.x).toBeCloseTo(-.3,4);expect(pos.z).toBe(0)
  });
  it('slides along the wall while retaining tangential movement',()=>{
    const pos=sweepCircle({x:-2,z:-2},{x:4,z:3},.3,b,[wall]);
    expect(pos.x).toBeCloseTo(-.3,4);expect(pos.z).toBeCloseTo(1,4)
  });
  it('keeps the actor radius inside region bounds',()=>{
    expect(sweepCircle({x:18,z:0},{x:9,z:0},.3,b,[]).x).toBeCloseTo(19.7,8)
  });
  it('does not stop when moving away from contact',()=>{
    expect(segmentHit({x:0,z:0},{x:-2,z:0},wall)).toBeNull()
  });
  it('restores a spawn accidentally placed inside a collider',()=>{
    const pos=sweepCircle({x:.4,z:0},{x:0,z:0},.3,b,[wall]);expect(pos.x).toBeLessThan(-.3)
  });
});
