import type { Entity } from 'playcanvas';
import type { Bounds2, Vec3 } from '@caramelo/shared';
import {firstCollision} from '../gameplay/player/collision';

export class FollowCamera {
  // phi=0 means looking from +Z toward -Z.
  private phi=0;
  private elevation=.5;
  private distance=5.2;
  private initial=true;
  private currentDistance=5.2;
  private lookTarget:[number,number,number]=[0,0,0];
  constructor(private camera:Entity,private colliders:readonly Bounds2[]){}
  get yaw(){return this.phi}
  orbit(dx:number,dy:number){
    this.phi-=dx*.004;
    this.elevation=Math.max(.15,Math.min(1.1,this.elevation+dy*.004));
  }
  reset(){this.initial=true;this.currentDistance=this.distance}
  update(target:Vec3,dt:number){
    const focus:[number,number,number]=[target[0],target[1]+.95,target[2]];
    const blend=this.initial?1:1-Math.exp(-12*Math.max(0,dt));
    for(let i=0;i<3;i++)this.lookTarget[i]+=((focus[i]??0)-(this.lookTarget[i]??0))*blend;
    const horizontal=Math.cos(this.elevation)*this.distance;
    const delta={x:Math.sin(this.phi)*horizontal,z:Math.cos(this.phi)*horizontal};
    const hit=firstCollision({x:this.lookTarget[0],z:this.lookTarget[2]},delta,this.colliders,.12);
    const wanted=hit?Math.max(.25,this.distance*hit.time-.25):this.distance;
    this.currentDistance=wanted<this.currentDistance?wanted:this.currentDistance+(wanted-this.currentDistance)*blend;
    const offset=this.currentDistance*Math.cos(this.elevation);
    this.camera.setPosition(this.lookTarget[0]+Math.sin(this.phi)*offset,this.lookTarget[1]+Math.sin(this.elevation)*this.currentDistance,this.lookTarget[2]+Math.cos(this.phi)*offset);
    this.camera.lookAt(this.lookTarget[0],this.lookTarget[1],this.lookTarget[2]);
    this.initial=false;
  }
}
