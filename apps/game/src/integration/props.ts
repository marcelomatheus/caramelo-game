import * as pc from 'playcanvas';
type Shape='box'|'sphere'|'cylinder'|'cone'|'torus';
export class PropFactory{
  private materials=new Map<string,pc.StandardMaterial>();
  constructor(private app:pc.Application){}
  material(hex:string,emissive=false){const key=hex+emissive;const old=this.materials.get(key);if(old)return old;
    const m=new pc.StandardMaterial();m.diffuse.fromString(hex);m.gloss=.28;
    if(emissive){m.emissive.fromString(hex);m.emissiveIntensity=.6}
    m.update();this.materials.set(key,m);return m}
  group(name:string,parent=this.app.root){const e=new pc.Entity(name);parent.addChild(e);return e}
  mesh(parent:pc.Entity,name:string,shape:Shape,hex:string,p:number[],s:number[],r:number[]=[0,0,0],emissive=false,shadow=true){
    const e=this.group(name,parent);e.addComponent('render',{type:shape,castShadows:shadow,receiveShadows:true});
    e.render!.meshInstances[0].material=this.material(hex,emissive);e.setLocalPosition(p[0],p[1],p[2]);e.setLocalScale(s[0],s[1],s[2]);e.setLocalEulerAngles(r[0],r[1],r[2]);return e;
  }
  human(name:string,shirt:string,skin:string,child=false){
    const e=this.group(name),m=(n:string,type:Shape,c:string,p:number[],s:number[],r?:number[])=>this.mesh(e,n,type,c,p,s,r);
    const blue='#35536A',hair='#372921',shoe='#363B3B';
    const height=child?.83:1.12;
    for(const x of [-.12,.12]){
      m('leg','cylinder',blue,[x,.27,0],[.17,.44,.18]);
      m('shoe','sphere',shoe,[x,.065,.05],[.22,.13,.32]);
      m('arm','cylinder',skin,[x*2.12,height-.18,0],[.13,.36,.13],[0,0,x*70]);
      m('hand','sphere',skin,[x*2.55,height-.36,.01],[.15,.16,.15]);
    }
    m('torso','sphere',shirt,[0,.69,0],[.48,.62,.34]);m('neck','cylinder',skin,[0,1.02,0],[.16,.16,.16]);
    m('head','sphere',skin,[0,1.24,0],[.45,.48,.43]);m('hair','sphere',hair,[0,1.40,-.035],[.48,.29,.42]);
    for(const x of [-.105,.105]){m('ear','sphere',skin,[x*2.13,1.24,0],[.105,.16,.12]);m('eye','sphere','#FFF2D8',[x,1.28,.188],[.09,.105,.035]);m('iris','sphere','#302820',[x,1.28,.211],[.05,.066,.028])}
    m('smile','sphere','#854C37',[0,1.155,.204],[.15,.03,.025]);
    if(child)e.setLocalScale(.83,.83,.83);
    return e;
  }
  motorcycle(){
    const e=this.group('Moto do Júnior');const m=(n:string,type:Shape,c:string,p:number[],s:number[],r?:number[])=>this.mesh(e,n,type,c,p,s,r);
    for(const z of [-.57,.58]){m('pneu','cylinder','#282D2D',[0,.34,z],[.66,.17,.66],[0,0,90]);m('roda','cylinder','#A7AFB1',[0,.34,z],[.42,.18,.42],[0,0,90]);m('cubo','cylinder','#515C63',[0,.34,z],[.17,.2,.17],[0,0,90]);}
    m('chassi','box','#323C3D',[0,.57,0],[.17,.15,.92]);m('tanque','sphere','#C74432',[0,.82,.17],[.42,.40,.55]);m('banco','box','#36312D',[0,.82,-.26],[.34,.12,.49]);
    m('motor','box','#656F70',[0,.53,-.02],[.42,.29,.34]);m('garfo','cylinder','#ACB3AF',[0,.62,.43],[.095,.79,.095],[24,0,0]);
    m('guidão','cylinder','#414843',[0,.99,.48],[.075,.50,.075],[0,0,90]);m('farol','sphere','#F4E5B7',[0,.92,.66],[.22,.19,.18],undefined);
    m('bau','box','#E4AB4C',[0,1.08,-.57],[.49,.45,.48]);m('torso','sphere','#3E7695',[0,1.16,-.09],[.47,.64,.35],[14,0,0]);
    for(const x of [-.19,.19]){m('perna piloto','cylinder','#324450',[x,.75,-.13],[.15,.52,.16],[23,0,0]);m('braço piloto','cylinder','#B87C4E',[x,1.1,.21],[.115,.48,.12],[64,0,0]);}
    m('capacete','sphere','#EADBCE',[0,1.58,.03],[.43,.46,.44]);m('viseira','sphere','#344B58',[0,1.60,.20],[.33,.19,.12]);
    return e;
  }
  bread(){const e=this.group('Pão da padaria');this.mesh(e,'pão','sphere','#D8933C',[0,.17,0],[.48,.30,.25]);for(const x of [-.13,0,.13])this.mesh(e,'corte','box','#F4D9A3',[x,.30,0],[.045,.024,.13],[0,35,0]);return e}
  ball(){const e=this.group('Bolinha vermelha');this.mesh(e,'bola','sphere','#C84942',[0,.13,0],[.27,.27,.27]);this.mesh(e,'stripe','torus','#F4C995',[0,.13,0],[.26,.26,.26],[90,0,0],false,false);return e}
  stick(){const e=this.group('Graveto');this.mesh(e,'madeira','cylinder','#94623F',[0,.07,0],[.09,.52,.09],[0,0,90]);this.mesh(e,'ramo','cylinder','#94623F',[.12,.075,.06],[.055,.18,.055],[55,0,25]);return e}
  trash(){const e=this.group('Embalagem amassada');this.mesh(e,'papel','box','#D9CDB4',[0,.09,0],[.22,.17,.18],[8,28,14]);this.mesh(e,'rótulo','box','#4B7899',[0,.105,.095],[.15,.09,.015],[8,28,14]);return e}
  dispose(){this.materials.forEach(m=>m.destroy());this.materials.clear()}
}
