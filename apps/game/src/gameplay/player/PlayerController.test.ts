import {describe,it,expect} from 'vitest';
import type {Application,Entity} from 'playcanvas';
import type {Bounds2,Vec3} from '@caramelo/shared';
import {GameEvents} from '../../core/EventBus';
import {PlayerController} from './PlayerController';
import {insideWall} from './collision';
import type {GroundSampler} from './groundMotion';

const bounds:Bounds2={minX:-6,maxX:6,minZ:-6,maxZ:6};
const dt=1/60;
function createController(sampleGround?:GroundSampler,colliders:Bounds2[]=[],spawn:Vec3=[0,0,0]){
  let actorPose:Vec3=[0,0,0];
  const actor={setPosition:(x:number,y:number,z:number)=>{actorPose=[x,y,z]},setEulerAngles:()=>{},destroy:()=>{}} as unknown as Entity;
  const camera={setPosition:()=>{},lookAt:()=>{}} as unknown as Entity;
  const app={graphicsDevice:{canvas:{}}} as unknown as Application;
  const events=new GameEvents();
  const controller=new PlayerController(app,{actor,camera,events,spawn,bounds,colliders,sampleGround});
  controller.respawn('test');
  return {controller,events,actorPose:()=>actorPose};
}
describe('PlayerController with optional terrain',()=>{
  it('lands jumps on a ramp, emits only the accepted jump action, and grounds saved Y on respawn',()=>{
    const height=(x:number)=>1+x*.3;
    const {controller,events,actorPose}=createController(height);
    let jumps=0;events.on('player.action',({action})=>{if(action==='jump')jumps++});
    controller.setMoveOverride({x:1,z:0});controller.input.key('Space',true);
    controller.fixedUpdate(dt);
    expect(controller.isGrounded()).toBe(false);
    controller.input.key('Space',false);controller.input.key('Space',true);
    let maxAirborne=0;
    for(let i=0;i<80;i++){
      controller.fixedUpdate(dt);const [x,y]=controller.position();
      maxAirborne=Math.max(maxAirborne,y-height(x));
    }
    expect(jumps).toBe(1);expect(maxAirborne).toBeGreaterThan(.5);
    expect(controller.isGrounded()).toBe(true);
    const [x,y]=controller.position();expect(y).toBeCloseTo(height(x));
    controller.setSpawn([2,100,1]);controller.respawn('save');
    expect(controller.position()).toEqual([2,1.6,1]);expect(actorPose()).toEqual(controller.position());
    expect(controller.speed).toBe(0);expect(controller.isGrounded()).toBe(true);
  });
  it('preserves flat ground at authored height, invalid move override does not poison position',()=>{
    const {controller}=createController(undefined,[],[0,2,0]);
    controller.setSpawn([2,50,1]);controller.respawn('checkpoint');
    controller.setMoveOverride({x:NaN,z:0});controller.fixedUpdate(dt);
    expect(controller.position()).toEqual([2,2,1]);
  });
  it('does not advance or lose vertical momentum while disabled; jump resumes from same position',()=>{
    const {controller}=createController();
    controller.input.key('Space',true);controller.fixedUpdate(dt);
    const before=controller.position();expect(before[1]).toBeGreaterThan(0);
    controller.setEnabled(false);
    for(let i=0;i<10;i++)controller.fixedUpdate(dt);
    expect(controller.position()).toEqual(before);
    controller.setEnabled(true);controller.fixedUpdate(dt);
    expect(controller.position()[1]).toBeGreaterThan(before[1]);
  });
  it('replays 20 minutes at fixed 60 Hz without tunneling, speed overflow or divergence',()=>{
    const walls=[{minX:-.2,maxX:.2,minZ:-2,maxZ:2}];
    const replay=()=>{
      const {controller}=createController((x,z)=>(x+z)*.11,walls,[0,0,4]);
      controller.input.key('ShiftLeft',true);
      for(let tick=0;tick<20*60*60;tick++){
        if(tick%120===0){
          const dir=(tick/120)%4;controller.setMoveOverride({x:dir===0?1:dir===2?-1:0,z:dir===1?1:dir===3?-1:0});
          controller.input.key('Space',false);controller.input.key('Space',true);
        }
        controller.fixedUpdate(dt);
        if(tick%60===0){
          const [x,y,z]=controller.position();
          expect([x,y,z].every(Number.isFinite)).toBe(true);
          expect(Math.abs(x)).toBeLessThanOrEqual(5.66+1e-7);expect(Math.abs(z)).toBeLessThanOrEqual(5.66+1e-7);
          expect(insideWall({x,z},walls,.34)).toBe(false);expect(y+1e-7).toBeGreaterThanOrEqual((x+z)*.11);
          expect(controller.speed).toBeLessThanOrEqual(6.5+1e-6);
        }
      }
      return controller.position();
    };
    expect(replay()).toEqual(replay());
  });
});
