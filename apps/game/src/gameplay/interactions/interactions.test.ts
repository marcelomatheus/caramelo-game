import {describe,expect,it} from 'vitest';
import type { Vec3 } from '@caramelo/shared';
import { GameEvents } from '../../core/EventBus';
import { Inventory,type ItemDefinition } from '../inventory';
import { InteractionSystem } from './InteractionSystem';
const player:Vec3=[0,0,0];
const definitions:ItemDefinition[]=[
  {id:'bread',kind:'food',position:[1,0,0],ownerId:'lourdes',range:2.25},
  {id:'ball',kind:'ball',position:[1,0,0]},
  {id:'stick',kind:'stick',position:[0,0,1],requireLineOfSight:false},
  {id:'trash',kind:'trash',position:[0,0,2]},
];
describe('single-mouth inventory and contextual interactions',()=>{
  it('picks and consumes bread once, dispatching typed events',()=>{
    const events=new GameEvents(),received:string[]=[];
    events.on('item.picked',e=>received.push('picked:'+e.itemId));
    events.on('item.dropped',e=>received.push('drop:'+e.itemId));
    events.on('item.consumed',e=>received.push('consumed:'+e.itemId));
    const inv=new Inventory(definitions,events);
    const actions=new InteractionSystem(inv);
    expect(actions.pick('bread',player).ok).toBe(true);
    expect(inv.heldId).toBe('bread');expect(inv.get('bread')!.state).toBe('carried');
    expect(actions.pick('ball',player)).toEqual({ok:false,reason:'hands-full'});
    expect(actions.pick('bread',player)).toEqual({ok:false,reason:'not-in-world'});
    expect(actions.consume().ok).toBe(true);expect(inv.get('bread')!.state).toBe('consumed');
    expect(actions.pick('bread',player).ok).toBe(false);expect(actions.consume().ok).toBe(false);
    expect(received).toEqual(['picked:bread','consumed:bread']);
  });
  it('drops held item only at valid positions; failed action never releases the slot',()=>{
    const inv=new Inventory(definitions);
    const actions=new InteractionSystem(inv,{canDrop:p=>p[0]>=0});
    expect(actions.pick('ball',player).ok).toBe(true);
    expect(actions.consume()).toEqual({ok:false,reason:'not-consumable'});
    expect(actions.drop([-1,0,0])).toEqual({ok:false,reason:'obstructed'});
    expect(actions.drop([Number.NaN,0,0])).toEqual({ok:false,reason:'invalid-position'});
    expect(inv.heldId).toBe('ball');
    expect(actions.drop([4,0,0]).ok).toBe(true);
    expect(inv.get('ball')).toMatchObject({state:'world',position:[4,0,0]});
    expect(actions.inRange('ball',player)).toBe(false);
    expect(actions.pick('ball',[4,0,0]).ok).toBe(true);
    expect(actions.deliver().ok).toBe(true);expect(inv.get('ball')!.state).toBe('consumed');
  });
  it('rejects out-of-range and occluded interactions; LOS can be disabled by authored intent',()=>{
    const inv=new Inventory(definitions);
    const interactions=new InteractionSystem(inv,{lineOfSight:()=>false});
    expect(interactions.pick('ball',[10,0,0])).toEqual({ok:false,reason:'out-of-range'});
    expect(interactions.pick('ball',player)).toEqual({ok:false,reason:'obstructed'});
    expect(interactions.pick('stick',player).ok).toBe(true);
    expect(interactions.near(player,[0,0,1],2,true)).toBe(false);
    expect(interactions.near(player,[0,0,1],2,false)).toBe(true);
    expect(interactions.near(player,[0,10,0],2)).toBe(false);
  });
  it('selects nearest eligible item deterministically, supports contextual filters',()=>{
    const a=new InteractionSystem(new Inventory(definitions));
    expect(a.closest(player)?.id).toBe('ball');
    expect(a.closest(player,i=>i.kind==='food')?.id).toBe('bread');
    a.pick('bread',player);expect(a.closest(player)).toBeNull();
  });
  it('raises owner consequence once even if repeatedly dropped and picked; preserves stolen on restore',()=>{
    const steals:string[]=[];
    const inv=new Inventory(definitions,undefined,(owner,item,p)=>steals.push(owner+':'+item+':'+p[0]));
    const a=new InteractionSystem(inv);
    a.pick('bread',player);a.drop(player);a.pick('bread',player);a.drop(player);
    const saved=inv.snapshot();
    inv.reset();expect(inv.restore(saved)).toBe(true);
    a.pick('bread',player);
    expect(steals).toEqual(['lourdes:bread:0']);
    expect(inv.get('bread')?.stolen).toBe(true);
  });
  it('restores a single slot atomically and silently, rejects unknown/missing/duplicate IDs and invalid world positions',()=>{
    const events=new GameEvents(),picked:string[]=[];
    events.on('item.picked',e=>picked.push(e.itemId));
    const inv=new Inventory(definitions,events);
    inv.pick('ball',player);
    const save=inv.snapshot(),mutate=(i:number,changes:object)=>({...save,items:save.items.map((x,n)=>n===i?{...x,...changes}:x)});
    expect(inv.restore(mutate(2,{state:'carried'}))).toBe(false); // two held
    expect(inv.restore(mutate(2,{id:'bread'}))).toBe(false);
    expect(inv.restore(mutate(2,{id:'fake'}))).toBe(false);
    expect(inv.restore({...save,items:save.items.slice(1)})).toBe(false);
    expect(inv.restore(mutate(2,{position:[0,0,Infinity]}))).toBe(false);
    expect(inv.restore(mutate(0,{position:[-5,0,0]}),p=>p[0]>=0)).toBe(false);
    expect(inv.restore(mutate(0,{state:'consumed',stolen:false}))).toBe(false);
    expect(inv.snapshot()).toEqual(save);
    inv.reset();expect(inv.restore(JSON.parse(JSON.stringify(save)))).toBe(true);
    expect(inv.heldId).toBe('ball');expect(picked).toEqual(['ball']);
  });
  it('validates config and rejects sparse vectors and malformed restores',()=>{
    expect(()=>new Inventory([definitions[0],definitions[0]])).toThrow();
    expect(()=>new Inventory([{...definitions[0],range:-1}])).toThrow();
    const inv=new Inventory(definitions);
    const sparse:number[]=[];sparse.length=3;
    expect(inv.pick('bread',sparse as unknown as Vec3)).toEqual({ok:false,reason:'invalid-position'});
    expect(inv.restore(null)).toBe(false);
    expect(inv.restore({version:2,items:[]})).toBe(false);
    expect(inv.pick('missing',player)).toEqual({ok:false,reason:'unknown-item'});
  });
});
