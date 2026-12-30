import {describe,it,expect} from 'vitest';
import {GameEvents} from './EventBus';
import {FixedClock} from './FixedClock';
import {SystemRegistry} from './SystemRegistry';
import {AssetCache} from '../engine/AssetCache';
describe('core contracts',()=>{
  it('emits and unsubscribes',()=>{const bus=new GameEvents();const values:string[]=[];const off=bus.on('item.picked',e=>values.push(e.itemId));bus.emit('item.picked',{itemId:'a'});off();bus.emit('item.picked',{itemId:'b'});expect(values).toEqual(['a'])});
  it('clamps, pauses and ticks independently of frame dt',()=>{let count=0;const c=new FixedClock();c.tick(.05,()=>count++);expect(count).toBe(3);c.tick(3,()=>count++);expect(count).toBe(8);c.paused=true;c.tick(.1,()=>count++);expect(count).toBe(8)});
  it('disposes once in reverse registration order',async()=>{const list:string[]=[];const r=new SystemRegistry();await r.add({init(){list.push('init1')},dispose(){list.push('dispose1')}});await r.add({init(){list.push('init2')},dispose(){list.push('dispose2')}});r.start();r.dispose();r.dispose();expect(list).toEqual(['init1','init2','dispose2','dispose1'])});
  it('reference counts and releases assets',async()=>{const unloaded:string[]=[];let loads=0;const cache=new AssetCache(async id=>{loads++;return id},v=>unloaded.push(v));await Promise.all([cache.acquire('dog'),cache.acquire('dog')]);cache.release('dog');expect(unloaded).toEqual([]);cache.release('dog');expect(unloaded).toEqual(['dog']);expect(loads).toBe(1)});
});
