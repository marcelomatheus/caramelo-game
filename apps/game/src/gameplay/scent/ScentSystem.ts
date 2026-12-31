import type { EventBus,Vec3 } from '@caramelo/shared';
import { itemDistance,validPosition } from '../interactions/spatial';

export type ScentType='food'|'known'|'rival'|'object'|'trash';
export interface ScentDefinition {
  readonly id:string;readonly type:ScentType;readonly position:Vec3;
  readonly intensity?:number;readonly lifetimeSeconds?:number;readonly persistent?:boolean;
  readonly range?:number;readonly detectRadius?:number;
}
export interface ScentOptions {
  readonly duration?:number;
  readonly route?:(from:Vec3,to:Vec3)=>readonly Vec3[]|null;
  readonly canDetect?:(from:Vec3,to:Vec3)=>boolean;
}
export interface ScentSignal {
  readonly id:string;readonly type:ScentType;readonly position:Vec3;readonly intensity:number;readonly distance:number;
}
export interface ScentPoint {readonly position:Vec3;readonly intensity:number;readonly type:ScentType}
interface Source {
  definition:ScentDefinition;position:Vec3;createdAt:number;enabled:boolean;detected:boolean;
}
interface CachedPath {from:Vec3;target:Vec3;time:number;path:readonly Vec3[]|null}
const SCENT_TYPES=new Set<ScentType>(['food','known','rival','object','trash']);
const copy=(p:Vec3):Vec3=>[p[0],p[1],p[2]];
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
const positiveOr=(n:number|undefined,fallback:number)=>typeof n==='number'&&Number.isFinite(n)&&n>0?n:fallback;

/** Sniff is a finite gameplay window; source lifetime/strength uses fixed simulation time.
 * Mission clues should be persistent so waiting or pausing never soft-locks the story. */
export class ScentSystem {
  private readonly definitions:readonly ScentDefinition[];
  private readonly sources=new Map<string,Source>();
  private readonly cachedPaths=new Map<string,CachedPath>();
  private filter:Set<ScentType>|null=null;
  private time=0;
  private expires=0;
  private readonly duration:number;
  constructor(definitions:readonly ScentDefinition[],private readonly events?:EventBus,private readonly options:ScentOptions={}){
    this.duration=positiveOr(options.duration,9);
    const ids=new Set<string>();
    this.definitions=definitions.map(d=>{
      if(!d.id||ids.has(d.id)||!SCENT_TYPES.has(d.type)||!validPosition(d.position))throw new Error('Invalid or duplicate scent: '+d.id);
      if(d.intensity!==undefined&&(!Number.isFinite(d.intensity)||d.intensity<=0||d.intensity>1))throw new Error('Scent intensity must be within (0,1]');
      for(const value of [d.lifetimeSeconds,d.range,d.detectRadius])if(value!==undefined&&(!Number.isFinite(value)||value<=0))throw new Error('Invalid scent duration or radius');
      ids.add(d.id);return {...d,position:copy(d.position)}
    });
    this.reset();
  }
  get active():boolean{return this.expires>this.time}
  get remaining():number{return Math.max(0,this.expires-this.time)}
  reset():void{
    this.time=0;this.expires=0;this.filter=null;this.sources.clear();this.cachedPaths.clear();
    for(const definition of this.definitions)this.sources.set(definition.id,{definition,position:copy(definition.position),enabled:true,detected:false,createdAt:0});
  }
  setFilter(types?:readonly ScentType[]):void{this.filter=types?new Set(types):null}
  activate(types?:readonly ScentType[]):void{if(types)this.setFilter(types);this.expires=this.time+this.duration}
  deactivate():void{this.expires=this.time}
  toggle(types?:readonly ScentType[]):boolean{
    if(this.active)this.deactivate();
    else this.activate(types);
    return this.active;
  }
  update(dt:number):void{
    if(!Number.isFinite(dt)||dt<=0)return;
    this.time+=dt;
    if(!this.active)this.cachedPaths.clear();
  }
  setEnabled(id:string,enabled:boolean):boolean{
    const s=this.sources.get(id);if(!s)return false;s.enabled=enabled;this.cachedPaths.delete(id);return true;
  }
  moveSource(id:string,position:Vec3):boolean{
    const s=this.sources.get(id);if(!s||!validPosition(position))return false;
    if(itemDistance(s.position,position)>.1)this.cachedPaths.delete(id);
    s.position=copy(position);return true;
  }
  /** Reintroduce a dynamic trail/quest clue deliberately; re-enabling alone does not re-emit detection. */
  refresh(id:string,position?:Vec3):boolean{
    const s=this.sources.get(id);if(!s||(position&&!validPosition(position)))return false;
    if(position)s.position=copy(position);
    s.createdAt=this.time;s.enabled=true;s.detected=false;this.cachedPaths.delete(id);return true;
  }
  signal(id:string,player:Vec3):ScentSignal|null{
    const s=this.sources.get(id);
    return s?this.read(s,player):null;
  }
  private read(s:Source,player:Vec3):ScentSignal|null{
    if(!this.active||!validPosition(player)||!s.enabled||(this.filter&&!this.filter.has(s.definition.type)))return null;
    const d=itemDistance(s.position,player),range=s.definition.range??38;
    if(d>range)return null;
    const age=s.definition.persistent?1:clamp(1-(this.time-s.createdAt)/(s.definition.lifetimeSeconds??35));
    const intensity=(s.definition.intensity??1)*age*clamp(1-d/range);
    if(intensity<=0)return null;
    return {id:s.definition.id,type:s.definition.type,position:copy(s.position),intensity,distance:d};
  }
  visible(player:Vec3):ScentSignal[]{
    return [...this.sources.values()].flatMap(s=>{const signal=this.read(s,player);return signal?[signal]:[]})
      .sort((a,b)=>b.intensity-a.intensity||(a.id<b.id?-1:a.id>b.id?1:0));
  }
  /** Detection is one-shot per source until reset/explicit refresh. */
  detect(player:Vec3,id:string):boolean{
    const source=this.sources.get(id);if(!source||source.detected)return false;
    const signal=this.read(source,player);
    if(!signal||signal.distance>(source.definition.detectRadius??2)||this.options.canDetect&&!this.options.canDetect(player,source.position))return false;
    source.detected=true;this.events?.emit('scent.detected',{scentId:id});return true;
  }
  private path(player:Vec3,signal:ScentSignal):readonly Vec3[]|null{
    if(!this.options.route)return [player,signal.position];
    const cached=this.cachedPaths.get(signal.id);
    if(cached&&this.time-cached.time<.25&&itemDistance(cached.from,player)<.35&&itemDistance(cached.target,signal.position)<.1)return cached.path;
    const nodes=this.options.route(player,signal.position);
    const path=nodes&&nodes.every(validPosition)
      ? nodes.length>0?[copy(player),...nodes.map(copy)]
        : signal.distance<=(this.sources.get(signal.id)?.definition.detectRadius??2)?[copy(player),signal.position]:null
      : null;
    this.cachedPaths.set(signal.id,{time:this.time,from:copy(player),target:signal.position,path});
    return path;
  }
  /** Evenly spaced samples follow the route rather than cutting through buildings.
   * Renderer can map type to icon/color and intensity to size/opacity. */
  trail(player:Vec3,id:string,count=14):ScentPoint[]{
    const signal=this.signal(id,player);
    if(!signal||signal.distance<.1||!Number.isFinite(count)||count<1)return [];
    const path=this.path(player,signal);if(!path||path.length<2)return [];
    const sizes=path.slice(1).map((p,i)=>itemDistance(p,path[i])),total=sizes.reduce((sum,n)=>sum+n,0);
    if(total<.1)return [];
    const points:ScentPoint[]=[];let segment=0,offset=0;
    count=Math.min(64,Math.floor(count));
    for(let i=0;i<count;i++){
      const progress=(i+1)/(count+1),distance=total*progress;
      while(segment<sizes.length-1&&distance>offset+sizes[segment])offset+=sizes[segment++];
      const len=sizes[segment],f=len<1e-8?0:clamp((distance-offset)/len);
      const from=path[segment],to=path[segment+1];
      points.push({position:[from[0]+(to[0]-from[0])*f,from[1]+(to[1]-from[1])*f,from[2]+(to[2]-from[2])*f],
        intensity:signal.intensity*(.35+.65*progress),type:signal.type});
    }
    return points;
  }
}
