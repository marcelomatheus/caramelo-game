import * as pc from 'playcanvas';
import type { Quality } from '@caramelo/shared';
import { GameEvents } from '../core/EventBus';
import { SystemRegistry } from '../core/SystemRegistry';
export interface Runtime {app:pc.Application; events:GameEvents; systems:SystemRegistry; backend:string; setQuality(value:Quality):void; destroy():void}
export async function createRuntime(canvas:HTMLCanvasElement,quality:Quality='medium'):Promise<Runtime> {
  const device=await pc.createGraphicsDevice(canvas,{deviceTypes:[pc.DEVICETYPE_WEBGPU,pc.DEVICETYPE_WEBGL2],alpha:false,antialias:true,powerPreference:'high-performance'});
  const app=new pc.Application(canvas,{graphicsDevice:device});
  const events=new GameEvents(),systems=new SystemRegistry();
  let stopped=false;
  const setQuality=(v:Quality)=>{device.maxPixelRatio=Math.min(window.devicePixelRatio||1,v==='low'?1:v==='medium'?1.4:2);
    app.resizeCanvas(canvas.clientWidth,canvas.clientHeight);
  };
  app.setCanvasFillMode(pc.FILLMODE_FILL_WINDOW);
  app.setCanvasResolution(pc.RESOLUTION_AUTO);
  setQuality(quality);
  const resize=()=>app.resizeCanvas(canvas.clientWidth,canvas.clientHeight);
  window.addEventListener('resize',resize);
  const frame=(dt:number)=>systems.frame(dt);
  app.on('update',frame);
  return {app,events,systems,backend:device.deviceType,setQuality,destroy(){
    if(stopped)return;stopped=true;window.removeEventListener('resize',resize);app.off('update',frame);systems.dispose();events.clear();app.destroy();
  }};
}
