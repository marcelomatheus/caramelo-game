import type { Entity } from 'playcanvas';
import type { Bounds2, Vec3 } from '@caramelo/shared';
import {firstCollision,insideWall} from '../gameplay/player/collision';
import type {GroundSampler} from '../gameplay/player/groundMotion';

const CAMERA_RADIUS=.12;
const CAMERA_PADDING=.15;
const TERRAIN_CLEARANCE=.16;
const TERRAIN_SAMPLE_STEP=.20;

/** Conservative wall proxies are infinitely tall. Shorten the camera arm
 * before a wall or rising terrain, while keeping the focus at dog height. */
export function unobstructedArm(
  focus:Vec3,yaw:number,elevation:number,distance:number,
  colliders:readonly Bounds2[],heightAt?:GroundSampler
):number {
  if(distance<=0)return 0;
  const horizontal=Math.cos(elevation)*distance;
  const delta={x:Math.sin(yaw)*horizontal,z:Math.cos(yaw)*horizontal};
  const hit=firstCollision({x:focus[0],z:focus[2]},delta,colliders,CAMERA_RADIUS);
  let wanted=hit?Math.max(.01,distance*hit.time-CAMERA_PADDING):distance;
  if(heightAt){
    // A heightfield is a single surface: test along the arm and stop before
    // the first intersection. Fine deterministic samples retain slope support.
    const steps=Math.max(1,Math.ceil(wanted/TERRAIN_SAMPLE_STEP));
    for(let i=1;i<=steps;i++){
      const length=wanted*i/steps,h=Math.cos(elevation)*length;
      const x=focus[0]+Math.sin(yaw)*h,z=focus[2]+Math.cos(yaw)*h;
      const cameraY=focus[1]+Math.sin(elevation)*length;
      if(cameraY-heightAt(x,z)<TERRAIN_CLEARANCE){
        wanted=Math.max(.01,wanted*(i-1)/steps);
        break;
      }
    }
  }
  return wanted;
}

export class FollowCamera {
  // phi=0 means looking from +Z toward -Z.
  private phi=0;
  private elevation=.5;
  private distance=5.2;
  private initial=true;
  private currentDistance=5.2;
  private lookTarget:[number,number,number]=[0,0,0];
  constructor(private camera:Entity,private colliders:readonly Bounds2[],private heightAt?:GroundSampler){}
  get yaw(){return this.phi}
  orbit(dx:number,dy:number){
    if(!Number.isFinite(dx)||!Number.isFinite(dy))return;
    const angle=this.phi-dx*.004;
    this.phi=Math.atan2(Math.sin(angle),Math.cos(angle));
    this.elevation=Math.max(.15,Math.min(1.1,this.elevation+dy*.004));
  }
  reset(){this.initial=true;this.currentDistance=this.distance}
  update(target:Vec3,dt:number){
    const focus:[number,number,number]=[target[0],target[1]+.95,target[2]];
    const safeDt=Number.isFinite(dt)?Math.max(0,dt):0;
    const blend=this.initial?1:1-Math.exp(-12*safeDt);
    const previous=[...this.lookTarget];
    for(let i=0;i<3;i++)this.lookTarget[i]+=(focus[i]-this.lookTarget[i])*blend;
    // The smoothed look point may cut through the corner of a wall although
    // the player's collision sweep did not. Restore the actual actor focus
    // when that occurs so a ray never starts inside its obstacle.
    const from={x:previous[0],z:previous[2]},look={x:this.lookTarget[0],z:this.lookTarget[2]};
    if(!this.initial&&(insideWall(look,this.colliders,CAMERA_RADIUS)||
      firstCollision(from,{x:look.x-from.x,z:look.z-from.z},this.colliders,CAMERA_RADIUS))){
      this.lookTarget=focus;
    }
    if(this.heightAt&&this.lookTarget[1]-this.heightAt(this.lookTarget[0],this.lookTarget[2])<TERRAIN_CLEARANCE){
      this.lookTarget=focus;
    }
    const wanted=unobstructedArm(this.lookTarget,this.phi,this.elevation,this.distance,this.colliders,this.heightAt);
    // Contract immediately on collision; ease outward only once clear.
    this.currentDistance=wanted<this.currentDistance?wanted:this.currentDistance+(wanted-this.currentDistance)*blend;
    const offset=this.currentDistance*Math.cos(this.elevation);
    this.camera.setPosition(this.lookTarget[0]+Math.sin(this.phi)*offset,this.lookTarget[1]+Math.sin(this.elevation)*this.currentDistance,this.lookTarget[2]+Math.cos(this.phi)*offset);
    this.camera.lookAt(this.lookTarget[0],this.lookTarget[1],this.lookTarget[2]);
    this.initial=false;
  }
}
