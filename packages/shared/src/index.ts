export type Id = string;
export type Vec3 = readonly [number, number, number];
export type Quality = 'low' | 'medium' | 'high';
export type InputFrame = { moveX:number; moveY:number; lookX:number; lookY:number; sprint:boolean; jump:boolean; bark:boolean; sniff:boolean; interact:boolean; sneak:boolean };
export interface GameSystem { init():Promise<void>|void; fixedUpdate?(dt:number):void; renderUpdate?(dt:number,alpha:number):void; dispose():void }
export interface PlayerPort { position():Vec3; isGrounded():boolean; setEnabled(enabled:boolean):void; respawn(spawnId:Id):void }
export interface NavigationPort { route(from:Vec3,to:Vec3):Vec3[]|null }
export interface AssetPort { acquire(id:Id,signal?:AbortSignal):Promise<unknown>; release(id:Id):void }
export interface CameraPort { target(entity:Id):void; setMode(mode:'follow'|'cinematic'):void }
export interface EventMap {
  'player.action':{action:'bark'|'sniff'|'jump'|'interact'};
  'item.picked':{itemId:Id}; 'item.dropped':{itemId:Id}; 'item.consumed':{itemId:Id};
  'chase.finished':{targetId:Id;outcome:'success'|'retry'};
  'territory.resolved':{npcId:Id;outcome:'retreat'|'retry'};
  'reputation.changed':{npcId:Id;score:number};
  'scent.detected':{scentId:Id};
  'region.entered':{regionId:Id};
  'mission.updated':{missionId:Id;state:'active'|'completed'|'failed'};
  'checkpoint.reached':{checkpointId:Id};
  'cinematic.finished':{id:Id;skipped:boolean};
}
export interface EventBus { emit<K extends keyof EventMap>(type:K,payload:EventMap[K]):void; on<K extends keyof EventMap>(type:K,handler:(event:EventMap[K])=>void):()=>void }
export interface SaveData {version:number;chapterId:Id;checkpointId:Id;completedMissions:Id[];reputation:Record<Id,number>;flags:Record<Id,boolean>}
export interface Bounds2 {minX:number;maxX:number;minZ:number;maxZ:number}
export interface SpawnPoint {id:Id; position:Vec3; yaw?:number}
