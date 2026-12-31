import type { Vec3 } from '@caramelo/shared';
import { Inventory,type ItemSnapshot,type ItemResult } from '../inventory';
import { itemDistance,validPosition } from './spatial';

export interface InteractionOptions {
  readonly lineOfSight?:(from:Vec3,to:Vec3)=>boolean;
  readonly canDrop?:(position:Vec3)=>boolean;
}
/** Presentation-independent contextual actions. No knowledge of HUD, missions or PlayCanvas. */
export class InteractionSystem {
  constructor(private readonly inventory:Inventory,private readonly options:InteractionOptions={}){}
  near(player:Vec3,target:Vec3,range:number,requireLOS=false):boolean{
    return validPosition(player)&&validPosition(target)&&Number.isFinite(range)&&range>=0
      &&itemDistance(player,target)<=range&&(!requireLOS||!this.options.lineOfSight||this.options.lineOfSight(player,target));
  }
  inRange(id:string,player:Vec3):boolean{
    return this.inventory.eligibility(id,player,this.options.lineOfSight)===null;
  }
  closest(player:Vec3,filter?:(item:ItemSnapshot)=>boolean):ItemSnapshot|null{
    if(!validPosition(player))return null;
    return this.inventory.items().filter(item=>(!filter||filter(item))&&this.inRange(item.id,player))
      .sort((a,b)=>itemDistance(a.position,player)-itemDistance(b.position,player)||(a.id<b.id?-1:a.id>b.id?1:0))[0]??null;
  }
  pick(id:string,player:Vec3):ItemResult{return this.inventory.pick(id,player,this.options.lineOfSight)}
  drop(position:Vec3):ItemResult{return this.inventory.drop(position,this.options.canDrop)}
  consume():ItemResult{return this.inventory.consume()}
  deliver():ItemResult{return this.inventory.deliver()}
}
