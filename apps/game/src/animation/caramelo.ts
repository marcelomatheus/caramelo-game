import * as pc from 'playcanvas';
import {loadSkinnedDog,type SkinnedDog} from './skinned-rig';
import type {DogPose} from './rig-state';

const palette={coat:'#B96C35',face:'#D89449',cream:'#F2D8A9',ear:'#68402E',nose:'#352B28',iris:'#402C23',white:'#FFF6E1',scarf:'#467C9E',mouth:'#512E24',tongue:'#D87979'};
function material(hex:string){
  const m=new pc.StandardMaterial();m.diffuse.fromString(hex);m.gloss=.23;m.metalness=0;m.update();return m;
}
export interface DogVisual {
  entity:pc.Entity;
  update(dt:number,speed:number,pose?:DogPose):void;
  setScarf(value:boolean):void;
  mouthPosition():pc.Vec3;
  dispose():void;
}
export function createCaramelo(app:pc.Application,name='Caramelo',variant:'hero'|'rival'='hero'):DogVisual {
  const colors={...palette,...(variant==='rival'?{coat:'#343A42',face:'#50545C',cream:'#D4CCB7',ear:'#232831'}:{})};
  const mats=Object.fromEntries(Object.entries(colors).map(([key,color])=>[key,material(color)])) as Record<keyof typeof palette,pc.StandardMaterial>;
  const root=new pc.Entity(name), body=new pc.Entity('movable body');
  root.addChild(body);
  function part(parent:pc.Entity,name:string,pos:number[],scale:number[],color:keyof typeof palette,angles:number[]=[0,0,0],type='sphere'){
    const e=new pc.Entity(name);parent.addChild(e);
    e.addComponent('render',{type: type as 'sphere',castShadows:true,receiveShadows:true});
    e.render!.meshInstances[0].material=mats[color];
    e.setLocalPosition(pos[0],pos[1],pos[2]);e.setLocalScale(scale[0],scale[1],scale[2]);e.setLocalEulerAngles(angles[0],angles[1],angles[2]);return e;
  }
  part(body,'torso',[0,.46,-.03],[.39,.41,.85],'coat');
  part(body,'chest',[0,.47,.24],[.40,.46,.38],'coat');
  part(body,'chest patch',[0,.43,.40],[.265,.315,.10],'cream',[-8,0,0]);
  part(body,'rump',[0,.46,-.32],[.37,.4,.36],'coat');
  part(body,'neck',[0,.62,.33],[.275,.38,.28],'coat',[25,0,0]);
  const head=new pc.Entity('head');body.addChild(head);head.setLocalPosition(0,.69,.42);
  part(head,'skull',[0,.12,.04],[.42,.42,.42],'coat');
  part(head,'muzzle',[0,.025,.244],[.265,.20,.30],'face');
  part(head,'nose',[0,.076,.373],[.145,.095,.065],'nose');
  part(head,'nose shine',[.022,.111,.392],[.05,.018,.015],'white');
  const mouthAnchor=new pc.Entity('carry anchor');head.addChild(mouthAnchor);mouthAnchor.setLocalPosition(0,-.045,.39);
  const mouth=part(head,'mouth',[0,-.044,.264],[.185,.045,.13],'mouth');
  const tongue=part(head,'tongue',[0,-.079,.294],[.09,.055,.12],'tongue');tongue.enabled=false;
  for(const sign of [-1,1]){
    part(head,'eye white',[sign*.147,.16,.197],[.115,.148,.07],'white',[0,sign*23,0]);
    part(head,'iris',[sign*.143,.155,.235],[.077,.102,.036],'iris',[0,sign*23,0]);
    part(head,'glint',[sign*.135,.188,.255],[.026,.035,.018],'white');
    part(head,'brow',[sign*.148,.255,.179],[.13,.033,.037],'ear',[0,sign*18,sign*10]);
  }
  const earL=new pc.Entity('left ear');head.addChild(earL);earL.setLocalPosition(-.16,.235,.01);
  part(earL,'upright ear',[0,.105,-.007],[.125,.28,.15],'ear',[12,0,20]);
  part(earL,'folded tip',[-.035,.227,.027],[.12,.10,.14],'ear',[40,0,42]);
  const earR=new pc.Entity('right ear');head.addChild(earR);earR.setLocalPosition(.183,.205,.015);
  part(earR,'floppy ear',[.042,-.076,.00],[.16,.29,.145],'ear',[8,0,-22]);
  const legs:pc.Entity[]=[];
  for(const front of [true,false])for(const sign of [-1,1]){
    const hip=new pc.Entity(front?'front leg':'hind leg');body.addChild(hip);
    hip.setLocalPosition(sign*.13,.43,front?.235:-.30);legs.push(hip);
    part(hip,'upper',[0,-.108,front?0:.018],[front?.13:.17,.25,.15],'coat',[front?0:-13,0,0]);
    part(hip,'lower',[0,-.268,front?.015:-.035],[.09,.20,.10],'face',[front?0:16,0,0]);
    part(hip,'paw',[0,-.375,front?.045:.012],[.13,.10,.17],'face');
    part(hip,'toe mark',[0,-.39,front?.105:.07],[.10,.025,.026],'cream');
  }
  const tail=new pc.Entity('tail pivot');body.addChild(tail);tail.setLocalPosition(0,.49,-.42);
  part(tail,'tail base',[0,.055,-.12],[.135,.13,.29],'coat',[28,0,0]);
  part(tail,'tail curve',[.016,.17,-.232],[.095,.24,.12],'coat',[-33,0,0]);
  part(tail,'tail tip',[.017,.27,-.225],[.071,.15,.09],'face',[15,0,0]);
  const makeScarf=(parent:pc.Entity)=>{
    const scarf=new pc.Entity('blue scarf');parent.addChild(scarf);
    part(scarf,'band',[0,0,0],[.32,.085,.305],'scarf',[16,0,0]);
    part(scarf,'knot',[.14,-.04,.04],[.10,.095,.10],'scarf');
    part(scarf,'hanging end',[.19,-.113,.036],[.11,.20,.045],'scarf',[6,0,25]);
    scarf.enabled=false;
    return scarf;
  };
  const scarf=makeScarf(body);scarf.setLocalPosition(0,.59,.365);
  app.root.addChild(root);
  let t=0,disposed=false,hasScarf=false;
  let rig:SkinnedDog|undefined,rigScarf:pc.Entity|undefined,rigMouth:pc.Entity|undefined;
  const loading=new AbortController();
  if(variant==='hero'){
    void loadSkinnedDog(app,loading.signal).then(loaded=>{
      if(disposed){loaded.dispose();return}
      // Anchor the scarf to the animated neck in rest pose. Controller root
      // is unchanged: Y-up/+Z-forward, unit scale and ground-contact origin.
      try{
        root.addChild(loaded.entity);
        const attachment=makeScarf(loaded.neck);
        attachment.setLocalScale(.78,.78,.78);
        attachment.setPosition(root.getWorldTransform().transformPoint(new pc.Vec3(0,.51,.25)));
        attachment.setRotation(root.getRotation());
        attachment.enabled=hasScarf;
        const jaw=loaded.entity.findByName('jaw');
        if(jaw instanceof pc.Entity){rigMouth=new pc.Entity('carry anchor');jaw.addChild(rigMouth);rigMouth.setPosition(root.getWorldTransform().transformPoint(new pc.Vec3(0,.53,.58)))}
        rig=loaded;rigScarf=attachment;body.enabled=false;
      }catch(error){loaded.dispose();throw error}
    }).catch(error=>{
      if(!loading.signal.aborted)console.warn('Usando Caramelo procedural: rig indisponível.',error);
    });
  }
  return {entity:root,mouthPosition(){return (rigMouth??mouthAnchor).getPosition().clone()},setScarf(value){hasScarf=value;scarf.enabled=value;if(rigScarf)rigScarf.enabled=value},update(dt,speed,pose='idle'){
    if(disposed)return;
    if(rig){rig.update(dt,speed,pose);return}
    t+=Math.max(0,dt);
    const normalized=Math.min(1,speed/5.2);
    const gait= Math.sin(t*(6+normalized*11));
    const stride=normalized*(18+normalized*27);
    const jumping=pose==='jump',landing=pose==='land',carry=pose==='carry';
    legs.forEach((p,i)=>{const sign=i===0||i===3?1:-1;p.setLocalEulerAngles(jumping?(i<2?-22:18):gait*stride*sign,0,0)});
    body.setLocalPosition(0,normalized*.024*Math.abs(gait)+.008*Math.sin(t*2)-(landing?.025:0),0);
    const sniff=pose==='sniff', bark=pose==='bark', happy=pose==='happy';
    head.setLocalEulerAngles(sniff?31:bark?-13:carry?-5:jumping?-8:Math.sin(t*2)*2,Math.sin(t*1.25)*(sniff?12:2),0);
    earL.setLocalEulerAngles(0,0,Math.sin(t*5)*normalized*9);
    earR.setLocalEulerAngles(0,0,-Math.sin(t*5)*normalized*13);
    tail.setLocalEulerAngles(0,Math.sin(t*(happy?13:6))* (happy?48:21),0);
    tongue.enabled=happy||bark;mouth.setLocalScale(.185,bark?.09:carry?.065:.045,.13);
  },dispose(){
    if(disposed)return;disposed=true;loading.abort();
    rig?.dispose();root.destroy();Object.values(mats).forEach(m=>m.destroy());
  }};
}
