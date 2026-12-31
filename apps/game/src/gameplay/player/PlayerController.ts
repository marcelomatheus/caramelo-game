import * as pc from 'playcanvas';
import type { Bounds2, GameSystem, Id, PlayerPort, Vec3 } from '@caramelo/shared';
import type { GameEvents } from '../../core/EventBus';
import { FollowCamera } from '../../camera/FollowCamera';
import { KeyboardInput } from '../../input/KeyboardInput';
import { insideWall, safeSpawn, sweepCircle, type Point2 } from './collision';
import { advanceGroundMotion, createGroundSampler, JUMP_VELOCITY, type GroundSampler } from './groundMotion';

export interface PlayerOptions {
  actor?:pc.Entity;
  spawn:Vec3;
  bounds:Bounds2;
  colliders:Bounds2[];
  camera:pc.Entity;
  events:GameEvents;
  /** Optional world-space height field. Must return finite metres (flat fallback otherwise). */
  sampleGround?:GroundSampler;
}
const turn=(start:number,target:number,dt:number)=>{
  const difference=Math.atan2(Math.sin(target-start),Math.cos(target-start));
  return start+difference*(1-Math.exp(-15*dt));
};
const RADIUS=.34;

function makePlaceholder(){
  const actor=new pc.Entity('Caramelo placeholder');
  const fur=new pc.StandardMaterial();fur.diffuse=new pc.Color(.80,.44,.16);fur.update();
  const dark=new pc.StandardMaterial();dark.diffuse=new pc.Color(.18,.1,.05);dark.update();
  const cream=new pc.StandardMaterial();cream.diffuse=new pc.Color(.96,.82,.59);cream.update();
  const make=(name:string,x:number,y:number,z:number,sx:number,sy:number,sz:number,mat:pc.StandardMaterial)=>{
    const e=new pc.Entity(name);e.addComponent('render',{type:'sphere'});if(e.render)e.render.material=mat;
    e.setLocalPosition(x,y,z);e.setLocalScale(sx,sy,sz);actor.addChild(e);
  };
  make('body',0,.56,0,.57,.53,1.03,fur);
  make('chest',0,.57,.33,.51,.61,.46,cream);
  make('head',0,.82,.55,.53,.53,.5,fur);
  make('muzzle',0,.73,.79,.32,.25,.3,cream);
  make('nose',0,.77,.94,.14,.1,.1,dark);
  make('ear left',-.22,.84,.5,.18,.42,.2,dark);make('ear right',.22,.84,.5,.18,.42,.2,dark);
  make('eye left',-.15,.87,.75,.08,.08,.05,dark);make('eye right',.15,.87,.75,.08,.08,.05,dark);
  for(const x of [-.17,.17])for(const z of [-.34,.34])make('paw',x,.21,z,.19,.43,.2,fur);
  make('tail',0,.74,-.59,.12,.31,.41,fur);
  return {actor,materials:[fur,cream,dark]};
}

/** Actor convention: Y up; +Z faces forward; spawn is ground contact, scales in metres.
 * WASD is camera relative; hold left mouse and drag to orbit. */
export class PlayerController implements PlayerPort,GameSystem {
  readonly actor:pc.Entity;
  readonly input:KeyboardInput;
  readonly followCamera:FollowCamera;
  private materials:pc.StandardMaterial[]=[];
  private readonly heightAt:GroundSampler;
  private spawn:Vec3;
  private current:[number,number,number];
  private previous:[number,number,number];
  private velocity:Point2={x:0,z:0};
  private verticalVelocity=0;
  private heading=0;
  private movingSpeed=0;
  private enabled=true;
  private grounded=true;
  private initialized=false;
  private override:Point2|null=null;
  constructor(private app:pc.Application,private options:PlayerOptions){
    const fallback=options.actor?null:makePlaceholder();
    this.actor=options.actor??fallback!.actor;this.materials=fallback?.materials??[];
    this.heightAt=createGroundSampler(options.sampleGround,options.spawn[1]);
    this.spawn=[...options.spawn];this.current=[...this.spawn];this.previous=[...this.current];
    this.input=new KeyboardInput(app.graphicsDevice.canvas as HTMLCanvasElement);
    this.followCamera=new FollowCamera(options.camera,options.colliders,this.heightAt);
  }
  get yaw(){return this.heading}
  get speed(){return this.movingSpeed}
  position():Vec3{return [...this.current]}
  isGrounded(){return this.grounded}
  setEnabled(value:boolean){this.enabled=value;this.input.clear();this.velocity={x:0,z:0};this.movingSpeed=0;if(value)this.followCamera.reset()}
  setMoveOverride(direction:Point2|null){this.override=direction&&Number.isFinite(direction.x)&&Number.isFinite(direction.z)?{...direction}:null}
  setSpawn(position:Vec3){this.spawn=[...position]}
  /** Register a position with setSpawn before calling respawn. */
  respawn(_spawnId:Id){
    const valid=safeSpawn({x:this.spawn[0],z:this.spawn[2]},{x:this.options.spawn[0],z:this.options.spawn[2]},RADIUS,this.options.bounds,this.options.colliders);
    if(!valid)throw Error('No free player respawn point in region');
    this.current=[valid.x,this.heightAt(valid.x,valid.z),valid.z];this.previous=[...this.current];this.velocity={x:0,z:0};
    this.verticalVelocity=0;this.movingSpeed=0;this.grounded=true;this.input.clear();this.followCamera.reset();
    this.actor.setPosition(...this.current);
  }
  init(){
    if(this.initialized)return;this.initialized=true;
    if(!this.actor.parent)this.app.root.addChild(this.actor);
    this.input.init();this.respawn('initial');this.followCamera.update(this.current,0);
  }
  fixedUpdate(dt:number){
    if(!Number.isFinite(dt)||dt<=0)return;
    const frame=this.input.snapshot();
    this.previous=[...this.current];
    if(!this.enabled)return;
    this.followCamera.orbit(frame.lookX,frame.lookY);
    if(frame.bark)this.options.events.emit('player.action',{action:'bark'});
    if(frame.sniff)this.options.events.emit('player.action',{action:'sniff'});
    if(frame.interact)this.options.events.emit('player.action',{action:'interact'});
    if(frame.jump&&this.grounded){
      this.verticalVelocity=JUMP_VELOCITY;this.grounded=false;this.options.events.emit('player.action',{action:'jump'});
    }
    const angle=this.followCamera.yaw;
    let dx=this.override?.x??(frame.moveX*Math.cos(angle)-frame.moveY*Math.sin(angle));
    let dz=this.override?.z??(-frame.moveX*Math.sin(angle)-frame.moveY*Math.cos(angle));
    const magnitude=Math.hypot(dx,dz);if(magnitude>1){dx/=magnitude;dz/=magnitude}
    const maxSpeed=frame.sneak?1.35:frame.sprint?6.5:3.35;
    const accel=magnitude>.001?16:23;
    // Accelerate toward the desired velocity as a vector, preserving bounded speed
    // across diagonal and rapid direction changes instead of accelerating each axis.
    const dvx=dx*maxSpeed-this.velocity.x,dvz=dz*maxSpeed-this.velocity.z;
    const gain=Math.min(1,accel*dt/Math.max(Math.hypot(dvx,dvz),1e-8));
    this.velocity.x+=dvx*gain;this.velocity.z+=dvz*gain;
    const next=sweepCircle({x:this.current[0],z:this.current[2]}, {x:this.velocity.x*dt,z:this.velocity.z*dt},RADIUS,this.options.bounds,this.options.colliders);
    const state={x:this.current[0],y:this.current[1],z:this.current[2],grounded:this.grounded,verticalVelocity:this.verticalVelocity};
    let moved=advanceGroundMotion(state,next,dt,this.heightAt);
    // If a terrain stop falls on the chord of a multi-contact planar slide,
    // don't land inside a collider. Hold horizontal motion for this tick.
    if(insideWall(moved,this.options.colliders,RADIUS))moved=advanceGroundMotion(state,state,dt,this.heightAt);
    const travelledX=moved.x-this.current[0],travelledZ=moved.z-this.current[2];
    this.movingSpeed=Math.hypot(travelledX,travelledZ)/dt;
    this.current=[moved.x,moved.y,moved.z];this.grounded=moved.grounded;this.verticalVelocity=moved.verticalVelocity;
    if(magnitude>.001)this.heading=turn(this.heading,Math.atan2(dx,dz),dt);
  }
  renderUpdate(dt:number,alpha:number){
    if(!this.enabled)return;
    const pos:Vec3=[this.previous[0]+(this.current[0]-this.previous[0])*alpha,this.previous[1]+(this.current[1]-this.previous[1])*alpha,this.previous[2]+(this.current[2]-this.previous[2])*alpha];
    this.actor.setPosition(...pos);this.actor.setEulerAngles(0,this.heading*pc.math.RAD_TO_DEG,0);
    this.followCamera.update(pos,dt);
  }
  dispose(){
    this.input.dispose();this.actor.destroy();
    for(const material of this.materials)material.destroy();this.materials=[];this.initialized=false;
  }
}
