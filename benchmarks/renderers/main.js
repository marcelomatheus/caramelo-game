const canvas=document.querySelector('canvas');
const opts=new URLSearchParams(location.search);
const engine=opts.get('engine')||'playcanvas';
const backend=opts.get('backend')||'webgl2';
const sceneSpec=Array.from({length:40},(_,i)=>({x:(i%10)*1.5-7,y:0.35+(i%4)*.2,z:Math.floor(i/10)*2.4-3.5,c:[.3+(i%5)*.1,.42,.25]}));
const glb = import.meta.env.BASE_URL + 'dog-proxy.glb';
const frameTimes=[];
let readStats=()=>({}), begin=0, last=0;
const percentile=(a,p)=>{const sorted=[...a].sort((x,y)=>x-y);return sorted[Math.floor((sorted.length-1)*p)]||0};
const measure=(now)=>{
 if(!begin)begin=now;
 if(now-begin>1500 && last)frameTimes.push(now-last);
 last=now;
 if(now-begin>=5000){
  const stats=readStats();
  window.result={engine,backend,frames:frameTimes.length,p50Ms:+percentile(frameTimes,.5).toFixed(2),p95Ms:+percentile(frameTimes,.95).toFixed(2),fps:+(1000/(frameTimes.reduce((a,b)=>a+b,0)/frameTimes.length)).toFixed(1), ...stats};
  return;
 }
 requestAnimationFrame(measure);
};
try {
if(engine==='playcanvas'){
 const pc=await import('playcanvas');
 const device=await pc.createGraphicsDevice(canvas,{deviceTypes:[backend=== 'webgpu' ? pc.DEVICETYPE_WEBGPU : pc.DEVICETYPE_WEBGL2],antialias:false, alpha:false});
 if(backend==='webgpu' && device.deviceType!=='webgpu') throw Error('WebGPU not established: '+device.deviceType);
 const app=new pc.Application(canvas,{graphicsDevice:device});
 app.setCanvasFillMode(pc.FILLMODE_FILL_WINDOW);
 app.setCanvasResolution(pc.RESOLUTION_AUTO);
 app.scene.ambientLight=new pc.Color(.35,.35,.35);
 function box(name,x,y,z,sx,sy,sz,c){
  const ent=new pc.Entity(name); ent.addComponent('render',{type:'box'}); ent.setPosition(x,y,z); ent.setLocalScale(sx,sy,sz);
  const mat=new pc.StandardMaterial();mat.diffuse=new pc.Color(...c);mat.update();ent.render.material=mat;app.root.addChild(ent);return ent;
 }
 box('ground',0,-.1,0,24,.2,20,[.5,.48,.37]);
 for(const b of sceneSpec)box('building',b.x,b.y,b.z,1,b.y*2,1,b.c);
 const light=new pc.Entity('sun');light.addComponent('light',{type:'directional',intensity:1,color:new pc.Color(1,1,1)});light.setEulerAngles(40,45,0);app.root.addChild(light);
 const cam=new pc.Entity('camera');cam.addComponent('camera',{clearColor:new pc.Color(.57,.73,.85),fov:45});cam.setPosition(13,9,13);cam.lookAt(0,0,0);app.root.addChild(cam);
 app.start();
 const asset=await new Promise((resolve,reject)=>app.assets.loadFromUrl(glb,'container',(error,a)=>error?reject(Error(error)):resolve(a)));
 const entity=asset.resource.instantiateRenderEntity();entity.setPosition(0,0,2);app.root.addChild(entity);
 const ac=asset.resource.animations[0]; if(!ac)throw Error('GLB animation missing');
 entity.addComponent('anim',{activate:true});entity.anim.assignAnimation('run',ac.resource);entity.anim.baseLayer.play('run');
 readStats=()=>({device:device.deviceType,drawCalls:app.stats.drawCalls.total,triangles:app.stats.frame.primitives,clips:asset.resource.animations.length,renderer:device.unmaskedRenderer||null});
}else{
 const THREE=await import('three');
 const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
 let renderer;
 if(backend==='webgpu'){
  const {WebGPURenderer}=await import('three/webgpu');
  renderer=new WebGPURenderer({canvas,antialias:false});await renderer.init();
  if(!renderer.backend.isWebGPUBackend)throw Error('WebGPU not established');
 }else renderer=new THREE.WebGLRenderer({canvas,antialias:false,alpha:false});
 renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(1);
 const scene=new THREE.Scene();scene.background=new THREE.Color(.57,.73,.85);
 const camera=new THREE.PerspectiveCamera(45,innerWidth/innerHeight,.1,100);camera.position.set(13,9,13);camera.lookAt(0,0,0);
 const sun=new THREE.DirectionalLight(0xffffff,1);sun.position.set(5,8,5);scene.add(sun,new THREE.AmbientLight(0xffffff,.35));
 function box(x,y,z,sx,sy,sz,c){const o=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),new THREE.MeshStandardMaterial({color:new THREE.Color(...c)}));o.position.set(x,y,z);scene.add(o)}
 box(0,-.1,0,24,.2,20,[.5,.48,.37]);for(const b of sceneSpec)box(b.x,b.y,b.z,1,b.y*2,1,b.c);
 const g=await new GLTFLoader().loadAsync(glb);g.scene.position.set(0,0,2);scene.add(g.scene);
 if(!g.animations.length)throw Error('GLB animation missing');const mix=new THREE.AnimationMixer(g.scene);mix.clipAction(g.animations[0]).play();
 let prev=performance.now();renderer.setAnimationLoop(()=>{const now=performance.now();mix.update(Math.min(.1,(now-prev)/1000));prev=now;renderer.render(scene,camera)});
 readStats=()=>({device:backend,drawCalls:renderer.info.render.calls??renderer.info.render.drawCalls,triangles:renderer.info.render.triangles,clips:g.animations.length,renderer:backend==='webgl2'?renderer.getContext().getParameter(renderer.getContext().getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL||renderer.getContext().RENDERER):null});
}
 requestAnimationFrame(measure);
}catch(e){window.result={engine,backend,error:String(e),stack:e.stack};console.error(e)}
