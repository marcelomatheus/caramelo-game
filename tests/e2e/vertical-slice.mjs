/**
 * Browser-only QA: drives real keyboard/menu controls and reads public DOM data attributes.
 * No debug globals, localStorage mutation, direct dispatch, or player teleport.
 * Prereqs: pnpm install --frozen-lockfile && pnpm build
 * PLAYWRIGHT_MODULE=/path/to/node_modules/playwright/index.mjs CHROMIUM_PATH=/path/chromium node tests/e2e/vertical-slice.mjs
 */
import {spawn} from 'node:child_process';
import {mkdir,writeFile} from 'node:fs/promises';
import {fileURLToPath,pathToFileURL} from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';

const root=fileURLToPath(new URL('../../',import.meta.url));
const output=process.env.QA_OUTPUT??path.join(root,'docs/qa/evidence');
const pw=process.env.PLAYWRIGHT_MODULE
  ? await import(pathToFileURL(path.resolve(process.env.PLAYWRIGHT_MODULE)).href)
  : await import('playwright');
const port=process.env.QA_PORT??'4180';
const base=process.env.QA_URL??'http://127.0.0.1:'+port;
await mkdir(output,{recursive:true});
const results={browser:null,viewport:{width:960,height:540},checkpoints:[],errors:[],perf:null,fail:null};
let server,browser,page;
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const checkpoint=(name,data={})=>{
  results.checkpoints.push({name,...data});console.log(name,JSON.stringify(data));
};
async function state(){
  return await page.locator('main').evaluate(e=>({mode:e.dataset.mode,step:Number(e.dataset.step),x:Number(e.dataset.x),z:Number(e.dataset.z),tx:Number(e.dataset.targetX),tz:Number(e.dataset.targetZ)}));
}
async function shot(name){await page.screenshot({path:path.join(output,name+'.png')});}
async function step(n){
  await page.waitForFunction(n=>Number(document.querySelector('main')?.dataset.step)>=n,n,{timeout:10000});
  checkpoint('step '+n,await state());
}
async function waitMode(mode){
  await page.waitForFunction(mode=>document.querySelector('main')?.dataset.mode===mode,mode,{timeout:10000});
}
async function hold(keys,ms){
  for(const key of keys)await page.keyboard.down(key);
  try{await delay(ms)}finally{for(const key of [...keys].reverse())await page.keyboard.up(key)}
}
async function axis(axis,target,tolerance=.85){
  const began=Date.now();let last=null,idle=0;
  while(Date.now()-began<16000){
    const s=await state(),difference=target-s[axis];
    if(Math.abs(difference)<=tolerance)return;
    if(s.mode!=='playing')throw Error('Cannot navigate while '+s.mode);
    const direction=axis==='x'?(difference>0?'d':'a'):(difference>0?'s':'w');
    const sprint=Math.abs(difference)>4;
    const duration=Math.min(700,Math.max(140,Math.abs(difference)/(sprint?6.5:3.35)*1000*.62));
    await hold(sprint?['Shift',direction]:[direction],duration);
    await delay(150);
    const end=await state();
    if(last!==null&&Math.abs(end[axis]-last)<.08)idle++;else idle=0;
    last=end[axis];
    if(idle>=3)throw Error('Navigation stuck on '+axis+' toward '+target+' at '+JSON.stringify(end));
  }
  throw Error('Navigation timeout '+axis+' toward '+target+' at '+JSON.stringify(await state()));
}
async function goto(x,z,tolerance=.8){
  await axis('z',z,tolerance);await axis('x',x,tolerance);
  checkpoint('waypoint '+x+','+z,await state());
}
async function measurePerf(){
  return page.evaluate(async()=>{
    const frames=[];let start=performance.now(),prev=start;
    await new Promise(resolve=>{
      function tick(t){frames.push(t-prev);prev=t;if(t-start>=2500)resolve();else requestAnimationFrame(tick)}
      requestAnimationFrame(tick)
    });
    const sorted=[...frames].sort((a,b)=>a-b),p=q=>sorted[Math.floor((sorted.length-1)*q)];
    return {frames:frames.length,fps:1000/(frames.reduce((a,b)=>a+b,0)/frames.length),p50Ms:p(.5),p95Ms:p(.95),devicePixelRatio:devicePixelRatio,transferBytes:[...performance.getEntriesByType('navigation'),...performance.getEntriesByType('resource')].reduce((sum,e)=>sum+e.transferSize,0)}
  });
}
try{
 if(!process.env.QA_URL){
   server=spawn('pnpm',['--filter','@caramelo/game','exec','vite','preview','--host','127.0.0.1','--port',port,'--strictPort'],{cwd:root,detached:true,stdio:['ignore','pipe','inherit']});
   await new Promise((resolve,reject)=>{server.stdout.on('data',b=>{process.stdout.write(b);if(String(b).includes('Local:'))resolve()});server.on('exit',c=>reject(Error('Vite exited '+c)));setTimeout(()=>reject(Error('Vite startup timeout')),12000).unref()});
 }
 browser=await pw.chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 results.browser=browser.version();
 page=await browser.newPage({viewport:results.viewport,deviceScaleFactor:1});
 page.on('pageerror',e=>results.errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')results.errors.push(m.text())});
 await page.goto(base);
 await page.getByRole('button',{name:'Começar aventura'}).waitFor({timeout:20000});
 await shot('01-menu');checkpoint('menu',await state());
 await page.getByRole('button',{name:'Configurações'}).click();
 await page.getByLabel('Qualidade gráfica').selectOption('low');
 checkpoint('low quality selected');
 await page.getByRole('button',{name:'Começar aventura'}).click();await waitMode('playing');
 await hold(['w'],1000);await step(1);
 results.perf=await measurePerf();checkpoint('software renderer frame samples',results.perf);
 await page.keyboard.press('Escape');await waitMode('pause');await shot('02-pause');const paused=await state();
 await hold(['w','Shift'],450);assert.deepEqual(await state(),paused);await page.getByRole('button',{name:'Continuar',exact:true}).click();await waitMode('playing');checkpoint('pause/resume state frozen');
 // Chase the motorcycle along its path (center avenue): move through its current marker, not only to it.
 const chaseStarted=Date.now();
 while((await state()).step<2&&Date.now()-chaseStarted<20000){
   const s=await state();const direction=s.tz<s.z?'w':'s';
   await hold(['Shift',direction],Math.max(550,Math.min(1200,Math.abs(s.z-s.tz)*140)));
   await delay(150);
 }
 await step(2);await shot('03-chase');
 await goto(0,-9);await axis('x',-5.9);
 await page.keyboard.press('e');await step(3);await shot('04-bread');
 const checkpointBeforeReload=await state();
 await page.reload();await page.getByRole('button',{name:'Continuar aventura'}).waitFor({timeout:20000});
 await page.getByRole('button',{name:'Continuar aventura'}).click();await waitMode('playing');
 const restored=await state();assert.equal(restored.step,checkpointBeforeReload.step);assert.ok(Math.hypot(restored.x-checkpointBeforeReload.x,restored.z-checkpointBeforeReload.z)<.5);
 checkpoint('save restored after reload',restored);
 // Road corridor: bakery -> crossroads -> west -> territory.
 await axis('x',0);await axis('z',0);await axis('x',-20);await axis('z',9);
 await page.keyboard.press('f');await delay(300);assert.equal((await state()).step,3);
 await page.keyboard.press('f');await step(4);await shot('05-rival');
 // Territory -> central road -> scent marker, avoiding the eastern houses.
 await axis('z',0);await axis('x',8.5);await axis('z',8);
 await page.keyboard.press('q');await step(5);await shot('06-scent');
 // Approach plaza from western side.
 await axis('z',-13);await axis('x',14);
 await page.keyboard.press('e');await waitMode('cinematic');await shot('07-cinematic');
 if(process.env.QA_NATURAL_CINEMA==='1'){
   await page.getByText('Miguel: Tô guardando metade pra mim, tá?',{exact:true}).waitFor({timeout:30000});
   await page.waitForTimeout(1000);await shot('07a-offer');
   await page.getByText('[Caramelo fareja o lanche]',{exact:true}).waitFor({timeout:30000});
   await page.getByText('Miguel: Pronto. Agora você tem um amigo.',{exact:true}).waitFor({timeout:45000});
   await page.waitForFunction(()=>document.querySelector('main')?.dataset.mode==='complete',{},{timeout:45000});
   checkpoint('natural cinema completed');
 }else {await page.getByRole('button',{name:'Pular cena'}).click();await waitMode('complete')}
 await step(6);await shot('08-complete');
 checkpoint('game complete',await state());
 const save=await page.evaluate(()=>JSON.parse(localStorage.getItem('caramelo.prototype.save.v1')));
 assert.equal(save.mission.completedMissions.length,6);assert.equal(save.scarf,true);
 checkpoint('completion save',save);
 assert.deepEqual(results.errors,[]);
}catch(error){
 results.fail=String(error);console.error(results.fail);
 try{if(page){checkpoint('failure state',await state());await shot('99-failure')}}catch{}
 process.exitCode=1;
}finally{
 await writeFile(path.join(output,'run.json'),JSON.stringify(results,null,2)+'\n');
 await browser?.close();if(server)try{process.kill(-server.pid)}catch{}
}
