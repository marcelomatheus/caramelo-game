import {describe,expect,it} from 'vitest';
import type { Vec3 } from '@caramelo/shared';
import { GameEvents } from '../../core/EventBus';
import { ScentSystem,type ScentDefinition } from './ScentSystem';
const player:Vec3=[0,0,0];
const defs:ScentDefinition[]=[
  {id:'bread',type:'food',position:[4,0,0],lifetimeSeconds:4,range:12},
  {id:'scent',type:'object',position:[1,0,0],persistent:true,detectRadius:2.2,range:12},
  {id:'trovao',type:'rival',position:[0,0,5],intensity:.5,range:10},
  {id:'miguel',type:'known',position:[100,0,0],persistent:true}
];
describe('fixed-clock scent trails',()=>{
  it('toggles sniff feedback and expires only through simulation time',()=>{
    const s=new ScentSystem(defs,undefined,{duration:9});
    expect(s.visible(player)).toEqual([]);expect(s.toggle()).toBe(true);
    expect(s.remaining).toBe(9);
    s.update(8);expect(s.active).toBe(true);
    s.update(1);expect(s.active).toBe(false);expect(s.visible(player)).toEqual([]);
    s.update(-4);expect(s.active).toBe(false);
    expect(s.toggle()).toBe(true);expect(s.toggle()).toBe(false);
  });
  it('filters by type, distance and source intensity, with deterministic strongest-first order',()=>{
    const s=new ScentSystem(defs);
    s.activate();
    expect(s.visible(player).map(x=>x.id)).toEqual(['scent','bread','trovao']);
    s.setFilter(['food','rival']);expect(s.visible(player).map(x=>x.id)).toEqual(['bread','trovao']);
    s.setFilter([]);expect(s.visible(player)).toEqual([]);
    s.setFilter();expect(s.visible([100,0,0]).map(x=>x.id)).toEqual(['miguel']);
  });
  it('nonmission trails decay while authored persistent mission clue never expires',()=>{
    const s=new ScentSystem(defs,undefined,{duration:20});
    s.activate();
    const before=s.signal('bread',player)!.intensity;
    const persistent=s.signal('scent',player)!.intensity;
    s.update(2);
    expect(s.signal('bread',player)!.intensity).toBeCloseTo(before/2);
    expect(s.signal('scent',player)!.intensity).toBe(persistent);
    s.update(3);expect(s.signal('bread',player)).toBeNull();
    expect(s.signal('scent',player)).not.toBeNull();
    expect(s.refresh('bread')).toBe(true);
    expect(s.signal('bread',player)!.intensity).toBeCloseTo(before);
  });
  it('detects once only with active matching filter and proximity; refresh deliberately reintroduces clue',()=>{
    const events=new GameEvents(),detected:string[]=[];
    events.on('scent.detected',e=>detected.push(e.scentId));
    const s=new ScentSystem(defs,events);
    expect(s.detect(player,'scent')).toBe(false);
    s.toggle(['food']);expect(s.detect(player,'scent')).toBe(false);
    s.setFilter(['object']);expect(s.detect([10,0,0],'scent')).toBe(false);
    expect(s.detect(player,'scent')).toBe(true);
    expect(s.detect(player,'scent')).toBe(false);
    s.setEnabled('scent',false);s.setEnabled('scent',true);
    expect(s.detect(player,'scent')).toBe(false);expect(detected).toEqual(['scent']);
    s.refresh('scent',[2,0,0]);expect(s.detect(player,'scent')).toBe(true);
    expect(detected).toEqual(['scent','scent']);
    s.reset();expect(s.detect(player,'scent')).toBe(false);
  });
  it('allows optional obstruction test for detection',()=>{
    const s=new ScentSystem(defs,undefined,{canDetect:()=>false});
    s.activate();expect(s.detect(player,'scent')).toBe(false);
    expect(s.visible(player).length).toBeGreaterThan(0);
  });
  it('samples a path around obstacles, increasing intensity along the path and respecting type',()=>{
    const s=new ScentSystem([{id:'trail',type:'known',position:[10,0,0],persistent:true}],undefined,{
      route:()=>[[0,0,5],[10,0,5],[10,0,0]]
    });
    s.activate();
    const points=s.trail(player,'trail',9);
    expect(points).toHaveLength(9);expect(points.some(p=>p.position[2]===5)).toBe(true);
    expect(points.every(p=>p.type==='known')).toBe(true);
    for(let i=1;i<points.length;i++)expect(points[i].intensity).toBeGreaterThan(points[i-1].intensity);
    expect(s.trail(player,'trail',1000)).toHaveLength(64);
  });
  it('throttles path queries, invalidates when player/source moves; unavailable route hides trail',()=>{
    let calls=0;
    const s=new ScentSystem(defs,undefined,{route:(_,to)=>{calls++;return [to]}});
    s.activate();
    s.trail(player,'scent');s.trail([.1,0,0],'scent');expect(calls).toBe(1);
    s.update(.26);s.trail(player,'scent');expect(calls).toBe(2);
    s.moveSource('scent',[4,0,0]);s.trail(player,'scent');expect(calls).toBe(3);
    s.setEnabled('scent',false);expect(s.trail(player,'scent')).toEqual([]);
    const blocked=new ScentSystem(defs,undefined,{route:()=>null});
    blocked.activate();expect(blocked.trail(player,'scent')).toEqual([]);
  });
  it('handles short or zero-length path without losing nearby clue detection',()=>{
    const s=new ScentSystem(defs,undefined,{route:()=>[]});
    s.activate();
    expect(s.trail(player,'scent')).toHaveLength(14);
    expect(s.trail([1,0,0],'scent')).toEqual([]);
    expect(s.detect([1,0,0],'scent')).toBe(true);
  });
  it('guards malformed definitions and source updates',()=>{
    expect(()=>new ScentSystem([defs[0],defs[0]])).toThrow();
    expect(()=>new ScentSystem([{...defs[0],lifetimeSeconds:0}])).toThrow();
    expect(()=>new ScentSystem([{...defs[0],intensity:2}])).toThrow();
    const s=new ScentSystem(defs);
    expect(s.moveSource('scent',[NaN,0,0])).toBe(false);
    expect(s.refresh('unknown')).toBe(false);
    expect(s.setEnabled('unknown',false)).toBe(false);
  });
});
