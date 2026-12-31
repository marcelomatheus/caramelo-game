import type { EventBus, Vec3 } from '@caramelo/shared';
import { itemDistance,validPosition } from '../interactions/spatial';

export type ItemKind='food'|'ball'|'stick'|'trash'|'object';
export type ItemState='world'|'carried'|'consumed';
export interface ItemDefinition {
  readonly id:string;
  readonly kind:ItemKind;
  readonly position:Vec3;
  readonly range?:number;
  readonly ownerId?:string;
  readonly consumable?:boolean;
  readonly requireLineOfSight?:boolean;
}
export interface ItemSnapshot {
  readonly id:string;
  readonly kind:ItemKind;
  readonly position:Vec3;
  readonly state:ItemState;
  readonly stolen:boolean;
  readonly ownerId?:string;
  readonly consumable:boolean;
}
export interface ItemInventorySnapshot {
  readonly version:1;
  readonly items:readonly {
    readonly id:string;readonly state:ItemState;readonly position:Vec3;readonly stolen:boolean;
  }[];
}
export type InteractionFailure='unknown-item'|'not-in-world'|'out-of-range'|'obstructed'|'hands-full'|'empty'|'not-consumable'|'invalid-position';
export type ItemResult={readonly ok:true;readonly item:ItemSnapshot}|{readonly ok:false;readonly reason:InteractionFailure};
type Visibility=(from:Vec3,to:Vec3)=>boolean;
type DropValidator=(position:Vec3)=>boolean;
interface Entry {definition:ItemDefinition;position:Vec3;state:ItemState;stolen:boolean}

const copy=(p:Vec3):Vec3=>[p[0],p[1],p[2]];
const failure=(reason:InteractionFailure):ItemResult=>({ok:false,reason});
const isState=(value:unknown):value is ItemState=>value==='world'||value==='carried'||value==='consumed';
const itemKinds=new Set<ItemKind>(['food','ball','stick','trash','object']);

/** Single-mouth inventory. Stable IDs represent one object each, never duplicate copies.
 * Consumed/delivered objects stay in the table so subsequent input cannot spawn or pick them again. */
export class Inventory {
  private readonly definitions:readonly ItemDefinition[];
  private entries=new Map<string,Entry>();
  private held:string|null=null;
  constructor(definitions:readonly ItemDefinition[],private readonly events?:EventBus,private readonly onTheft?:(ownerId:string,itemId:string,player:Vec3)=>void){
    const ids=new Set<string>();
    this.definitions=definitions.map(definition=>{
      if(!definition.id||ids.has(definition.id)||!itemKinds.has(definition.kind)||!validPosition(definition.position))throw new Error('Invalid or duplicate item: '+definition.id);
      if(definition.range!==undefined&&(!Number.isFinite(definition.range)||definition.range<=0))throw new Error('Invalid interaction range');
      ids.add(definition.id);
      return {...definition,position:copy(definition.position)}
    });
    this.reset();
  }
  get heldId():string|null{return this.held}
  reset():void{
    this.held=null;this.entries.clear();
    for(const definition of this.definitions)this.entries.set(definition.id,{definition,state:'world',position:copy(definition.position),stolen:false});
  }
  get(id:string):ItemSnapshot|undefined{const entry=this.entries.get(id);return entry?this.describe(entry):undefined}
  items():ItemSnapshot[]{return [...this.entries.values()].map(entry=>this.describe(entry))}
  private describe(entry:Entry):ItemSnapshot{
    const d=entry.definition;
    return {id:d.id,kind:d.kind,position:copy(entry.position),state:entry.state,stolen:entry.stolen,ownerId:d.ownerId,consumable:d.consumable??d.kind==='food'};
  }
  /** Read-only contextual eligibility check. Does not trigger events. */
  eligibility(id:string,player:Vec3,lineOfSight?:Visibility):InteractionFailure|null{
    if(!validPosition(player))return 'invalid-position';
    const e=this.entries.get(id);if(!e)return 'unknown-item';
    if(e.state!=='world')return 'not-in-world';
    if(itemDistance(player,e.position)>(e.definition.range??2))return 'out-of-range';
    if(e.definition.requireLineOfSight!==false&&lineOfSight&&!lineOfSight(player,e.position))return 'obstructed';
    if(this.held!==null)return 'hands-full';
    return null;
  }
  pick(id:string,player:Vec3,lineOfSight?:Visibility):ItemResult{
    const reason=this.eligibility(id,player,lineOfSight);if(reason)return failure(reason);
    const entry=this.entries.get(id)!;
    entry.state='carried';this.held=id;
    const theft=entry.definition.ownerId&&!entry.stolen;
    if(theft)entry.stolen=true;
    const result=this.describe(entry);
    if(theft)this.onTheft?.(entry.definition.ownerId!,id,copy(player));
    this.events?.emit('item.picked',{itemId:id});
    return {ok:true,item:result};
  }
  drop(position:Vec3,canDrop?:DropValidator):ItemResult{
    if(!validPosition(position))return failure('invalid-position');
    if(this.held===null)return failure('empty');
    if(canDrop&&!canDrop(position))return failure('obstructed');
    const id=this.held,entry=this.entries.get(id)!;
    entry.position=copy(position);entry.state='world';this.held=null;
    const result=this.describe(entry);
    this.events?.emit('item.dropped',{itemId:id});return {ok:true,item:result};
  }
  consume():ItemResult{
    if(this.held===null)return failure('empty');
    const e=this.entries.get(this.held)!;
    if(!(e.definition.consumable??e.definition.kind==='food'))return failure('not-consumable');
    return this.removeHeld();
  }
  /** Give the held item to a quest actor or otherwise remove it through a scripted interaction. */
  deliver():ItemResult{return this.held===null?failure('empty'):this.removeHeld()}
  private removeHeld():ItemResult{
    const id=this.held!,entry=this.entries.get(id)!;
    entry.state='consumed';this.held=null;
    const result=this.describe(entry);
    this.events?.emit('item.consumed',{itemId:id});return {ok:true,item:result};
  }
  snapshot():ItemInventorySnapshot{
    return {version:1,items:[...this.entries.values()].map(e=>({id:e.definition.id,state:e.state,position:copy(e.position),stolen:e.stolen}))};
  }
  /** Atomic, silent restoration; rejects unknown/missing/duplicate IDs and more than one held item.
   * Integration can supply a region predicate to reject forged world positions. */
  restore(raw:unknown,canPlace?:DropValidator):boolean{
    if(!raw||typeof raw!=='object')return false;
    const data=raw as Partial<ItemInventorySnapshot>;
    if(data.version!==1||!Array.isArray(data.items)||data.items.length!==this.definitions.length)return false;
    const next=new Map<string,Entry>(),definitions=new Map(this.definitions.map(d=>[d.id,d]));
    let held:string|null=null;
    for(const item of data.items){
      if(!item||typeof item!=='object'||typeof item.id!=='string'||next.has(item.id)||!isState(item.state)||!validPosition(item.position)||typeof item.stolen!=='boolean')return false;
      const definition=definitions.get(item.id);if(!definition||item.stolen&&!definition.ownerId||definition.ownerId&&item.state!=='world'&&!item.stolen)return false;
      if(item.state==='world'&&canPlace&&!canPlace(item.position))return false;
      if(item.state==='carried'){if(held!==null)return false;held=item.id}
      next.set(item.id,{definition,state:item.state,position:copy(item.position),stolen:item.stolen})
    }
    // Preserve authored iteration order even if save array was reordered.
    this.entries=new Map(this.definitions.map(d=>[d.id,next.get(d.id)!]));
    this.held=held;return true;
  }
}
