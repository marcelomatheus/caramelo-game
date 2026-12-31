import * as pc from 'playcanvas';
import type { Bounds2, Vec3 } from '@caramelo/shared';
import { StaticKit } from './geometry';
import { BUILDINGS, buildingBounds, VILLAGE_BOUNDS, VILLAGE_MARKERS } from './layout';

export interface Village {
  root:pc.Entity; bounds:Bounds2; colliders:Bounds2[]; spawn:Vec3;
  markers:Record<string,Vec3>; dispose():void;
}
export function createVillage(app:pc.Application):Village {
  const root=new pc.Entity('Santa Aurora · Vila da Praça');app.root.addChild(root);
  const kit=new StaticKit(app,root), colliders:Bounds2[]=[];
  const block=(x:number,z:number,w:number,d:number)=>colliders.push({minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2});
  const solid=(material:string,x:number,y:number,z:number,w:number,h:number,d:number,shadow=false)=>{kit.box(material,x,y,z,w,h,d,0,0,shadow);block(x,z,w,d);};
  // Asphalt and sidewalks built as flat plates, ground/camera physics remain y=0.
  kit.box('ground',0,-.22,0,66,.40,56);
  kit.box('grass',0,-.065,0,62,.10,52);
  kit.box('asphalt',0,-.017,0,6.4,.035,52);
  kit.box('asphalt',0,-.013,0,62,.03,6.2);
  for(const x of [-3.95,3.95]){
    kit.box('sidewalk',x,-.002,-14.6,1.5,.08,22.8);
    kit.box('sidewalk',x,-.002,14.6,1.5,.08,22.8);
    kit.box('curb',x+(x>0?-.72:.72),.04,-14.6,.14,.12,22.8);
    kit.box('curb',x+(x>0?-.72:.72),.04,14.6,.14,.12,22.8);
    for(let z=-25;z<=25;z+=1.35)if(Math.abs(z)>3.6)kit.box('joint',x,.041,z,1.36,.007,.023);
  }
  for(const z of [-3.85,3.85]){
    for(const x of [-17.8,17.8]){
      kit.box('sidewalk',x,0,z,26,.075,1.5);
      kit.box('curb',x,.038,z+(z>0?-.72:.72),26,.11,.12);
    }
    for(let x=-30;x<=30;x+=1.3)if(Math.abs(x)>5)kit.box('joint',x,.042,z,.017,.007,1.4);
  }
  // Broken lane paint and pedestrian crossings readable from a dog-height camera.
  for(let z=-24;z<25;z+=3.4)if(Math.abs(z)>7)kit.box('paint',0,.009,z,.09,.01,1.05);
  for(let x=-23;x<31;x+=3.5)if(Math.abs(x)>7)kit.box('paint',x,.008,0,1.1,.009,.09);
  for(let i=0;i<7;i++){
    kit.box('paint',-2.65+i*.87,.012,4.3,.46,.01,.86);
    kit.box('paint',-2.65+i*.87,.012,-4.3,.46,.01,.86);
    kit.box('paint',4.35,.012,-2.6+i*.86,.85,.01,.43);
  }
  // Shallow canal & bridge at west: water is decorative, inaccessible outside deck.
  for(const z of [-15,15]){
    kit.box('water',-26.8,.004,z,2.6,.025,22);
    kit.box('stone',-28.15,.09,z,.23,.19,22);
    kit.box('stone',-25.45,.09,z,.23,.19,22);
    block(-26.8,z,3,22);
    for(let t=-9;t<10;t+=3.2)kit.box('waterlight',-26.8,.02,z+t,1.05,.012,.07);
  }
  kit.box('curb',-26.8,.03,0,3.2,.11,6.4);
  for(const z of [-3,3]){
    solid('stone',-26.8,.37,z,3,.74,.2,true);
    kit.box('trim',-26.8,.77,z,3.1,.12,.28);
  }
  // Houses are reusable parametrized modular kit. Front local +Z; roof gable, eaves,
  // fascia and color variants follow original art bible.
  for(const b of BUILDINGS){
    const {id,x,z,yaw,w,d,h,tone}=b;
    const project=(lx:number,lz:number)=>[x+lx*Math.cos(yaw)+lz*Math.sin(yaw),z-lx*Math.sin(yaw)+lz*Math.cos(yaw)] as const;
    const part=(m:string,lx:number,y:number,lz:number,pw:number,ph:number,pd:number,roll=0,shadow=false)=>{
      const [px,pz]=project(lx,lz);kit.box(m,px,y,pz,pw,ph,pd,yaw,roll,shadow);
    };
    part(tone,0,h/2,0,w,h,d,0,true);colliders.push(buildingBounds(b));
    part('trim',0,.17,d/2+.02,w+.05,.32,.10);part('trim',0,h-.10,d/2+.05,w+.08,.20,.18);
    const ridge=.95,angle=Math.atan(ridge/(w/2+.25)),panel=Math.hypot(ridge,w/2+.30);
    part('roof',-(w/2+.30)/2,h+ridge/2,0,panel,.15,d+.55,angle,true);
    part('roof',(w/2+.30)/2,h+ridge/2,0,panel,.15,d+.55,-angle,true);
    // gables and roof ridges
    const [fx,fz]=project(-w/2,d/2),[cx,cz]=project(0,d/2),[rx,rz]=project(w/2,d/2);
    kit.triangle(tone,[fx,h,fz],[rx,h,rz],[cx,h+ridge,cz],true);
    const [bx,bz]=project(-w/2,-d/2),[mx,mz]=project(0,-d/2),[ex,ez]=project(w/2,-d/2);
    kit.triangle(tone,[bx,h,bz],[mx,h+ridge,mz],[ex,h,ez],true);
    part('ridge',0,h+ridge+.06,0,.18,.13,d+.65,0,true);
    for(let zz=-d/2;zz<d/2+.2;zz+=.57){
      part('ridge',-(w/2+.30)/2,h+ridge/2+.10,zz,panel,.045,.044,angle);
      part('ridge',(w/2+.30)/2,h+ridge/2+.10,zz,panel,.045,.044,-angle);
    }
    const f=d/2+.06;
    // Door / metal framed windows; muntins/shutters add depth without models.
    part('wood',0,1.06,f,1.0,2.12,.16);
    part('woodlight',0,1.06,f+.09,.79,1.88,.04);
    part('iron',.30,1.02,f+.13,.095,.095,.07);
    for(const lx of [-w*.28,w*.28]){
      part('trim',lx,1.6,f,1.42,1.11,.17);
      part('glass',lx,1.6,f+.10,1.22,.88,.08);
      part('iron',lx,1.6,f+.15,.055,.90,.035);part('iron',lx,1.6,f+.15,1.23,.05,.035);
      part('wood',lx,1.03,f+.11,1.53,.10,.35);
    }
    // Decorative front stoop, low porch paving is visual only (simulation plane remains y=0).
    part('curb',0,.014,d/2+.62,w+.30,.06,1.15);
    if(id==='padaria'){
      part('wood',0,2.61,d/2+.69,w-.35,.16,1.27,0,true);
      for(let i=0;i<9;i++) part(i%2?'cloth':'clothred',-w/2+.52+i*(w-1.04)/8,2.74,d/2+.63,.55,.13,1.38,0,true);
      const [sx,sz]=project(0,d/2+.13);kit.sign('PÃO DA AURORA','PADARIA · CAFÉ',sx,h-.20,sz,w*.83,.62,yaw);
    } else if(id==='abrigo') {
      const [sx,sz]=project(0,d/2+.16);kit.sign('CENTRO DA VILA','ABRIGO SANTA AURORA',sx,2.95,sz,w*.75,.66,yaw,'#E1E4DA','#485E66');
    } else {
      const [sx,sz]=project(w*.38,d/2+.14);kit.sign(String(20+BUILDINGS.indexOf(b)*3),'SANTA AURORA',sx,2.14,sz,.38,.27,yaw,'#E9DFCC','#564A40');
    }
  }
  function tree(x:number,z:number,size=1){kit.cylinder('trunk',x,.93*size,z,.17*size,1.9*size,9,true,.11*size);block(x,z,.36*size,.36*size);
    kit.ellipsoid('leafdark',x,2.75*size,z,.96*size,1.27*size,.88*size,10,7,true);
    kit.ellipsoid('leaf',x-.52*size,3.14*size,z+.18*size,.87*size,.96*size,.83*size,10,6,true);
    kit.ellipsoid('leaflight',x+.53*size,3.34*size,z-.10*size,.78*size,.87*size,.76*size,10,6,true);}
  function shrub(x:number,z:number,s=.5){kit.ellipsoid('leafdark',x,s*.55,z,s,.58*s,s*.78,8,4);kit.ellipsoid('leaf',x+s*.35,s*.8,z-s*.26,s*.7,s*.57,s*.65,8,4);}
  function flowers(x:number,z:number){kit.cylinder('roof',x,.16,z,.25,.32,10,false,.31);block(x,z,.6,.6);
    kit.ellipsoid('leaf',x,.38,z,.29,.17,.29,8,5);
    for(let j=0;j<5;j++){const a=j*Math.PI*2/5;kit.ellipsoid(j%2?'petal':'flower',x+.18*Math.cos(a),.53,z+.16*Math.sin(a),.075,.065,.075,7,4);}
  }
  function bench(x:number,z:number,yaw=0){
    const p=(lx:number,lz:number)=>[x+lx*Math.cos(yaw)+lz*Math.sin(yaw),z-lx*Math.sin(yaw)+lz*Math.cos(yaw)] as const;
    const benchPart=(m:string,lx:number,y:number,lz:number,w:number,h:number,d:number)=>{const [px,pz]=p(lx,lz);kit.box(m,px,y,pz,w,h,d,yaw,0,false)};
    benchPart('woodlight',0,.45,0,1.7,.11,.58);benchPart('wood',0,.86,-.27,1.7,.35,.12);
    for(const lx of [-.65,.65]){benchPart('iron',lx,.22,0,.13,.45,.42);benchPart('iron',lx,.67,-.27,.08,.64,.08);}
    const w=1.7*Math.abs(Math.cos(yaw))+.65*Math.abs(Math.sin(yaw)),d=1.7*Math.abs(Math.sin(yaw))+.65*Math.abs(Math.cos(yaw));block(x,z,w,d);
  }
  // Praça: paved court with a circular centerpiece, shaded benches and raised borders.
  kit.box('sidewalk',16.8,.001,-15.4,15.2,.055,15.0);
  kit.box('curb',16.8,.032,-15.4,14.95,.06,1.85);kit.box('curb',16.8,.035,-15.4,1.85,.06,14.95);
  for(let i=0;i<9;i++)for(let j=0;j<9;j++)if(i%2===0&&j%2===0)kit.box('joint',10.3+i*1.6,.032,-22.0+j*1.6,.035,.004,1.57);
  kit.cylinder('stone',17.6,.16,-16.9,1.85,.32,24,false);block(17.6,-16.9,3.7,3.7);
  kit.cylinder('water',17.6,.34,-16.9,1.57,.055,24);
  kit.cylinder('trim',17.6,.56,-16.9,.24,.45,12,false,.17);kit.ellipsoid('waterlight',17.6,.88,-16.9,.21,.22,.21,10,6);
  const plazaTrees=[[10.6,-21],[23,-22],[11,-9],[23,-19]]; for(const [x,z] of plazaTrees)tree(x,z,1.2);
  bench(12.2,-20,.25);bench(21.7,-22,.2);bench(11.2,-16,Math.PI/2);bench(21.6,-16,Math.PI/2);
  for(const [x,z] of [[9,-19],[10,-14],[22,-7.4],[13,-7.1],[23,-24]])flowers(x,z);
  kit.sign('PRAÇA DAS MANGUEIRAS','SANTA AURORA • MG',14.4,1.44,-7.9,3.2,.7,0,'#DBE1CD','#4F6852');solid('wood',12.95,.6,-7.92,.12,1.2,.13);solid('wood',15.85,.6,-7.92,.12,1.2,.13);
  // Feira extension, original unbranded market stalls. Access marker is at z=4.8.
  for(let i=0;i<3;i++){
    const x=19.1+i*3.0,z=7.6;solid('wood',x,.62,z,2.25,1.24,1.25,false);
    for(const dx of [-1.12,1.12])kit.box('wood',x+dx,1.32,z,.075,2.64,.075,0,0,true);
    for(let k=0;k<6;k++)kit.box((i+k)%2?'cloth':'clothblue',x-1.05+k*.42,2.51,z,.42,.13,1.95,0,0,true);
    for(let k=0;k<5;k++)kit.ellipsoid(k%2?'petal':'flower',x-.76+k*.37,1.37,z+.09,.13,.12,.13,8,4);
  }
  // Fenced side trail, open at road and territory marker. Poles, yard trees.
  const fence=(x:number,z:number,length:number,axis:'x'|'z')=>{
    const w=axis==='x'?length:.12,d=axis==='x'?.12:length;block(x,z,w,d);
    kit.box('wood',x,.47,z,w,.09,d);kit.box('wood',x,.84,z,w,.10,d);
    const n=Math.floor(length/1.1)+1;for(let i=0;i<=n;i++){const off=-length/2+length*i/n;
      kit.box('woodlight',x+(axis==='x'?off:0),.55,z+(axis==='z'?off:0),.13,1.1,.13,0,0,true);}
  };
  kit.box('ground',-21,.007,11.9,6,.025,13);
  fence(-24.3,12.3,10,'z');fence(-19.7,16.8,9.2,'x');fence(-17.5,13.9,5.8,'z');
  for(const [x,z,s] of [[-19.8,15,1],[-21.8,21.4,1.05],[-21.5,-13.5,1.15],[-20.2,-22,1],[-7,-23,.9],[7.5,23,1],[7.2,15,.8],[25,23.2,1]])tree(x,z,s);
  for(const [x,z] of [[-20.5,16],[-23,-21],[-16,-23],[9,23],[7,19],[26,24],[28,14],[10.5,-23]])shrub(x,z,.68);
  for(const [x,z] of [[-8,-12],[-8,-7],[-8,19],[9,18],[8,21]])flowers(x,z);
  // Power poles with crossarms and street lamps; simplified overhead cables
  for(const x of [-4.95,4.95])for(const z of [-23,-12,12,23]){
    solid('wood',x,1.95,z,.17,3.9,.17,true);
    kit.box('iron',x,3.79,z,1.03,.12,.14);kit.box('iron',x+(x>0?-.5:.5),3.22,z,1,.09,.1);
    kit.box('trim',x+(x>0?-.92:.92),3.18,z,.25,.18,.3);
  }
  for(const x of [-4.95,4.95])for(const z of [-17.5,17.5])kit.box('black',x,3.84,z,.025,.025,11);
  // A few tactile curb props with simple AABB: trash bin, low barriers, planters.
  for(const [x,z] of [[-5.5,-6.2],[6.1,-5],[5.6,18],[-5.8,22]]){
    kit.cylinder('iron',x,.43,z,.24,.86,10);kit.cylinder('deep',x,.88,z,.28,.10,10);block(x,z,.56,.56);
  }
  bench(-6.4,12.2,Math.PI/2);bench(6.6,8.4,Math.PI/2);
  // Warm background ridge silhouette to close view without wall clutter.
  for(const [x,z,r,h] of [[-27,-28,8,3.1],[-12,-29,9,4],[2,-30,12,6],[20,-31,10,4],[30,-28,7,3.4]])
    kit.ellipsoid('grass2',x,-.55,z,r,h,r*.59,11,6);
  kit.finish();
  let disposed=false;
  return {root,bounds:{...VILLAGE_BOUNDS},colliders,spawn:VILLAGE_MARKERS.spawn,
    markers:{...VILLAGE_MARKERS},dispose(){if(disposed)return;disposed=true;root.destroy();kit.destroy();}};
}
