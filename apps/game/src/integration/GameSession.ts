import * as pc from 'playcanvas';
import type { GameSystem, Quality, Vec3 } from '@caramelo/shared';
import type { Runtime } from '../engine/runtime';
import { createVillage, type Village } from '../world/regions/vila';
import { PlayerController } from '../gameplay/player';
import { createCaramelo, type DogVisual } from '../animation/caramelo';
import { MissionEngine, verticalSliceMissions } from '../gameplay/missions';
import { missionDialogue } from '../narrative';
import { PropFactory } from './props';
import { Effects } from '../audio/effects';
import { readSave, writeSave, clearSave, type PrototypeSave } from '../persistence/prototypeSave';
import { CinematicPlayer, meetMiguel } from '../cinematics';
import { NavigationGrid,NpcDirector } from '../ai';
import { meetPerformance } from '../cinematics/meetPerformance';
import { Inventory } from '../gameplay/inventory';
import { InteractionSystem } from '../gameplay/interactions';
import { ScentSystem } from '../gameplay/scent';
import type { DogPose } from '../animation/rig-state';

export type Mode='menu'|'playing'|'pause'|'cinematic'|'complete';
export interface GameView {
 mode:Mode; carrying:string; title:string; chapter:string; description:string; step:number;total:number;distance:number;
 direction:number;hint:string;toast:string;caption:string;sniff:boolean;hasSave:boolean;backend:string;
 position:Vec3; target:Vec3; quality:Quality;
}
const d=(a:Vec3,b:Vec3)=>Math.hypot(a[0]-b[0],a[2]-b[2]);
const pos=(e:pc.Entity):Vec3=>{const p=e.getPosition();return [p.x,p.y,p.z]};

export class GameSession implements GameSystem {
  readonly missions=new MissionEngine(verticalSliceMissions);
  private readonly world:Village;
  private readonly npcs:NpcDirector;
  private readonly dog:DogVisual;
  private readonly rival:DogVisual;
  private readonly props:PropFactory;
  private readonly player:PlayerController;
  private readonly camera:pc.Entity;
  private readonly bike:pc.Entity;
  private readonly bread:pc.Entity;
  private readonly ball:pc.Entity;
  private readonly inventory:Inventory;
  private readonly items:InteractionSystem;
  private readonly scent:ScentSystem;
  private readonly itemVisuals:Readonly<Record<string,pc.Entity>>;
  private readonly nav:NavigationGrid;
  private breadCarryTime=0;
  private readonly miguel:pc.Entity;
  private readonly cinemaSnack:pc.Entity;
  private readonly cinemaArm:pc.Entity;
  private readonly cinemaHand:pc.Entity;
  private readonly armRest:pc.Vec3;
  private readonly handRest:pc.Vec3;
  private readonly cinemaFeet:{entity:pc.Entity;position:pc.Vec3;scale:pc.Vec3}[];
  private cinemaDogPose:DogPose='idle';
  private cinemaMiguelGround=0;
  private readonly lourdes:pc.Entity;
  private readonly marker:pc.Entity;
  private readonly ring:pc.Entity;
  private readonly trails:pc.Entity[]=[];
  private readonly effects=new Effects();
  private readonly cinema:CinematicPlayer;
  private unsubs:(()=>void)[]=[];
  private mode:Mode='menu';
  private quality:Quality='medium';
  private t=0;private uiTime=0;private bikeTime=0;private actionTime=0;private barkTime=0;private toastTime=0;
  private toast='';private caption='';private rivalBarks=0;private chaseHold=0;
  private starting:Vec3;private checkpoint:PrototypeSave|null=readSave();private scarf=false;private disposed=false;private pose:'idle'|'sniff'|'bark'|'jump'|'happy'='idle';
  constructor(private runtime:Runtime,private publish:(view:GameView)=>void){
    const app=runtime.app;
    this.camera=new pc.Entity('Follow camera');this.camera.addComponent('camera',{clearColor:new pc.Color(.64,.77,.79),fov:53,nearClip:.075,farClip:120});app.root.addChild(this.camera);
    app.scene.ambientLight=new pc.Color(.56,.53,.49);
    const sun=new pc.Entity('Golden morning');sun.addComponent('light',{type:'directional',color:new pc.Color(1,.89,.74),intensity:1.55,castShadows:true,shadowResolution:1024,shadowDistance:40,normalOffsetBias:.08,shadowBias:.15});
    sun.setEulerAngles(51,-35,0);app.root.addChild(sun);
    const fill=new pc.Entity('Cool sky fill');fill.addComponent('light',{type:'directional',color:new pc.Color(.69,.82,1),intensity:.28});fill.setEulerAngles(28,145,0);app.root.addChild(fill);
    this.world=createVillage(app);this.starting=this.world.spawn;
    this.props=new PropFactory(app);
    this.dog=createCaramelo(app);this.rival=createCaramelo(app,'Trovão','rival');
    this.rival.entity.setPosition(...this.markerPosition('territory'));this.rival.entity.setEulerAngles(0,90,0);
    this.player=new PlayerController(app,{actor:this.dog.entity,spawn:this.world.spawn,bounds:this.world.bounds,colliders:this.world.colliders,camera:this.camera,events:runtime.events});
    this.bike=this.props.motorcycle();this.bike.setPosition(...this.markerPosition('moto'));this.bike.setEulerAngles(0,180,0);
    this.bread=this.props.bread();this.bread.setPosition(...this.markerPosition('bread'));
    this.ball=this.props.ball();this.ball.setPosition(...this.markerPosition('scent'));
    this.miguel=this.props.human('Miguel','#4B7794','#B98251',true);this.miguel.setPosition(...this.markerPosition('miguel'));this.miguel.setEulerAngles(0,180,0);
    const arms=this.miguel.children.filter(child=>child.name==='arm') as pc.Entity[];
    const hands=this.miguel.children.filter(child=>child.name==='hand') as pc.Entity[];
    this.cinemaArm=arms[1];this.cinemaHand=hands[1];
    this.armRest=this.cinemaArm.getLocalPosition().clone();this.handRest=this.cinemaHand.getLocalPosition().clone();
    this.cinemaFeet=(this.miguel.children.filter(child=>child.name==='leg'||child.name==='shoe') as pc.Entity[]).map(entity=>({entity,position:entity.getLocalPosition().clone(),scale:entity.getLocalScale().clone()}));
    this.cinemaSnack=this.props.bread();this.cinemaSnack.reparent(this.cinemaHand);this.cinemaSnack.setLocalScale(.85,.85,.85);this.cinemaSnack.setLocalPosition(0,-.015,.13);this.cinemaSnack.enabled=false;
    this.lourdes=this.props.human('Dona Lourdes','#C88265','#D8AB78');const b=this.markerPosition('bread');this.lourdes.setPosition(b[0]-.65,0,b[2]-1.7);
    const nav=new NavigationGrid(this.world.bounds,this.world.colliders,{cellSize:.8,clearance:.4});this.nav=nav;
    this.npcs=new NpcDirector(nav,[
      {id:'trovao',kind:'dog',home:this.markerPosition('territory'),anchored:true,initialReputation:-15},
      {id:'lourdes',kind:'human',home:pos(this.lourdes),anchored:true,patrol:[[-6.6,0,-11.8],[-6.5,0,-8.4],[-6.7,0,-6.8]],speed:.85},
      {id:'miguel',kind:'human',home:this.markerPosition('miguel'),anchored:true,initialReputation:5},
    ],(npcId,score)=>runtime.events.emit('reputation.changed',{npcId,score}));
    this.syncNpcs();
    const stickPosition=this.markerPosition('home'),trashPosition:Vec3=[3.9,0,17.5];
    this.itemVisuals={bread:this.bread,ball:this.ball,stick:this.props.stick(),trash:this.props.trash()};
    this.inventory=new Inventory([
      {id:'bread',kind:'food',position:this.markerPosition('bread'),ownerId:'lourdes',consumable:true,range:2.25},
      {id:'ball',kind:'ball',position:this.markerPosition('scent'),range:2.2},
      {id:'stick',kind:'stick',position:stickPosition,range:1.7},
      {id:'trash',kind:'trash',position:trashPosition,range:1.6},
    ],runtime.events,(ownerId,_itemId,player)=>this.npcs.stimulus({id:ownerId,type:'theft',position:player}));
    this.items=new InteractionSystem(this.inventory,{lineOfSight:(a,b)=>nav.canTraverse(a,b),canDrop:p=>nav.isWalkable(p)});
    this.scent=new ScentSystem([
      {id:'scent',type:'object',position:this.markerPosition('scent'),persistent:true,detectRadius:2.2},
      {id:'bread-smell',type:'food',position:this.markerPosition('bread'),range:18,lifetimeSeconds:120},
      {id:'trash-smell',type:'trash',position:trashPosition,range:12,persistent:true},
    ],runtime.events,{duration:9,route:(a,b)=>nav.route(a,b),canDetect:(a,b)=>nav.canTraverse(a,b)});
    this.syncItems();
    this.marker=this.props.group('Objetivo');this.props.mesh(this.marker,'halo','torus','#F5C459',[0,.055,0],[1.7,.12,1.7],[0,0,0],true,false);
    this.props.mesh(this.marker,'seta','cone','#F7CD6B',[0,1.8,0],[.31,.46,.31],[180,0,0],true,false);
    this.ring=this.props.mesh(app.root,'latido','torus','#E7B34E',[0,.04,0],[1,.09,1],[0,0,0],true,false);this.ring.enabled=false;
    for(let i=0;i<14;i++){const m=this.props.mesh(app.root,'rastro olfativo','sphere','#F1C566',[0,0,0],[.12,.12,.12],[0,0,0],true,false);m.enabled=false;this.trails.push(m)}
    this.cinema=new CinematicPlayer({
      setCamera:(p,target)=>{this.camera.setPosition(...p);this.camera.lookAt(...target)},
      setCaption:caption=>{this.caption=caption;this.emit()},
      setControl:enabled=>{this.player.setEnabled(enabled);if(!enabled)this.mode='cinematic';else this.resetMeetPerformance()},
      onCue:cue=>{if(cue==='sfx.sniff')this.effects.sound('sniff')}, 
      onFinished:()=>{this.caption='';if(this.inventory.heldId==='ball')this.items.deliver();this.syncItems();this.scarf=true;this.dog.setScarf(true);this.advance('interaction.completed','miguel');this.mode='complete';this.player.setEnabled(false);this.emit()},
    });
  }
  private markerPosition(id:string):Vec3{return this.world?.markers[id]??[0,0,0]}
  async init(){
    await this.runtime.systems.add(this.player);this.player.setEnabled(false);
    this.camera.setPosition(this.starting[0]+2.45,1.65,this.starting[2]+3.1);this.camera.lookAt(this.starting[0],.56,this.starting[2]);
    this.unsubs.push(this.runtime.events.on('player.action',event=>this.action(event.action)));
    window.addEventListener('keydown',this.onKeydown);
    document.addEventListener('visibilitychange',this.onVisibility);
    this.emit();
  }
  private onKeydown=(event:KeyboardEvent)=>{if(event.code==='Escape'&&!event.repeat){if(this.mode==='playing')this.pause();else if(this.mode==='pause')this.resume();else if(this.mode==='cinematic')this.skip()}};
  private onVisibility=()=>{if(document.visibilityState==='hidden')this.pause()};
  retry(){if(this.mode==='pause')this.start(true)}
  start(useSave:boolean){
    this.effects.unlock();this.cinema.stop();
    let save=useSave?this.checkpoint:null;
    if(!useSave){clearSave();this.checkpoint=null}
    this.missions.reset();
    if(save&&!this.missions.restore(save.mission)){this.checkpoint=null;clearSave();save=null}
    this.scarf=!!save?.scarf;this.dog.setScarf(this.scarf);
    this.npcs.reset(save?.reputation);
    if(this.missions.completed.includes('ch01.bread'))this.npcs.stimulus({id:'lourdes',type:'release',position:this.markerPosition('bread')});
    if(this.missions.completed.includes('ch01.territory'))this.npcs.stimulus({id:'trovao',type:'retreat',position:this.markerPosition('territory')});
    this.syncNpcs();
    this.inventory.reset();
    const loadedInventory=!!save?.inventory&&this.inventory.restore(save.inventory,p=>this.nav.isWalkable(p));
    const ballState=this.inventory.get('ball')?.state;
    const validProgress=(this.missions.completed.includes('ch02.meet')?ballState==='consumed':this.missions.completed.includes('ch01.scent')?ballState!=='consumed':ballState==='world')&&
      (this.missions.completed.includes('ch01.bread')||this.inventory.get('bread')?.state==='world');
    if(!loadedInventory||!validProgress){
      this.inventory.reset();
      const before=this.inventory.snapshot(),breadDone=this.missions.completed.includes('ch01.bread'),ballDone=this.missions.completed.includes('ch01.scent'),meetDone=this.missions.completed.includes('ch02.meet');
      this.inventory.restore({...before,items:before.items.map(item=>item.id==='bread'&&breadDone?{...item,state:'consumed',stolen:true}:item.id==='ball'&&ballDone?{...item,state:meetDone?'consumed':'carried'}:item)});
    }
    this.breadCarryTime=this.inventory.heldId==='bread'?5:0;
    this.scent.reset();this.syncItems();this.rivalBarks=0;this.bikeTime=0;this.chaseHold=0;
    const b=this.world.bounds, p=save?.position;
    this.starting=p&&p[0]>=b.minX&&p[0]<=b.maxX&&p[2]>=b.minZ&&p[2]<=b.maxZ?[p[0],this.world.spawn[1],p[2]]:this.world.spawn;this.player.setSpawn(this.starting);this.player.respawn('checkpoint');this.player.setEnabled(true);
    this.mode=this.missions.isFinished?'complete':'playing';this.player.setEnabled(this.mode==='playing');this.runtime.systems.clock.paused=false;this.feedback('Santa Aurora · Manhã de sol',3);this.emit();
  }
  pause(){if(this.mode!=='playing')return;this.mode='pause';this.player.setEnabled(false);this.runtime.systems.clock.paused=true;this.emit()}
  resume(){if(this.mode!=='pause')return;this.mode='playing';this.runtime.systems.clock.paused=false;this.player.setEnabled(true);this.emit()}
  menu(){this.cinema.stop();this.mode='menu';this.player.setEnabled(false);this.runtime.systems.clock.paused=false;this.emit()}
  skip(){if(this.mode==='cinematic')this.cinema.skip()}
  setQuality(q:Quality){this.quality=q;this.runtime.setQuality(q);this.emit()}
  setVolume(v:number){this.effects.volume(v)}
  touchMove(x:number,y:number){if(this.mode==='playing')this.player.input.setTouchMove(x,y)}
  touchSprint(active:boolean){if(this.mode==='playing')this.player.input.setTouchSprint(active)}
  touchAction(action:'jump'|'bark'|'sniff'|'interact'){if(this.mode==='playing')this.player.input.touchAction(action)}
  clearTouch(){this.player.input.clearTouch()}
  private feedback(text:string,seconds=2.5){this.toast=text;this.toastTime=seconds;this.emit()}
  private currentTarget():Vec3{
    const mission=this.missions.current;
    if(mission?.markerId==='moto')return pos(this.bike);
    if(mission?.markerId==='miguel'&&this.inventory.get('ball')?.state==='world')return this.inventory.get('ball')!.position;
    return this.markerPosition(mission?.markerId??'miguel');
  }
  private advance(type:string,target:string){
    const current=this.missions.current;if(!current)return false;
    const previousCount=this.missions.completed.length;
    if(!this.missions.dispatch({type,target}))return false;
    this.effects.sound('success');
    const line=missionDialogue[current.id]?.[0];
    if(line&&current.id!=='ch02.meet')this.feedback(line.speaker+': '+line.text,3);
    if(this.missions.completed.length>previousCount)this.save();this.emit();return true;
  }
  private save(){
    const p=this.player.position();
    this.checkpoint={version:1,mission:this.missions.snapshot(),position:[p[0],this.world.spawn[1],p[2]],scarf:this.scarf,reputation:this.npcs.reputationSnapshot(),inventory:this.inventory.snapshot()};
    writeSave(this.checkpoint);
  }
  private action(action:'bark'|'sniff'|'jump'|'interact'){
    if(this.mode!=='playing')return;
    const mission=this.missions.current, dist=d(this.player.position(),this.currentTarget());
    if(action==='bark'){
      this.effects.sound('bark');
      for(const id of ['trovao','lourdes','miguel'])this.npcs.stimulus({id,type:'bark',position:this.player.position()});
      this.barkTime=.66;this.actionTime=.35;this.pose='bark';
      if(mission?.markerId==='territory'&&dist<3.4){this.rivalBarks++;if(this.rivalBarks>=2){this.npcs.stimulus({id:'trovao',type:'retreat',position:this.player.position()});this.advance('territory.resolved','territory')}else this.feedback('Trovão hesitou. Mais um latido!',2)}
    }else if(action==='sniff'){
      this.scent.toggle(mission?.markerId==='scent'?['object']:['food','trash','object']);this.effects.sound('sniff');this.pose=this.scent.active?'sniff':'idle';this.actionTime=.7;
      if(mission?.markerId==='scent')this.findBall()
    }else if(action==='jump'){this.effects.sound('jump');this.actionTime=.55;this.pose='jump'}
    else if(action==='interact'){
      const p=this.player.position(),held=this.inventory.heldId;
      if(mission?.markerId==='miguel'&&held==='ball'&&d(p,pos(this.miguel))<2.75){
        this.npcs.stimulus({id:'miguel',type:'kindness',position:p});this.playMeet();return;
      }
      if(held){
        const result=held==='bread'?this.items.consume():this.items.drop([p[0],this.world.spawn[1],p[2]]);
        if(result.ok){this.breadCarryTime=0;this.syncItems();this.feedback(held==='bread'?'Nhac!':'Objeto solto.',1.4)}else this.feedback('Não dá para soltar aqui.',1.3);
        return;
      }
      const targetItem=mission?.markerId==='bread'?'bread':mission?.markerId==='miguel'&&this.inventory.get('ball')?.state==='world'?'ball':null;
      const selected=targetItem&&this.items.inRange(targetItem,p)?this.inventory.get(targetItem):this.items.closest(p,item=>item.id==='stick'||item.id==='trash'||item.id==='ball'&&this.missions.completed.includes('ch01.scent'));
      if(selected&&this.items.pick(selected.id,p).ok){
        this.effects.sound('pick');this.syncItems();
        if(selected.id==='bread'){this.breadCarryTime=5;this.npcs.stimulus({id:'lourdes',type:'release',position:p});this.advance('item.picked','bread')}
        else this.feedback('Objeto na boca · E para soltar',1.5);
      }else this.feedback('Chegue mais perto do objetivo.',1.5);
    }
  }
  private findBall(){
    const p=this.player.position();
    if(!this.scent.active||d(p,this.markerPosition('scent'))>2.2)return;
    if(this.inventory.heldId==='bread'){this.items.consume();this.breadCarryTime=0}
    if(this.inventory.heldId||!this.items.inRange('ball',p))return;
    if(this.scent.detect(p,'scent')&&this.items.pick('ball',p).ok){
      this.scent.deactivate();this.syncItems();this.effects.sound('pick');this.advance('scent.detected','scent');
    }
  }
  private syncItems(){
    for(const item of this.inventory.items()){
      const entity=this.itemVisuals[item.id];if(!entity)continue;
      entity.enabled=item.state!=='consumed';
      if(item.state==='world'){entity.setLocalScale(1,1,1);entity.setPosition(...item.position);entity.setEulerAngles(0,0,0)}
      if(item.id==='ball'){this.scent.setEnabled('scent',item.state==='world');if(item.state==='world')this.scent.moveSource('scent',item.position)}
      if(item.id==='bread')this.scent.setEnabled('bread-smell',item.state==='world');
      if(item.id==='trash'){this.scent.setEnabled('trash-smell',item.state==='world');if(item.state==='world')this.scent.moveSource('trash-smell',item.position)}
    }
  }
  private placeCarried(){
    const held=this.inventory.heldId;if(!held)return;
    const entity=this.itemVisuals[held],mouth=this.dog.mouthPosition();
    const scale=held==='bread'?.65:held==='stick'?.85:.80;entity.setLocalScale(scale,scale,scale);entity.setPosition(mouth.x,mouth.y-.12*scale,mouth.z);entity.setRotation(this.dog.entity.getRotation());
  }
  private playMeet(){
    const player=this.player.position(),miguel=pos(this.miguel);
    const dx=miguel[0]-player[0],dz=miguel[2]-player[2];
    if(Math.hypot(dx,dz)>.05){
      this.dog.entity.setEulerAngles(0,Math.atan2(dx,dz)*pc.math.RAD_TO_DEG,0);
      this.miguel.setEulerAngles(0,Math.atan2(-dx,-dz)*pc.math.RAD_TO_DEG,0);
    }
    this.cinemaMiguelGround=miguel[1];this.cinemaDogPose='idle';
    this.mode='cinematic';this.cinema.play(meetMiguel(player,miguel));this.emit();
  }
  private resetMeetPerformance(){
    this.cinemaArm.setLocalPosition(this.armRest);this.cinemaArm.setLocalEulerAngles(0,0,.12*70);
    this.cinemaHand.setLocalPosition(this.handRest);
    for(const foot of this.cinemaFeet){foot.entity.setLocalPosition(foot.position);foot.entity.setLocalScale(foot.scale)}
    const p=this.miguel.getPosition();this.miguel.setPosition(p.x,this.cinemaMiguelGround,p.z);
    this.cinemaSnack.enabled=false;this.cinemaDogPose='idle';this.dog.setScarf(this.scarf);
  }
  private updateMeetPerformance(){
    if(!this.cinema.active)return;
    const stage=meetPerformance(this.cinema.elapsed),p=this.miguel.getPosition();
    const crouch=stage.kneel*.06,local=crouch/this.miguel.getLocalScale().y;
    this.miguel.setPosition(p.x,this.cinemaMiguelGround-crouch,p.z);
    for(const foot of this.cinemaFeet){
      const isLeg=foot.entity.name==='leg';
      foot.entity.setLocalPosition(foot.position.x,foot.position.y+local*(isLeg?.5:1),foot.position.z);
      foot.entity.setLocalScale(foot.scale.x,foot.scale.y-(isLeg?local:0),foot.scale.z);
    }
    this.cinemaArm.setLocalPosition(this.armRest.x,this.armRest.y+.025*stage.offer,this.armRest.z+.11*stage.offer);
    this.cinemaArm.setLocalEulerAngles(-stage.offer*58,0,(1-stage.offer)*.12*70);
    this.cinemaHand.setLocalPosition(this.handRest.x-.035*stage.offer,this.handRest.y+.11*stage.offer,this.handRest.z+.23*stage.offer);
    this.cinemaSnack.enabled=stage.snackVisible;this.cinemaDogPose=stage.dogPose;
    this.dog.setScarf(this.scarf||stage.scarfVisible);
  }
  private syncNpcs(){
    for(const [id,entity] of [['trovao',this.rival.entity],['lourdes',this.lourdes],['miguel',this.miguel]] as const){
      const npc=this.npcs.get(id);if(!npc)continue;
      entity.setPosition(...npc.position);entity.setEulerAngles(0,npc.yaw,0);
      if(id!=='trovao'){
        let leg=0;
        for(const child of entity.children){if(child.name==='leg'){child.setLocalEulerAngles(npc.speed>.05?Math.sin(this.t*7+leg++*Math.PI)*21:0,0,0)}}
      }
    }
  }
  fixedUpdate(dt:number){
    if(this.disposed)return;
    this.t+=dt;this.toastTime=Math.max(0,this.toastTime-dt);this.actionTime=Math.max(0,this.actionTime-dt);this.barkTime=Math.max(0,this.barkTime-dt);
    if(this.mode!=='playing')return;
    const m=this.missions.current,p=this.player.position();
    this.npcs.update(dt,p);this.syncNpcs();this.scent.update(dt);
    if(this.breadCarryTime>0){this.breadCarryTime=Math.max(0,this.breadCarryTime-dt);if(this.breadCarryTime===0&&this.inventory.heldId==='bread'){this.items.consume();this.syncItems();this.feedback('Nhac!',1.2)}}
    if(m?.id==='ch01.wake'&&d(p,this.starting)>1.65)this.advance('zone.entered','spawn');
    if(m?.id==='ch01.chase'){
      this.bikeTime+=dt;const z=4-8*Math.sin(this.bikeTime*.20);this.bike.setPosition(.15,0,z);this.bike.setEulerAngles(0,Math.cos(this.bikeTime*.20)>0?180:0,0);
      if(d(p,pos(this.bike))<2.65&&this.player.speed>1){this.chaseHold+=dt;if(this.chaseHold>.35){this.advance('chase.finished','moto');this.feedback('Júnior: Ô Caramelo! De novo, rapaz?',3)}}else this.chaseHold=0;
    }
    if(m?.id==='ch01.scent'&&this.scent.active)this.findBall()
  }
  renderUpdate(dt:number){
    if(this.disposed)return;
    this.cinema.update(dt);if(this.mode==='cinematic')this.updateMeetPerformance();
    const p=this.player.position(),target=this.currentTarget();
    this.dog.update(dt,this.player.speed,this.mode==='complete'?'happy':this.mode==='cinematic'?this.cinemaDogPose:!this.player.isGrounded()?'jump':this.actionTime>0?this.pose:this.inventory.heldId?'carry':this.scent.active?'sniff':'idle');
    this.placeCarried();
    const rivalState=this.npcs.get('trovao');this.rival.update(dt,rivalState?.speed??0,rivalState?.state==='react'?'bark':'idle');
    this.marker.enabled=this.mode==='playing'&&!this.missions.isFinished;
    this.marker.setPosition(target[0],.045+Math.sin(this.t*3)*.05,target[2]);this.marker.rotate(0,dt*32,0);
    this.ring.enabled=this.barkTime>0;this.ring.setPosition(p[0],.05,p[2]);const expand=1+4*(1-this.barkTime/.66);this.ring.setLocalScale(expand,.09,expand);
    const scentId=this.missions.current?.markerId==='scent'?'scent':this.scent.visible(p)[0]?.id;
    const trailPoints=this.mode==='playing'&&scentId?this.scent.trail(p,scentId,this.trails.length):[];
    this.trails.forEach((trail,i)=>{const dot=trailPoints[i];trail.enabled=!!dot;if(dot){trail.setPosition(dot.position[0],.10+Math.sin(this.t*4+i)*.03,dot.position[2]);const scale=.08+dot.intensity*.075;trail.setLocalScale(scale,scale,scale)}});
    this.uiTime+=dt;if(this.uiTime>.12){this.uiTime=0;this.emit()}
  }
  private emit(){
    if(!this.player)return;
    const m=this.missions.current,p=this.player.position(),target=this.currentTarget(),distance=d(p,target),angle=Math.atan2(target[0]-p[0],-(target[2]-p[2]))+this.player.followCamera.yaw;
    const marker=m?.markerId;let hint='Siga o marcador dourado';
    if(marker==='spawn')hint='W A S D · Comece a explorar';
    if(marker==='moto')hint='SHIFT · Corra atrás da moto';
    if(marker==='bread')hint=distance<2.25?'E · Pegar o pão':'Aproxime-se da padaria';
    if(marker==='territory')hint=distance<3.4?'F · Latir duas vezes':'Encontre o Trovão';
    if(marker==='scent')hint=this.scent.active?'Siga o rastro de cheiro':'Q · Ativar faro';
    if(marker==='miguel')hint=this.inventory.heldId==='ball'?(distance<2.75?'E · Falar com Miguel':'Leve a bolinha a Miguel'):'E · Recupere a bolinha';
    if(this.inventory.heldId==='bread')hint='E · Comer o pão';
    else if(this.inventory.heldId&&this.inventory.heldId!=='ball')hint='E · Soltar objeto';
    const itemName:Record<string,string>={bread:'Pão',ball:'Bolinha',stick:'Graveto',trash:'Embalagem'};
    this.publish({mode:this.mode,carrying:itemName[this.inventory.heldId??'']??'',title:m?.title??'Você encontrou Miguel!',chapter:m?.chapterId==='ch02'?'Capítulo 2 · Uma amizade improvável':'Capítulo 1 · O dono da rua',description:m?.description??'',step:this.missions.completed.length,total:verticalSliceMissions.length,distance,direction:angle,hint,toast:this.toastTime>0?this.toast:'',caption:this.caption,sniff:this.scent.active,hasSave:!!this.checkpoint,backend:this.runtime.backend,position:p,target,quality:this.quality});
  }
  dispose(){
    if(this.disposed)return;this.disposed=true;this.cinema.stop();window.removeEventListener('keydown',this.onKeydown);document.removeEventListener('visibilitychange',this.onVisibility);
    this.unsubs.forEach(u=>u());this.effects.dispose();this.dog.dispose();this.rival.dispose();this.world.dispose();this.props.dispose();
  }
}
