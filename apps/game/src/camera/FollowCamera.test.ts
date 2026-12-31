import {describe,it,expect} from 'vitest';
import type {Entity} from 'playcanvas';
import type {Vec3} from '@caramelo/shared';
import {FollowCamera,unobstructedArm} from './FollowCamera';
const wall={minX:-2,maxX:2,minZ:1.3,maxZ:1.9};
function cameraStub(){
  let pos:Vec3=[0,0,0],focus:Vec3=[0,0,0];
  const entity={setPosition:(x:number,y:number,z:number)=>{pos=[x,y,z]},lookAt:(x:number,y:number,z:number)=>{focus=[x,y,z]}} as unknown as Entity;
  return {entity,pos:()=>pos,focus:()=>focus,distance:()=>Math.hypot(pos[0]-focus[0],pos[1]-focus[1],pos[2]-focus[2])};
}
describe('terrain-aware follow camera',()=>{
  it('shortens immediately before a wall and eases back to the full arm when clear',()=>{
    const fake=cameraStub(),walls=[wall],follow=new FollowCamera(fake.entity,walls,()=>0);
    follow.update([0,0,0],1/60);
    const shortened=fake.distance();expect(shortened).toBeLessThan(1.4);expect(fake.pos()[2]).toBeLessThan(wall.minZ-.12);
    walls.length=0;follow.update([0,0,0],1/60);
    expect(fake.distance()).toBeGreaterThan(shortened);expect(fake.distance()).toBeLessThan(5.2);
    for(let i=0;i<60;i++)follow.update([0,0,0],1/60);
    expect(fake.distance()).toBeCloseTo(5.2,3);
  });
  it('avoids intersections along a steep rise behind the actor and resets distance on unobstructed spawn',()=>{
    const slope=(_x:number,z:number)=>z*1.6;
    const arm=unobstructedArm([0,.95,0],0,.5,5.2,[],slope);
    expect(arm).toBeLessThan(1.2);expect(arm).toBeGreaterThan(0);
    const fake=cameraStub(),follow=new FollowCamera(fake.entity,[],slope);
    follow.update([0,0,0],1/60);
    expect(fake.pos()[1]-slope(fake.pos()[0],fake.pos()[2])).toBeGreaterThanOrEqual(.16);
    follow.orbit(Math.PI/.004,0);follow.reset();follow.update([0,0,0],1/60);
    expect(fake.distance()).toBeCloseTo(5.2);
  });
  it('ignores invalid orbit and frame values, and recovers a lagging focus through a wall',()=>{
    const fake=cameraStub(),follow=new FollowCamera(fake.entity,[{minX:-.3,maxX:.3,minZ:-.5,maxZ:.5}]);
    follow.update([-1,0,0],1/60);follow.orbit(NaN,Infinity);
    follow.update([1,0,0],.06);
    expect(fake.focus()[0]).toBe(1);
    follow.update([1,0,0],NaN);
    expect(fake.pos().every(Number.isFinite)).toBe(true);
  });
});
