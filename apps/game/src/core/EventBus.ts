import type { EventBus, EventMap } from '@caramelo/shared';

type Handler = (payload: never)=>void;
export class GameEvents implements EventBus {
  private listeners = new Map<keyof EventMap, Set<Handler>>();
  on<K extends keyof EventMap>(type:K, handler:(event:EventMap[K])=>void):()=>void {
    const group=this.listeners.get(type) ?? new Set<Handler>();
    this.listeners.set(type,group);
    const cast=handler as Handler;
    group.add(cast);
    return ()=>{group.delete(cast); if(!group.size)this.listeners.delete(type);};
  }
  emit<K extends keyof EventMap>(type:K,payload:EventMap[K]):void {
    for(const fn of [...(this.listeners.get(type) ?? [])]) (fn as (event:EventMap[K])=>void)(payload);
  }
  clear(){ this.listeners.clear(); }
}
