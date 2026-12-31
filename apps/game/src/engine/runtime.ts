import * as pc from 'playcanvas';
import type { Quality } from '@caramelo/shared';
import { GameEvents } from '../core/EventBus';
import { SystemRegistry } from '../core/SystemRegistry';
import { getRenderPixelRatio, QUALITY_PROFILES } from './quality/profile';
export interface Runtime {app:pc.Application; events:GameEvents; systems:SystemRegistry; backend:string; setQuality(value:Quality):void; destroy():void}
export async function createRuntime(canvas:HTMLCanvasElement,quality:Quality='medium'):Promise<Runtime> {
  const device=await pc.createGraphicsDevice(canvas,{deviceTypes:[pc.DEVICETYPE_WEBGPU,pc.DEVICETYPE_WEBGL2],alpha:false,antialias:true,powerPreference:'high-performance'});
  const app=new pc.Application(canvas,{graphicsDevice:device});
  const events=new GameEvents(),systems=new SystemRegistry();
  let stopped=false,currentQuality=quality,initialLightsApplied=false;
  // Remember designer-authored settings before changing them. Fill lights that
  // were never supposed to cast shadows remain shadowless on every tier.
  const baseShadows=new WeakMap<pc.LightComponent,{cast:boolean;resolution:number;distance:number;type:number}>();
  const applyLights=()=>{
    const p=QUALITY_PROFILES[currentQuality];
    for(const light of app.root.findComponents('light') as pc.LightComponent[]){
      let base=baseShadows.get(light);
      if(!base){base={cast:light.castShadows,resolution:light.shadowResolution,distance:light.shadowDistance,type:light.shadowType};baseShadows.set(light,base);}
      light.castShadows=base.cast&&p.shadows;
      if(!base.cast)continue;
      light.shadowResolution=Math.min(base.resolution,p.shadowResolution);
      light.shadowDistance=Math.min(base.distance,p.shadowDistance);
      light.shadowType=currentQuality==='medium'?pc.SHADOW_PCF1:base.type;
    }
  };
  const resize=()=>{device.maxPixelRatio=getRenderPixelRatio(currentQuality,window.devicePixelRatio);
    app.resizeCanvas(canvas.clientWidth,canvas.clientHeight);};
  const setQuality=(v:Quality)=>{currentQuality=v;resize();applyLights()};
  app.setCanvasFillMode(pc.FILLMODE_FILL_WINDOW);
  app.setCanvasResolution(pc.RESOLUTION_AUTO);
  setQuality(quality);
  window.addEventListener('resize',resize);
  const frame=(dt:number)=>{
    // GameSession creates the scene after createRuntime has already returned.
    // Apply the initial profile to those lights before the first rendered frame.
    if(!initialLightsApplied){initialLightsApplied=true;applyLights()}
    systems.frame(dt);
  };
  app.on('update',frame);
  return {app,events,systems,backend:device.deviceType,setQuality,destroy(){
    if(stopped)return;stopped=true;window.removeEventListener('resize',resize);app.off('update',frame);systems.dispose();events.clear();app.destroy();
  }};
}
