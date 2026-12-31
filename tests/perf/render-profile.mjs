/**
 * Production render-path comparison using Playwright and software SwiftShader.
 * QA_URL is a served build; PLAYWRIGHT_MODULE and CHROMIUM_PATH optional.
 * Never claims a physical-GPU benchmark.
 * node tests/perf/render-profile.mjs
 */
import fs from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const pw = process.env.PLAYWRIGHT_MODULE
  ? await import(pathToFileURL(path.resolve(process.env.PLAYWRIGHT_MODULE)).href)
  : await import('playwright');
const browser=await pw.chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,
  args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const viewport={width:960,height:540};
const results={renderer:'Chromium headless / SwiftShader forced',browser:browser.version(),viewport,deviceScaleFactor:1,
  source:process.env.QA_URL??'http://127.0.0.1:4311',profiles:{},errors:[]};
try {
  const page=await browser.newPage({viewport,deviceScaleFactor:1});
  page.on('pageerror',error=>results.errors.push(error.message));
  page.on('console',message=>{if(message.type()==='error')results.errors.push(message.text())});
  // Count actual WebGL draw calls including shadow pass, without relying on debug globals.
  await page.addInitScript(()=>{
    const counts={draws:0,triangles:0};
    window.__qaDrawCounts=counts;
    const proto=WebGL2RenderingContext.prototype;
    const originalGet=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){
      // Ensure a WebGL2 context so the instrumentation and comparison use the same renderer.
      if(type==='webgpu')return null;
      return originalGet.call(this,type,...args);
    };
    for(const [name,countIndex,instanceIndex] of [
      ['drawArrays',2,null],['drawElements',1,null],
      ['drawArraysInstanced',2,3],['drawElementsInstanced',1,4],
      ['drawRangeElements',3,null]
    ]){
      const original=proto[name]; if(!original)continue;
      proto[name]=function(...args){
        counts.draws++;
        if(args[0]===this.TRIANGLES)counts.triangles+=Math.floor(args[countIndex]/3)*(instanceIndex===null?1:args[instanceIndex]);
        return original.apply(this,args);
      };
    }
  });
  await page.goto(results.source,{waitUntil:'load'});
  await page.getByRole('button',{name:'Configurações'}).click({timeout:30000});
  await page.getByLabel('Qualidade gráfica').selectOption('low');
  await page.getByRole('button',{name:'Começar aventura'}).click();
  await page.waitForFunction(()=>document.querySelector('main')?.dataset.mode==='playing');
  const sample=()=>page.evaluate(async()=>{
    const state=window.__qaDrawCounts,frames=[];
    // Settle resource/shader compilation and collect 5s of frames; report sample count.
    await new Promise(resolve=>setTimeout(resolve,1500));
    let prev=await new Promise(resolve=>requestAnimationFrame(resolve));
    let draws=state.draws,triangles=state.triangles;
    const start=prev;
    await new Promise(resolve=>{
      function tick(t){
        frames.push({ms:t-prev,draws:state.draws-draws,triangles:state.triangles-triangles});
        prev=t;draws=state.draws;triangles=state.triangles;
        if(t-start>=5000)resolve();else requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    });
    const p=(key,q)=>{const sorted=frames.map(f=>f[key]).sort((a,b)=>a-b);return sorted[Math.floor((sorted.length-1)*q)]};
    const canvas=document.querySelector('canvas'),gl=canvas.getContext('webgl2'),ext=gl?.getExtension('WEBGL_debug_renderer_info');
    if(!gl||p('draws',.5)<=0)throw new Error('WebGL 2 draw-call instrumentation did not observe rendering');
    return {frames:frames.length,fps:1000*frames.length/(prev-start),p50Ms:p('ms',.5),p95Ms:p('ms',.95),
      p50Draws:p('draws',.5),p95Draws:p('draws',.95),p50Triangles:p('triangles',.5),
      canvas:[canvas.width,canvas.height],renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null};
  });
  // Stationary shared initial view in all profiles; no teleports/camera manipulation.
  results.profiles.low=await sample();
  if(process.env.QA_SCREENSHOT_DIR){await fs.mkdir(process.env.QA_SCREENSHOT_DIR,{recursive:true});await page.screenshot({path:path.join(process.env.QA_SCREENSHOT_DIR,'low.png')});}
  await page.keyboard.press('Escape');
  await page.getByLabel('Qualidade gráfica').selectOption('medium');
  await page.getByRole('button',{name:'Continuar',exact:true}).click();
  results.profiles.medium=await sample();
  if(process.env.QA_SCREENSHOT_DIR)await page.screenshot({path:path.join(process.env.QA_SCREENSHOT_DIR,'medium.png')});
  if(results.errors.length)throw new Error(results.errors.join('; '));
} finally{
  await browser.close();
  const out=JSON.stringify(results,null,2);
  if(process.env.QA_OUTPUT)await fs.writeFile(process.env.QA_OUTPUT,out+'\n');
  console.log(out);
}
