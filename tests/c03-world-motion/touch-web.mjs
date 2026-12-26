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
const mode=process.argv[5] || 'small';
assert(['small','large','seat'].includes(mode));
const large=mode==='large';
const viewport = large?{width:1280,height:840}:{width:960,height:540}, deviceScaleFactor=large ? .36 : .5;
const record = {
  ...info,mode,viewport,deviceScaleFactor,state:'HOLD',scope:'Isolated Chromium WebGL, production Web, CDP touch, synthetic slots. No device timing.',
  style:sha(read(join(root,'src/style.css'))),game:sha(read(join(root,'src/game.ts'))),test:sha(read(new URL(import.meta.url))),
  playwright:req('playwright/package.json').version,observations:[],faults:[],blocked:0,
};
const browser=await chromium.launch({executablePath:resolve(process.env.CHROMIUM_BIN),headless:true,args:[
  '--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader',
  '--disable-background-timer-throttling','--disable-renderer-backgrounding',
]});
let page;
// One CSS pixel per sample in each inset circle. The initial centre and
// charge/joystick locations are the same ones as turn-web.mjs.
function geometry() {
  const panel=document.getElementById('m02-unified-yard-controls');
  const box=e=>{const {x,y,width:w,height:h}=e.getBoundingClientRect();return [x,y,w,h];};
  const [px,py,pw,ph]=box(panel);
  const owner=e=>e?.closest('[data-yard]')?.dataset.yard || e?.closest('button,#stick,section,canvas')?.id || e?.id || e?.tagName;
  const ids=['attack','E','Q','R','F','dodge','jump','run','stick','settings','photo','clock','map'];
  const items={};
  for (const e of [...ids.map(id=>document.getElementById(id)),...panel.querySelectorAll('button')]) {
    const id=e.dataset.yard || e.id, rect=box(e);
    const [x,y,w,h]=rect,cx=x+w/2,cy=y+h/2;
    const hit=document.elementFromPoint(cx,cy);
    const stack=[...new Set(document.elementsFromPoint(cx,cy).map(n=>e.contains(n)?id:owner(n)))].filter(Boolean).slice(0,4);
    const r=Math.min(w,h)/2-1;
    let pixels=0,owned=0;
    for(let u=Math.ceil(cx-r);u<=cx+r;u++)for(let v=Math.ceil(cy-r);v<=cy+r;v++) {
      if((u-cx)**2+(v-cy)**2>r*r)continue;
      pixels++;
      if(e.contains(document.elementFromPoint(u,v)))owned++;
    }
    const overlap=Math.max(0,Math.min(x+w,px+pw)-Math.max(x,px))*Math.max(0,Math.min(y+h,py+ph)-Math.max(y,py));
    items[id]={rect,centre:[cx,cy],stack,self:e.contains(hit),owned,pixels,
      ...(e.dataset.yard ? {enabled:!e.disabled} : {overlap})};
  }
  return {viewport:[innerWidth,innerHeight,devicePixelRatio],coarse:matchMedia('(pointer: coarse)').matches,
    panel:box(panel),variant:panel.className||'plain',items};
}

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
      if(files.size%20===0)console.error('local Web files',files.size);
      await route.fulfill({status:200,body,contentType:mime[extname(file)]??'application/octet-stream'});
    } catch {record.faults.push(name); await route.fulfill({status:404});}
  });
  page=await context.newPage();
  const cdp=await context.newCDPSession(page);
  page.on('pageerror',e=>{record.faults.push(e.message.slice(0,150));console.error('pageerror',e.message.slice(0,150));});
  page.on('crash',()=>record.faults.push('renderer crashed'));
  await page.goto(origin+'/index.html',{waitUntil:'domcontentloaded',timeout:120000});
  console.error('entry loaded');
  page.on('console',msg=>{if(msg.type()==='error')console.error('Web console',msg.text().slice(0,120));});
  await page.waitForFunction(()=>document.body.dataset.ready==='1'||document.querySelector('#loading')?.textContent.includes('失败'),null,{timeout:600000});
  assert(await page.evaluate(()=>document.body.dataset.ready==='1'),'boot failed');
  console.error('production ready');
  record.gpu=await page.evaluate(()=>{
    const c=document.querySelector('#world').getContext('webgl2');
    const ext=c.getExtension('WEBGL_debug_renderer_info');
    return ext?c.getParameter(ext.UNMASKED_RENDERER_WEBGL):c.getParameter(c.RENDERER);
  });
  await page.evaluate(()=>{
    // Read-only witness in a fresh context. No handler replacement and no clock overrides.
    const log=window.c03TouchLog={frame:0,events:[],actions:[]}, start=performance.now();
    const controls=e=>e?.closest('[data-yard]')?.dataset.yard || e?.closest('button,#stick,section,canvas')?.id || e?.tagName;
    for(const type of ['pointerdown','pointermove','pointerup','pointercancel','gotpointercapture','lostpointercapture','click']) {
      document.addEventListener(type,e=>{
        log.events.push([log.frame,Math.round(performance.now()-start),type,e.pointerId,controls(e.target),+e.clientX.toFixed(3),+e.clientY.toFixed(3),e.isTrusted]);
      },{capture:true,passive:true});
    }
    let last='';
    function readFrame(){
      const q=document.querySelector('#world').c03ReadOnly;
      log.frame++;
      const current=[q.anim,q.charge,q.busy].join('/');
      if(current!==last){log.actions.push([log.frame,current]);last=current;}
      requestAnimationFrame(readFrame);
    }
    requestAnimationFrame(readFrame);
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
      return {frame:window.c03TouchLog.frame,anim:s.anim,pose:s.pose,charge:s.charge,meter:Number(meter.dataset.stage),p:s.p,
        grounded:s.grounded,busy:s.busy,bones:s.bones,clips:s.clips.length,courtSkills:s.courtSkills,
        rendered:s.renderer.calls>0 && s.renderer.triangles>0, colliders:s.colliders,
        protectedKeys:Object.keys(old).filter(k=>localStorage.getItem(k)===old[k]).length,
        closed:!yard.routeGrant && receiver.closed && receiver.bufferEnabled && receiver.bufferSolid &&
          !receiver.authority && !receiver.donorMounted};
    },legacy);
    record.observations.push({name,...q});
    console.error('Web',name,q.anim,q.charge,q.rendered);
    assert(q.bones===65 && q.clips===28 && q.courtSkills && (mode==='seat'||!q.busy) && q.rendered && q.closed);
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
  const frames=n=>page.evaluate(async count=>{for(let i=0;i<count;i++)await new Promise(requestAnimationFrame);},n);
  const shot=async tag=>{
    if(!process.env.C03_LOCAL_SHOTS)return;
    const bytes=await page.screenshot({path:join(process.env.C03_LOCAL_SHOTS,tag+'.png'),scale:'css',timeout:120000});
    (record.localScreens??={})[tag]=sha(bytes);
  };
  await wait('idle');await observe('yard ready');
  record.layout=await page.evaluate(geometry);
  record.localFiles=files.size;
  record.loadedModel=files.has('/liora.glb');
  assert(!record.blocked&&record.loadedModel&&!record.faults.length);
  const {items,coarse,variant}=record.layout;
  console.error('layout',record.layout.panel,items.attack,items.Q);
  assert(coarse && variant==='plain');
  assert.deepEqual(record.layout.viewport,[viewport.width,viewport.height,Math.fround(deviceScaleFactor)]);
  await shot('ready');
  if (!items.attack.self) {
    // Fail on the real obstruction. Probe the very same point, then cancel
    // without activating a station command if the panel owns it.
    const [x,y]=items.attack.centre;
    await send('touchStart',[{x,y,id:7}]);
    await frames(10);
    await observe('centre held for ten displayed frames');
    await send('touchCancel');await frames(2);await observe('cancelled');
    assert.fail('attack centre obscured by '+items.attack.stack[0]);
  }
  assert.equal(Object.keys(items).length,20);
  for(const [k,t] of Object.entries(items)){
    assert(t.self && t.pixels && t.owned===t.pixels && !t.overlap,'hit area '+k);
    if('enabled' in t)assert(t.rect[2]>=46 && t.rect[3]>=46,'station button size '+k);
  }
  const name=mode==='seat'?'touch-seat.mjs':'touch-actions.mjs';
  record.driver=sha(read(new URL('./'+name,import.meta.url)));
  const {exercise}=await import('./'+name);
  await exercise({page,record,wait,observe,point,send,frames,shot,geometry});
  assert(!record.blocked&&!record.faults.length);
  const log=await page.evaluate(()=>window.c03TouchLog);
  assert(log.events.length>0 && log.events.every(e=>e.at(-1)===true));
  record.state=mode==='seat'?'PASS_WEB_YARD_UI':'PASS_WEB_TOUCH';
} catch(e) {
  console.error(e.stack?.slice(0,600));
  record.failure=e.message.slice(0,200);
  process.exitCode=1;
} finally {
  if(record.observations.length && page && !page.isClosed())record.trace=await page.evaluate(()=>window.c03TouchLog).catch(()=>null);
  await browser.close();
  console.log(JSON.stringify(record,null,2));
}
