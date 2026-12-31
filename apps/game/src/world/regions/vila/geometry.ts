// Original reusable static geometry. One mesh per material + shadow tier, not per prop.
import * as pc from 'playcanvas';
type V=[number,number,number];
type Buffer={positions:number[];normals:number[];indices:number[];material:string;shadow:boolean};
const palette:Record<string,string>={
 grass:'#9EAE73',grass2:'#B0BD85',ground:'#C8AB7C',asphalt:'#626773',patch:'#6F747B',curb:'#D4CAB5',sidewalk:'#B6ADA0',joint:'#8F8A80',paint:'#EEE7D5',
 sand:'#E8D3AC',mint:'#ABC3A5',rose:'#D9A193',blue:'#99B6C7',ochre:'#DABD79',trim:'#EEE2C9',roof:'#A66242',ridge:'#86462F',wood:'#815941',woodlight:'#B48760',iron:'#535C61',glass:'#547981',deep:'#454C54',
 trunk:'#795E42',leaf:'#73944B',leaflight:'#A0B66A',leafdark:'#52774C',petal:'#D98566',flower:'#E8BF63',water:'#76AFC0',waterlight:'#A3CDD2',stone:'#958D79',cloth:'#E7B568',clothblue:'#689EB5',clothred:'#CE7C64',black:'#41434B'
};
function rgb(hex:string):pc.Color {
  return new pc.Color(parseInt(hex.slice(1,3),16)/255,parseInt(hex.slice(3,5),16)/255,parseInt(hex.slice(5,7),16)/255);
}
export class StaticKit {
  private buffers=new Map<string,Buffer>();
  private resources: Array<{destroy():void}>=[];
  constructor(private app:pc.Application,private parent:pc.Entity) {}
  private buf(material:string,shadow:boolean):Buffer{
    const key=material+'|'+shadow;let b=this.buffers.get(key);
    if(!b){b={positions:[],normals:[],indices:[],material,shadow};this.buffers.set(key,b);}
    return b;
  }
  private tri(material:string,shadow:boolean,a:V,b:V,c:V):void{
    const v1=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v2=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
    const n=[v1[1]*v2[2]-v1[2]*v2[1],v1[2]*v2[0]-v1[0]*v2[2],v1[0]*v2[1]-v1[1]*v2[0]];
    const l=Math.hypot(...n);if(l<1e-7)return;
    const buffer=this.buf(material,shadow),i=buffer.positions.length/3;
    buffer.positions.push(...a,...b,...c);for(let j=0;j<3;j++)buffer.normals.push(n[0]/l,n[1]/l,n[2]/l);
    buffer.indices.push(i,i+1,i+2);
  }
  triangle(material:string,a:V,b:V,c:V,shadow=false){this.tri(material,shadow,a,b,c);}
  private quad(material:string,shadow:boolean,a:V,b:V,c:V,d:V){this.tri(material,shadow,a,b,c);this.tri(material,shadow,a,c,d);}
  box(material:string,x:number,y:number,z:number,w:number,h:number,d:number,yaw=0,roll=0,shadow=false){
    const t=(px:number,py:number,pz:number):V=>{
      const rx=px*Math.cos(roll)-py*Math.sin(roll),ry=px*Math.sin(roll)+py*Math.cos(roll);
      return [x+rx*Math.cos(yaw)+pz*Math.sin(yaw),y+ry,z-rx*Math.sin(yaw)+pz*Math.cos(yaw)];
    };
    const wx=w/2,hy=h/2,dz=d/2;
    const v=[t(-wx,-hy,-dz),t(wx,-hy,-dz),t(wx,hy,-dz),t(-wx,hy,-dz),t(-wx,-hy,dz),t(wx,-hy,dz),t(wx,hy,dz),t(-wx,hy,dz)];
    for(const [a,b,c,e] of [[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[3,7,6,2],[0,1,5,4]])this.quad(material,shadow,v[a],v[b],v[c],v[e]);
  }
  cylinder(material:string,x:number,y:number,z:number,r:number,h:number,sides=10,shadow=false,rt=r){
    const centerTop:V=[x,y+h/2,z],centerBottom:V=[x,y-h/2,z];
    for(let i=0;i<sides;i++){
      const a=i*2*Math.PI/sides,b=(i+1)*2*Math.PI/sides;
      const ai:V=[x+r*Math.cos(a),y-h/2,z+r*Math.sin(a)],bi:V=[x+r*Math.cos(b),y-h/2,z+r*Math.sin(b)];
      const at:V=[x+rt*Math.cos(a),y+h/2,z+rt*Math.sin(a)],bt:V=[x+rt*Math.cos(b),y+h/2,z+rt*Math.sin(b)];
      this.quad(material,shadow,ai,at,bt,bi);
      this.tri(material,shadow,centerTop,bt,at);this.tri(material,shadow,centerBottom,ai,bi);
    }
  }
  ellipsoid(material:string,x:number,y:number,z:number,rx:number,ry:number,rz:number,sides=10,rings=6,shadow=false){
    const pt=(a:number,b:number):V=>[x+rx*Math.sin(a)*Math.cos(b),y+ry*Math.cos(a),z+rz*Math.sin(a)*Math.sin(b)];
    for(let j=0;j<rings;j++)for(let i=0;i<sides;i++){
      const a=j*Math.PI/rings,b=(j+1)*Math.PI/rings,c=i*2*Math.PI/sides,d=(i+1)*2*Math.PI/sides;
      const p=pt(a,c),q=pt(a,d),r=pt(b,d),s=pt(b,c);this.quad(material,shadow,p,q,r,s);
    }
  }
  sign(text:string,small:string,x:number,y:number,z:number,w:number,h:number,yaw:number,bg='#F2E4CB',fg='#61412C'){
    const canvas=document.createElement('canvas'); canvas.width=512;canvas.height=176;
    const ctx=canvas.getContext('2d');if(!ctx)return;
    ctx.fillStyle=bg;ctx.fillRect(0,0,512,176);ctx.strokeStyle=fg;ctx.lineWidth=12;ctx.strokeRect(14,14,484,148);
    ctx.fillStyle=fg;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 41px sans-serif';ctx.fillText(text,256,72,460);ctx.font='bold 21px sans-serif';ctx.fillText(small,256,127,440);
    const texture=new pc.Texture(this.app.graphicsDevice,{name:'Original Sign '+text,width:512,height:176,mipmaps:true,format:pc.PIXELFORMAT_R8_G8_B8_A8});
    texture.setSource(canvas);this.resources.push(texture);
    const mat=new pc.StandardMaterial();mat.diffuseMap=texture;mat.emissiveMap=texture; mat.emissive=new pc.Color(1,1,1); mat.emissiveIntensity=.30;mat.gloss=.05; mat.update();this.resources.push(mat);
    const entity=new pc.Entity('Sinal · '+text); this.parent.addChild(entity);
    const mesh=new pc.Mesh(this.app.graphicsDevice);
    mesh.setPositions([-w/2,-h/2,0,w/2,-h/2,0,w/2,h/2,0,-w/2,h/2,0]);
    mesh.setNormals([0,0,1,0,0,1,0,0,1,0,0,1]);mesh.setUvs(0,[0,1,1,1,1,0,0,0]);
    mesh.setIndices([0,1,2,0,2,3]);mesh.update();this.resources.push(mesh);
    entity.addComponent('render',{meshInstances:[new pc.MeshInstance(mesh,mat)],castShadows:false,receiveShadows:false});
    entity.setLocalPosition(x,y,z);entity.setLocalEulerAngles(0,yaw*180/Math.PI,0);
  }
  finish():void{
    const mats=new Map<string,pc.StandardMaterial>();
    for(const b of this.buffers.values()){
      if(!b.indices.length)continue;
      let mat=mats.get(b.material);
      if(!mat){mat=new pc.StandardMaterial();mat.name='Vila '+b.material;mat.diffuse=rgb(palette[b.material]||palette.sand);mat.gloss=.1;mat.metalness=0;mat.update();mats.set(b.material,mat);this.resources.push(mat);}
      const mesh=new pc.Mesh(this.app.graphicsDevice);mesh.setPositions(b.positions);mesh.setNormals(b.normals);mesh.setIndices(b.indices);mesh.update();this.resources.push(mesh);
      const entity=new pc.Entity('Vila ' + b.material + (b.shadow?' · estrutura':' · detalhe'));this.parent.addChild(entity);
      entity.addComponent('render',{meshInstances:[new pc.MeshInstance(mesh,mat)],castShadows:b.shadow,receiveShadows:true});
    }
    this.buffers.clear();
  }
  destroy(){for(const asset of this.resources.reverse())asset.destroy();this.resources=[];}
}
