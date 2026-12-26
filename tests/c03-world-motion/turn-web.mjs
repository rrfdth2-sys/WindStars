// Real production Web entry, disposable browser profile, offline requests only.
// The app observer has no yaw property. Read direction from a subsequent
// neutral ground Q using the normal player controls. Never call game methods.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync as read } from 'node:fs';
import { join, resolve, extname, sep } from 'node:path';
import { createHash } from 'node:crypto';
import { preflight } from './pending-touch.mjs';

const [root,web,fixture] = process.argv.slice(2).map(p=>resolve(p));
assert(root && web && fixture && process.env.CHROMIUM_BIN);
const req = createRequire(join(root,'package.json'));
const { chromium } = req('playwright');
const info = preflight(web,fixture);
const origin='https://appassets.androidplatform.net';
const seed=read(fixture,'utf8');
const legacy={
  'windstars.save.2':seed, 'wind-stars-v1':'{"open":[0,1],"found":[5,20]}',
  'windstars.backup.pre2':'{"open":[0],"found":[5]}','windstars.backup.import':seed,
  'windstars.u01-g-copy-v2.windstars.save.2':seed,'windstars.u01-g-ridge-link-copy-v2.windstars.save.2':seed,
};
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json',
  '.wasm':'application/wasm','.png':'image/png','.jpg':'image/jpeg','.gltf':'model/gltf+json','.glb':'model/gltf-binary'};
const sha=b=>createHash('sha256').update(b).digest('hex');
const viewport = {width:1280,height:840}, deviceScaleFactor=.36;
const record = {
  ...info,viewport,deviceScaleFactor,state:'HOLD',scope:'Isolated Chromium WebGL, production Web, CDP touch, synthetic slots. No device timing.',
  game:sha(read(join(root,'src/game.ts'))),test:sha(read(new URL(import.meta.url))),
  playwright:req('playwright/package.json').version,observations:[],faults:[],blocked:0,
};
const browser=await chromium.launch({executablePath:resolve(process.env.CHROMIUM_BIN),headless:true,args:[
  '--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader',
  '--disable-background-timer-throttling','--disable-renderer-backgrounding',
]});
let page;
try {
  record.chromium = browser.version();
  record.browserRun = true;
  const context=await browser.newContext({viewport,deviceScaleFactor,isMobile:true,
    hasTouch:true,serviceWorkers:'block'});
  await context.addInitScript(({origin,legacy})=>{
    if(location.origin===origin)for(const [k,v] of Object.entries(legacy))localStorage.setItem(k,v);
  },{origin,legacy});
  const files = new Set();
  await context.route('**/*',async route=>{
    const u=new URL(route.request().url());
    if(u.origin!==origin){record.blocked++;return route.abort();}
    const name=decodeURIComponent(u.pathname), file=resolve(web,'.'+name);
    assert(file.startsWith(web+sep));
    if(['/favicon.ico','/sw.js','/__windstars_installed_build.json'].includes(name))return route.fulfill({status:404});
    try {
      const body=read(file);
      files.add(name);
      await route.fulfill({status:200,body,contentType:mime[extname(file)]??'application/octet-stream'});
    } catch {record.faults.push(name); await route.fulfill({status:404});}
  });
  page=await context.newPage();
  const cdp=await context.newCDPSession(page);
  page.on('pageerror',e=>record.faults.push(e.message.slice(0,150)));
  page.on('crash',()=>record.faults.push('renderer crashed'));
  await page.goto(origin+'/index.html',{waitUntil:'domcontentloaded',timeout:120000});
  await page.waitForFunction(()=>document.body.dataset.ready==='1'||document.querySelector('#loading')?.textContent.includes('失败'),null,{timeout:360000});
  assert(await page.evaluate(()=>document.body.dataset.ready==='1'),'boot failed');
  record.gpu=await page.evaluate(()=>{
    const c=document.querySelector('#world').getContext('webgl2');
    const ext=c.getExtension('WEBGL_debug_renderer_info');
    return ext?c.getParameter(ext.UNMASKED_RENDERER_WEBGL):c.getParameter(c.RENDERER);
  });
  const wait=async(state)=>{const h=await page.waitForFunction(s=>{
    const q=document.querySelector('#world').c03ReadOnly;
    return !q.busy && (s==='charge'?q.anim==='charge' && q.charge>0:
      s==='idle'?q.anim==='idle' && q.grounded && !q.charge:q.anim===s);
  },state,{timeout:120000});await h.dispose();};
  const observe=async name=>{
    const {p,...q}=await page.evaluate(old=>{
      const canvas=document.querySelector('#world'), s=canvas.c03ReadOnly;
      const yard=JSON.parse(canvas.dataset.m02UnifiedYard),receiver=yard.receiver;
      const meter=document.querySelector('#charge-meter');
      return {anim:s.anim,pose:s.pose,charge:s.charge,meter:Number(meter.dataset.stage),p:s.p,
        grounded:s.grounded,busy:s.busy,bones:s.bones,clips:s.clips.length,courtSkills:s.courtSkills,
        rendered:s.renderer.calls>0 && s.renderer.triangles>0, colliders:s.colliders,
        protectedKeys:Object.keys(old).filter(k=>localStorage.getItem(k)===old[k]).length,
        closed:!yard.routeGrant && receiver.closed && receiver.bufferEnabled && receiver.bufferSolid &&
          !receiver.authority && !receiver.donorMounted};
    },legacy);
    record.observations.push({name,...q});
    console.error('Web',name,q.anim,q.charge,q.rendered);
    assert(q.bones===65 && q.clips===28 && q.courtSkills && !q.busy && q.rendered && q.closed);
    assert(q.protectedKeys===6 && q.charge===q.meter);
    return p;
  };
  const point=async(id,pointer,x=0)=>{
    const b=await page.locator('#'+id).boundingBox();
    assert(b && b.width>0 && b.height>0);
    const p={x:b.x+b.width*(.5+.355*x),y:b.y+b.height*.5,id:pointer};
    const target=await page.evaluate(({id,p})=>{
      const el=document.elementFromPoint(p.x,p.y);
      return el?.closest('#'+id)?.id ?? (el?.closest('section,button')?.id || el?.tagName);
    },{id,p});
    assert.equal(target,id,id+' obscured by '+target);
    return p;
  };
  const send=(type,touchPoints=[])=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
  await wait('idle'); await observe('yard ready');
  const attack=await point('attack',7),stick=await point('stick',1,.30);
  await send('touchStart',[attack]);
  await wait('charge');
  const base=await observe('holding attack');
  await send('touchStart',[attack,stick]);
  await page.evaluate(async()=>{for(let n=0;n<24;n++)await new Promise(requestAnimationFrame);});
  const turning=await observe('hold + right 0.30');
  await send('touchCancel');
  await wait('idle');
  const start=await observe('neutral after cancel');
  const q=await point('Q',4);
  await send('touchStart',[q]); await send('touchEnd');
  await wait('lunge'); await observe('neutral Q');
  await wait('idle');
  const end=await observe('recovered');
  const delta=(p,b)=>[0,2].map(i=>+(p[i]-b[i]).toFixed(6));
  record.steeringXZ=delta(turning,base);
  record.driveXZ=delta(end,start);
  record.localFiles=files.size;
  record.loadedModel=files.has('/liora.glb');
  const [dx,dz]=record.driveXZ;
  record.rightDot=+(dx/Math.max(1e-8,Math.hypot(dx,dz))).toFixed(6);
  assert(!record.blocked && record.loadedModel && record.faults.length===0);
  assert(record.steeringXZ[0]>.005,'stick did not move on the platform');
  assert(dx>.2 && record.rightDot>.9,'neutral Q did not follow the charged side-step');
  record.state='PASS_WEB_CHARGE_TURN';
} catch(e) {
  console.error(e.stack?.slice(0,600));
  record.failure=e.message.slice(0,200);
  process.exitCode=1;
} finally {
  await browser.close();
  console.log(JSON.stringify(record,null,2));
}
