import type { Vec3 } from '@caramelo/shared';
import type { NavigationGrid } from './NavigationGrid';
import { normalizeReputation, reputationLevel, type ReputationLevel } from './reputation';

export type NpcKind='dog'|'human'|'motorcycle';
export type NpcState='idle'|'patrol'|'react'|'chase'|'flee'|'approach'|'return';
export type NpcStimulusType='bark'|'theft'|'kindness'|'retreat'|'release';
export interface NpcConfig {
  readonly id:string;
  readonly kind:NpcKind;
  readonly home:Vec3;
  readonly patrol?:readonly Vec3[];
  readonly anchored?:boolean;
  readonly initialReputation?:number;
  readonly speed?:number;
  readonly perception?:number;
}
export interface NpcStimulus { readonly id:string;readonly type:NpcStimulusType;readonly position:Vec3 }
export interface NpcSnapshot {
  readonly id:string;readonly state:NpcState;readonly position:Vec3;
  /** Degrees around +Y, 0 points along +Z. */
  readonly yaw:number;readonly speed:number;readonly reputation:number;readonly level:ReputationLevel;
  readonly anchored:boolean;
}
interface Agent {
  config:NpcConfig;home:Vec3;position:Vec3;state:NpcState;yaw:number;speed:number;score:number;anchored:boolean;
  reactionUntil:number;stimulusCooldown:number;decisionIn:number;idleUntil:number;forceFleeUntil:number;
  focus:Vec3|null;lastSeen:Vec3|null;seenUntil:number;escapeIndex:number;patrolIndex:number;waypoints:Vec3[];goal:Vec3|null;nextPlan:number;
}
const DECISION_INTERVAL=.2;
const REPLAN_INTERVAL=.65;
const MOVE_EPS=.025;
const distance=(a:Vec3,b:Vec3)=>Math.hypot(a[0]-b[0],a[2]-b[2]);
const copy=(p:Vec3):Vec3=>[p[0],p[1],p[2]];
const yawTo=(from:Vec3,to:Vec3)=>Math.atan2(to[0]-from[0],to[2]-from[2])*180/Math.PI;
const positiveOr=(value:number|undefined,fallback:number)=>Number.isFinite(value)&&value!>0?value!:fallback;
const inside=(p:Vec3)=>p.every(Number.isFinite);

/** Local deterministic NPC behavior. Call only while gameplay simulates, on the fixed tick.
 * Anchored mission actors can react/turn but cannot move until explicitly released or retreated. */
export class NpcDirector {
  private agents=new Map<string,Agent>();
  private time=0;
  private decisions=0;
  private routes=0;
  constructor(private readonly nav:NavigationGrid,private readonly configs:readonly NpcConfig[],private readonly onReputation?:(id:string,score:number)=>void){
    this.reset();
  }
  reset(saved:Readonly<Record<string,number>>={}):void{
    this.agents.clear();this.time=0;this.decisions=0;this.routes=0;
    this.configs.forEach((config,index)=>{
      if(!config.id||this.agents.has(config.id))throw new Error('Missing or duplicate NPC ID');
      if(!inside(config.home))throw new Error('Invalid NPC home: '+config.id);
      const home=this.nav.nearestWalkable(config.home,3);
      if(!home)throw new Error('No safe NPC home: '+config.id);
      const score=normalizeReputation(Object.hasOwn(saved,config.id)?saved[config.id]:config.initialReputation);
      this.agents.set(config.id,{config,home,position:home,state:'idle',yaw:0,speed:0,score,anchored:!!config.anchored,
        reactionUntil:0,stimulusCooldown:0,decisionIn:index%5*DECISION_INTERVAL/5,idleUntil:.6,forceFleeUntil:0,
        focus:null,lastSeen:null,seenUntil:0,escapeIndex:0,patrolIndex:0,waypoints:[],goal:null,nextPlan:0});
    });
  }
  get(id:string):NpcSnapshot|undefined{
    const a=this.agents.get(id);return a?this.snapshot(a):undefined;
  }
  snapshots():NpcSnapshot[]{return [...this.agents.values()].map(a=>this.snapshot(a))}
  private snapshot(a:Agent):NpcSnapshot{return {id:a.config.id,position:copy(a.position),state:a.state,yaw:a.yaw,speed:a.speed,reputation:a.score,level:reputationLevel(a.score),anchored:a.anchored}}
  reputationSnapshot():Record<string,number>{return Object.fromEntries([...this.agents].map(([id,a])=>[id,a.score]))}
  stats(){return {decisions:this.decisions,routeRequests:this.routes}}
  private adjust(a:Agent,delta:number){
    const score=normalizeReputation(a.score+delta);
    if(a.score!==score){a.score=score;this.onReputation?.(a.config.id,score)}
  }
  /** Targeted stimuli must be in perception range, except explicit script release/retreat.
   * Bark/theft/kindness have a local cooldown to avoid key-repeat reputation farming. */
  stimulus(event:NpcStimulus):boolean{
    const a=this.agents.get(event.id);
    if(!a||!inside(event.position))return false;
    const scripted=event.type==='retreat'||event.type==='release';
    if(!scripted&&(distance(a.position,event.position)>this.perception(a)||this.time<a.stimulusCooldown))return false;
    a.focus=copy(event.position);
    if(event.type==='release'){
      a.anchored=false;a.idleUntil=this.time;a.decisionIn=0;
      return true;
    }
    if(event.type==='retreat'){
      a.anchored=false;a.forceFleeUntil=this.time+2.6;a.reactionUntil=this.time;a.escapeIndex=0;
      this.state(a,'flee');a.decisionIn=0;
      return true;
    }
    a.stimulusCooldown=this.time+.65;
    this.adjust(a,event.type==='kindness'?25:event.type==='theft'?-35:-15);
    this.state(a,'react');a.reactionUntil=this.time+.8;a.decisionIn=0;
    return true;
  }
  update(dt:number,player:Vec3):void{
    if(!Number.isFinite(dt)||dt<=0||!inside(player))return;
    dt=Math.min(dt,.25);
    this.time+=dt;
    for(const a of this.agents.values()){
      a.decisionIn-=dt;
      // Never run catch-up decision loops; stagger decisions and cap replan frequency.
      if(a.decisionIn<=1e-8){a.decisionIn+=DECISION_INTERVAL;if(a.decisionIn<=0)a.decisionIn=DECISION_INTERVAL;this.decisions++;this.decide(a,player)}
      this.move(a,dt,player);
    }
  }
  private perception(a:Agent){return positiveOr(a.config.perception,a.config.kind==='dog'?7:5)}
  private state(a:Agent,state:NpcState){
    if(a.state!==state){a.state=state;this.clearRoute(a)}
  }
  private clearRoute(a:Agent){a.waypoints=[];a.goal=null;a.nextPlan=0}
  private decide(a:Agent,player:Vec3){
    if(this.time<a.reactionUntil){this.state(a,'react');return}
    if(a.anchored){this.state(a,'idle');return}
    const d=distance(a.position,player),fromHome=distance(a.position,a.home),level=reputationLevel(a.score);
    const reacting=a.state==='react';
    if(this.time<a.forceFleeUntil){
      this.state(a,'flee');
      if(!a.goal)this.escape(a,a.focus??player);
      return;
    }
    // After a scripted retreat, stay out of the mission marker rather than immediately returning.
    if(a.forceFleeUntil>0){
      if(a.state==='flee'){a.home=copy(a.position);a.idleUntil=this.time+1;a.anchored=!!a.config.anchored}
      a.forceFleeUntil=0;a.focus=null;this.state(a,'idle');return;
    }
    // Hysteresis and a home leash guarantee that chasing can end.
    const visible=this.nav.canTraverse(a.position,player);
    const near=d<(a.state==='chase'||a.state==='approach'?this.perception(a)+1:this.perception(a));
    if(near&&visible&&fromHome<12&&a.config.kind!=='motorcycle'){
      if(level==='hostile'&&a.config.kind==='dog'){
        a.lastSeen=copy(player);a.seenUntil=this.time+1.2;
        this.state(a,'chase');
        if(d>1.3)this.plan(a,player);else this.clearRoute(a);
        return;
      }
      if((level==='suspicious'||level==='hostile')&&(reacting||a.state==='flee')&&d<4){
        this.state(a,'flee');if(!a.goal||a.waypoints.length===0)this.escape(a,player);
        return;
      }
      if(level==='friendly'||level==='protective'){
        this.state(a,'approach');if(d>1.6)this.plan(a,player);else this.clearRoute(a);
        return;
      }
    }
    if(a.state==='chase'&&level==='hostile'&&a.lastSeen&&this.time<a.seenUntil&&fromHome<12){
      if(distance(a.position,a.lastSeen)>.45)this.plan(a,a.lastSeen);else this.clearRoute(a);
      return;
    }
    if(a.state==='chase'||a.state==='approach'||a.state==='flee'||a.state==='return'||fromHome>14){
      this.state(a,'return');
      if(fromHome>.35)this.plan(a,a.home);
      else {this.state(a,'idle');a.idleUntil=this.time+.7}
      return;
    }
    if(this.time<a.idleUntil){this.state(a,'idle');return}
    const route=a.config.patrol??[];
    if(!route.length){
      this.state(a,fromHome>.35?'return':'idle');if(fromHome>.35)this.plan(a,a.home);return;
    }
    const point=route[a.patrolIndex%route.length];
    if(distance(a.position,point)<.35){a.patrolIndex=(a.patrolIndex+1)%route.length;a.idleUntil=this.time+.8;this.state(a,'idle');return}
    this.state(a,'patrol');
    // Unreachable waypoint should not stall the entire routine.
    const canPlan=this.time>=a.nextPlan;
    if(!this.plan(a,point)&&canPlan&&!a.goal){
      a.patrolIndex=(a.patrolIndex+1)%route.length;this.state(a,'idle');a.idleUntil=this.time+.8;
    }
  }
  private plan(a:Agent,target:Vec3):boolean{
    if(a.goal&&distance(a.goal,target)<.7)return true;
    if(this.time<a.nextPlan)return !!a.goal;
    this.routes++;a.nextPlan=this.time+REPLAN_INTERVAL;
    const goal=this.nav.isWalkable(target)?copy(target):this.nav.nearestWalkable(target,1.6);
    if(!goal)return false;
    const path=this.nav.route(a.position,goal);
    if(!path){a.waypoints=[];a.goal=null;return false}
    a.goal=goal;a.waypoints=path;
    return true;
  }
  private escape(a:Agent,away:Vec3){
    if(this.time<a.nextPlan)return;
    // Deterministic alternatives so even a dog with its back against a wall can retreat.
    const angle=Math.atan2(a.position[0]-away[0],a.position[2]-away[2]);
    const base=distance(a.position,away)<.1?a.yaw*Math.PI/180:angle;
    const offsets=[0,Math.PI/4,-Math.PI/4,Math.PI/2,-Math.PI/2,Math.PI];
    const candidates=offsets.map(offset=>[a.position[0]+Math.sin(base+offset)*3.5,0,a.position[2]+Math.cos(base+offset)*3.5] as const)
      .filter(p=>this.nav.isWalkable(p)&&distance(p,away)>distance(a.position,away)+.5);
    const direct=candidates.find(p=>this.nav.canTraverse(a.position,p));
    if(direct){this.plan(a,direct);return}
    if(candidates.length){
      this.plan(a,candidates[a.escapeIndex%candidates.length]);a.escapeIndex++;
      return;
    }
    a.nextPlan=this.time+REPLAN_INTERVAL;
  }
  private move(a:Agent,dt:number,player:Vec3){
    a.speed=0;
    if(a.anchored||a.state==='react'||a.state==='idle'){
      const focus=a.state==='react'?a.focus:player;
      if(focus&&distance(a.position,focus)>.1&&distance(a.position,focus)<this.perception(a))a.yaw=yawTo(a.position,focus);
      return;
    }
    const base=positiveOr(a.config.speed,a.config.kind==='motorcycle'?3.5:a.config.kind==='dog'?1.75:1.1);
    const speed=base*(a.state==='chase'||a.state==='flee'?1.6:1);
    let budget=dt*speed,moved=0;
    while(budget>MOVE_EPS/4&&a.waypoints.length){
      const target=a.waypoints[0],d=distance(a.position,target);
      if(d<MOVE_EPS){a.waypoints.shift();continue}
      const amount=Math.min(d,budget),f=amount/d;
      const next:Vec3=[a.position[0]+(target[0]-a.position[0])*f,0,a.position[2]+(target[2]-a.position[2])*f];
      if(!this.nav.canTraverse(a.position,next)){this.clearRoute(a);a.nextPlan=this.time+REPLAN_INTERVAL;break}
      a.yaw=yawTo(a.position,next);a.position=next;moved+=amount;budget-=amount;
      if(amount>=d-MOVE_EPS)a.waypoints.shift();
    }
    a.speed=moved/dt;
  }
}
