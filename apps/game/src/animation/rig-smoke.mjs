/** Dev-only integration smoke. See docs/art/rig-runtime.md.
 * It inspects the existing DEV GameSession handle, never ships debug hooks. */
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {join} from 'node:path';

const playwright=process.env.PLAYWRIGHT_MODULE
  ? await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href)
  : await import('playwright');
const root=process.env.QA_URL??'http://127.0.0.1:43809/';
const output=process.env.RIG_QA_OUTPUT??'/tmp/caramelo-rig-smoke';
await mkdir(output,{recursive:true});
const browser=await playwright.chromium.launch({
  executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,
  args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],
});
const result={browser:browser.version(),viewport:{width:960,height:540},renderer:'WebGL2/SwiftShader requested',checks:[],errors:[],warnings:[]};
const check=(name,data)=>{result.checks.push({check:name,...data});console.log(name,JSON.stringify(data));};
const waitOptions={timeout:30000};

async function inspect(page){
  return page.evaluate(()=>{
    const hero=window.__caramelo?.dog.entity,rig=hero?.children.find(child=>child.anim);
    if(!rig)return null;
    const base=rig.anim.baseLayer,expression=rig.anim.findLayer('Expression');
    const q=rig.findByName('front.L.upper').getLocalRotation();
    return {
      name:rig.name,proceduralEnabled:hero.findByName('movable body').enabled,
      base:base.activeState,expression:expression.activeState,weight:expression.weight,
      speed:rig.anim.getFloat('speed'),time:base.activeStateCurrentTime,bone:[q.x,q.y,q.z,q.w],
      skinInstances:rig.findComponents('render').flatMap(r=>r.meshInstances).filter(instance=>instance.skinInstance).length,
      scarf:rig.findByName('blue scarf').enabled,
    };
  });
}
function logPage(page){
  page.on('pageerror',e=>result.errors.push(String(e)));
  page.on('console',message=>{
    if(message.type()==='error')result.errors.push(message.text());
    if(message.type()==='warning')result.warnings.push(message.text());
  });
}
try{
  const page=await browser.newPage({viewport:result.viewport,deviceScaleFactor:1});
  logPage(page);
  await page.goto(root);
  await page.getByRole('button',{name:'Começar aventura'}).waitFor(waitOptions);
  await page.waitForFunction(()=>window.__caramelo?.dog?.entity.children.some(child=>child.anim),undefined,waitOptions);
  const idle=await inspect(page);
  assert.equal(idle.skinInstances,3);
  assert.equal(idle.proceduralEnabled,false);
  assert.equal(idle.base,'locomotion');
  check('native skin loaded',idle);
  await page.waitForTimeout(700);
  await page.screenshot({path:join(output,'menu-rig.png')});

  // Real keyboard input verifies observed bone transforms and upper-body layering.
  await page.getByRole('button',{name:'Começar aventura'}).click();
  await page.keyboard.down('w');
  await page.waitForFunction(()=>window.__caramelo.dog.entity.children.find(c=>c.anim).anim.getFloat('speed')>2,undefined,waitOptions);
  await page.keyboard.down('Shift');
  await page.waitForFunction(()=>window.__caramelo.dog.entity.children.find(c=>c.anim).anim.getFloat('speed')>5.5,undefined,waitOptions);
  const run=await inspect(page);
  await page.waitForFunction(previous=>{
    const q=window.__caramelo.dog.entity.children.find(c=>c.anim).findByName('front.L.upper').getLocalRotation();
    return [q.x,q.y,q.z,q.w].some((v,i)=>Math.abs(v-previous[i])>.005);
  },run.bone,waitOptions);
  check('running changes joint transform',{first:run,next:await inspect(page)});
  await page.keyboard.press('q');
  await page.waitForFunction(()=>{
    const rig=window.__caramelo.dog.entity.children.find(c=>c.anim),layer=rig.anim.findLayer('Expression');
    return layer.activeState==='sniff'&&layer.weight>.5&&rig.anim.getFloat('speed')>3.35;
  },undefined,waitOptions);
  check('sniff while running',await inspect(page));
  await page.keyboard.up('Shift');await page.keyboard.up('w');
  await page.keyboard.press('f');
  await page.waitForFunction(()=>window.__caramelo.dog.entity.children.find(c=>c.anim).anim.findLayer('Expression').activeState==='bark',undefined,waitOptions);
  check('bark overlay',await inspect(page));
  await page.waitForFunction(()=>window.__caramelo.dog.entity.children.find(c=>c.anim).anim.findLayer('Expression').activeState!=='bark',undefined,waitOptions);
  check('bark terminates',await inspect(page));
  await page.keyboard.press('Space');
  await page.waitForFunction(()=>window.__caramelo.dog.entity.children.find(c=>c.anim).anim.baseLayer.activeState==='jump',undefined,waitOptions);
  check('jump state',await inspect(page));
  await page.waitForFunction(()=>window.__caramelo.dog.entity.children.find(c=>c.anim).anim.baseLayer.activeState==='land',undefined,waitOptions);
  check('landing state',await inspect(page));
  await page.waitForFunction(()=>window.__caramelo.dog.entity.children.find(c=>c.anim).anim.baseLayer.activeState==='locomotion',undefined,waitOptions);
  check('locomotion restored',await inspect(page));
  // Simulate the already public story contract for the visual scarf.
  await page.evaluate(()=>window.__caramelo.dog.setScarf(true));
  assert.equal((await inspect(page)).scarf,true);
  check('scarf on animated neck',await inspect(page));
  await page.screenshot({path:join(output,'scarf-rig.png')});
  await page.keyboard.press('Escape');
  await page.waitForFunction(()=>document.querySelector('main').dataset.mode==='pause',undefined,waitOptions);
  const paused=await inspect(page);
  await page.waitForTimeout(800);
  assert.equal((await inspect(page)).time,paused.time);
  check('pause freezes skin clock',{time:paused.time});

  // Release the visual and the session synchronously so no frame runs with a
  // detached player; asset registry must no longer contain the GLB container.
  const disposed=await page.evaluate(()=>{
    const session=window.__caramelo,rt=session.runtime;
    session.dog.dispose();
    const removed=!rt.app.assets.find('Caramelo skinned rig','container');
    rt.destroy();
    return removed;
  });
  assert.ok(disposed);
  check('container released after disposal',{disposed});
  await page.close();
  assert.deepEqual(result.errors,[]);

  // Refuse the GLB fetch without changing source or build; the hero must
  // continue to accept controls. The injected HTTP response is intentional.
  const fallback=await browser.newPage({viewport:result.viewport,deviceScaleFactor:1});
  const fallbackErrors=[];
  fallback.on('pageerror',error=>fallbackErrors.push(String(error)));
  await fallback.route(/caramelo-rig(?:-[\w]+)?\.glb(?:\?.*)?$/,route=>{
    if(route.request().resourceType()==='fetch')return route.fulfill({status:503,body:'intentional rig unavailable'});
    return route.continue();
  });
  const warned=fallback.waitForEvent('console',m=>m.type()==='warning'&&m.text().includes('rig indisponível'));
  await fallback.goto(root);
  await fallback.getByRole('button',{name:'Começar aventura'}).waitFor(waitOptions);
  await warned;
  assert.equal(await fallback.evaluate(()=>window.__caramelo.dog.entity.findByName('movable body').enabled),true);
  await fallback.getByRole('button',{name:'Começar aventura'}).click();
  await fallback.keyboard.down('w');
  await fallback.waitForFunction(()=>window.__caramelo.player.speed>1,undefined,waitOptions);
  await fallback.keyboard.up('w');
  assert.equal(await inspect(fallback),null);
  assert.deepEqual(fallbackErrors,[]);
  check('intentional GLB 503 preserves playable fallback',{fallbackErrors});
  await fallback.close();
}catch(error){
  result.failure=String(error);
  console.error(error);
  process.exitCode=1;
}finally{
  await writeFile(join(output,'result.json'),JSON.stringify(result,null,2));
  await browser.close();
}
