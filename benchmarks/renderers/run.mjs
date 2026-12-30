import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import bundledChromium from '@sparticuz/chromium';
import {mkdir} from 'node:fs/promises';
const app=spawn('npm',['exec','vite','preview','--','--host','127.0.0.1','--port','4174'],{stdio:['ignore','pipe','inherit']});
await new Promise((resolve,reject)=>{app.stdout.on('data',b=>{process.stdout.write(b);if(String(b).includes('Local:'))resolve()}); app.on('exit',v=>reject(Error('vite exit '+v)));setTimeout(()=>reject(Error('vite timeout')),15000).unref()});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||await bundledChromium.executablePath(),headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try {
 for(const backend of ['webgl2','webgpu']){
 for(const engine of ['playcanvas','three']){
  const page=await browser.newPage({viewport:{width:960,height:540},deviceScaleFactor:1});
  const consoleErrors=[];page.on('console',m=>{if(m.type()==='error')consoleErrors.push(m.text())});page.on('pageerror',e=>consoleErrors.push(String(e)));
  try{
   await page.goto('http://127.0.0.1:4174/?engine='+engine+'&backend='+backend);
   const features=await page.evaluate(()=>({gpu:!!navigator.gpu,ua:navigator.userAgent}));
   await page.waitForFunction(()=>!!window.result,{timeout:18000});
   const result=await page.evaluate(()=>({...window.result,transferBytes:[...performance.getEntriesByType('navigation'),...performance.getEntriesByType('resource')].reduce((n,e)=>n+e.transferSize,0)}));
   if(!result.error){await mkdir('captures',{recursive:true});await page.screenshot({path:'captures/'+engine+'-'+backend+'.png'})}
   console.log(JSON.stringify({features,...result,consoleErrors}));
  }catch(e){console.log(JSON.stringify({engine,backend,error:String(e),consoleErrors}))}
  await page.close();
 }
 }
}finally{await browser.close();app.kill()}
