import * as pc from 'playcanvas';
import rigUrl from '../../../../assets/characters/caramelo/caramelo-rig.glb?url';
import {DogAnimationIntent,GAIT_POINTS,type DogPose} from './rig-state';

const CLIPS=['idle','walk','trot','run','jump','land','bark','sniff','carry','react'] as const;
type Clip=typeof CLIPS[number];
export interface SkinnedDog {
  entity:pc.Entity;
  neck:pc.Entity;
  update(dt:number,speed:number,pose:DogPose):void;
  dispose():void;
}
type ContainerAsset=pc.Asset<'container'>;
function release(app:pc.Application,asset:ContainerAsset){
  asset.unload();
  app.assets?.remove(asset);
}
function tracksFrom(asset:ContainerAsset):Record<Clip,pc.AnimTrack> {
  const tracks=new Map<string,pc.AnimTrack>();
  for(const animation of asset.resource?.animations??[]){if(animation.resource)tracks.set(animation.resource.name,animation.resource);}
  for(const clip of CLIPS)if(!tracks.has(clip))throw Error('Missing Caramelo animation: '+clip);
  return Object.fromEntries(CLIPS.map(clip=>[clip,tracks.get(clip)!])) as Record<Clip,pc.AnimTrack>;
}
const expressionBone=(name:string)=>name==='neck'||name==='head'||name==='jaw'||name.startsWith('ear.')||name.startsWith('tail.');
/** Keep only the head/neck/jaw/ears/tail channels. The action layer does not
 * overwrite leg locomotion or the physics-controlled actor root. */
function expressionTrack(track:pc.AnimTrack){
  const curves=track.curves.flatMap(curve=>{
    const paths=curve.paths.filter(path=>expressionBone(path.entityPath.at(-1)??''));
    return paths.length?[new pc.AnimCurve(paths,curve.input,curve.output,curve.interpolation)]:[];
  });
  return new pc.AnimTrack('expression-'+track.name,track.duration,track.inputs,track.outputs,curves);
}
function buildAnimator(entity:pc.Entity,tracks:Record<Clip,pc.AnimTrack>){
  entity.addComponent('anim',{activate:false});
  const anim=entity.anim!;
  anim.loadStateGraph({
    layers:[{
      name:'Base',
      states:[
        {name:'START',speed:1},
        {name:'locomotion',speed:1,loop:true,blendTree:{
          type:pc.ANIM_BLEND_1D,parameter:'speed',children:GAIT_POINTS,syncAnimations:true,
        }},
        {name:'jump',speed:1.4,loop:false},
        {name:'land',speed:1.8,loop:false},
      ],
      transitions:[{from:'START',to:'locomotion'}],
    },{
      name:'Expression',weight:0,
      states:[
        {name:'START',speed:1},
        {name:'idle',speed:1,loop:true},
        {name:'sniff',speed:1,loop:true},
        {name:'carry',speed:1,loop:true},
        {name:'bark',speed:1,loop:false},
        {name:'react',speed:1,loop:false},
      ],
      transitions:[{from:'START',to:'idle'}],
    }],
    parameters:{speed:{type:pc.ANIM_PARAMETER_FLOAT,value:0}},
  });
  const base=anim.baseLayer!,expression=anim.findLayer('Expression')!;
  for(const point of GAIT_POINTS)base.assignAnimation('locomotion.'+point.name,tracks[point.name]);
  base.assignAnimation('jump',tracks.jump,1.4,false);
  base.assignAnimation('land',tracks.land,1.8,false);
  for(const state of ['idle','sniff','carry','bark','react'] as const)
    expression.assignAnimation(state,expressionTrack(tracks[state]),1,state!=='bark'&&state!=='react');
  if(!anim.playable)throw Error('Incomplete Caramelo animation graph');
  base.play('locomotion');expression.play('idle');
  expression.weight=0;
  // Only advance when DogVisual.update is called by the game's render clock.
  // This freezes the skin and action timers on pause, without a second engine tick.
  anim.playing=false;
  anim.update(0);
  const planner=new DogAnimationIntent();
  let lastWeight=0;
  return (dt:number,speed:number,pose:DogPose)=>{
    const intent=planner.step(dt,speed,pose);
    anim.setFloat('speed',intent.speed);
    if(base.activeState!==intent.body)base.transition(intent.body,intent.body==='land'?.07:.13);
    if(expression.activeState!==intent.expression){
      expression.transition(intent.expression,.12);
    }else if(intent.restartExpression&&intent.expression!=='idle'){
      expression.play(intent.expression);
    }
    if(intent.expressionWeight!==lastWeight){expression.blendToWeight(intent.expressionWeight,.12);lastWeight=intent.expressionWeight;}
    anim.update(Number.isFinite(dt)?Math.min(.25,Math.max(0,dt)):0);
  };
}

/** Fetch is abortable. Parsing is owned by PlayCanvas and may finish after the
 * owner is disposed; the late-result guard destroys the parsed asset in that case.
 * Caller keeps its existing procedural actor until a complete rig is returned. */
export async function loadSkinnedDog(app:pc.Application,signal:AbortSignal):Promise<SkinnedDog>{
  const response=await fetch(rigUrl,{signal});
  if(!response.ok)throw Error('Caramelo GLB HTTP '+response.status);
  const contents=await response.arrayBuffer();
  if(signal.aborted)throw new DOMException('Rig load aborted','AbortError');
  if(contents.byteLength<12||new DataView(contents).getUint32(0,true)!==0x46546c67)throw Error('Invalid Caramelo GLB header');
  const asset:ContainerAsset=new pc.Asset('Caramelo skinned rig','container',{url:rigUrl,filename:'caramelo-rig.glb',contents});
  app.assets.add(asset);
  let entity:pc.Entity|undefined;
  try{
    await new Promise<void>((resolve,reject)=>{
      const loaded=()=>{asset.off('error',failed);resolve()};
      const failed=(error:unknown)=>{asset.off('load',loaded);reject(error)};
      asset.once('load',loaded);asset.once('error',failed);app.assets.load(asset);
    });
    if(signal.aborted)throw new DOMException('Rig load aborted','AbortError');
    if(!asset.resource)throw Error('Caramelo GLB unavailable');
    entity=asset.resource.instantiateRenderEntity({castShadows:true,receiveShadows:true});
    const neck=entity.findByName('neck');
    if(!(neck instanceof pc.Entity)||!entity.findByName('front.L.upper'))throw Error('Caramelo rig missing required joints');
    const update=buildAnimator(entity,tracksFrom(asset));
    let disposed=false;
    return {entity,neck,update,dispose(){
      if(disposed)return;disposed=true;
      entity!.destroy();
      release(app,asset);
    }};
  }catch(error){
    entity?.destroy();
    release(app,asset);
    throw error;
  }
}
