// Windows Edge production entry. Run from a new directory, with the sibling 62 tree read-only.
import {mkdirSync,writeFileSync,readFileSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import os from 'node:os';
import assert from 'node:assert/strict';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const hash=b=>createHash('sha256').update(b).digest('hex');
const driver=hash(readFileSync(import.meta.filename));
const host=()=>({utc:new Date().toISOString(),free:os.freemem()/2**30,cpu:os.cpus().map(x=>x.times).reduce((a,b)=>[a[0]+b.idle,a[1]+Object.values(b).reduce((s,x)=>s+x,0)],[0,0])});
export function align(raw,window,pre){
 assert(raw.status==='complete'&&raw.renderScale===1&&raw.dpr===1);assert.deepEqual(raw.resolution,[1280,720]);
 const f=raw.frames;
 assert(f.length>0&&f.every(r=>r.raf>0&&r.frame>0&&r.draw>0&&r.tri>0));
 const identical=(a,b)=>a&&b&&Object.keys(a).every(k=>a[k]===b[k]);
 const hits=window.map((v,i)=>i).filter(i=>identical(f[0],window[i])&&f.every((r,j)=>identical(r,window[i+j])));
 assert.equal(hits.length,1,'diagnostic window exact match');
 const i=hits[0],rows=window.slice(i,i+f.length),begin=i?window[i-1]:pre.last;
 const ms=rows.reduce((s,r)=>s+r.raf,0),fps=1000*rows.length/ms;
 assert(Math.abs(fps-raw.stats.fps)<1e-5);
 return {rows,begin,following:window[i+f.length]??null};
}

const manifests={62:'6f2223615d19f01edcb743856b0f5e839c0a575d4c82ff1b991b9e7346570707',64:'21ca3067338376477ff5ee986e548487e6e620011e3cdf1595ff860c894b91a2'};
for(const tag of process.argv.slice(2)){
 assert(/^q[12][ab][12]$/.test(tag));const q=+tag[1],v=tag[2]==='a'?62:64;
 const locks=['../../checks/p0/work/p0-browser.lock','../../../M02-Train-UX/evidence/map-p021/m02-browser.lock','../../../M03-Exploration-Art/checks/m03-frame-matrices/private/host/checks/p0/work/p0-browser.lock'];
 assert(!locks.some(k=>existsSync(resolve(k)))&&os.freemem()>1.55*2**30);
 const folder=resolve(v===62?'../rx62-20261226-1558/WindStars-R8-62':'WindStars-R8-64');
 const launch=join(folder,'play.mjs'),{openWorld,expected,entry}=await import(pathToFileURL(launch));
 assert.equal(expected,manifests[v]);const directory=resolve(tag);mkdirSync(directory);
 const test={directory,viewport:{width:1280,height:720},browser:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
 args:['--disable-background-networking','--disable-sync','--mute-audio','--no-first-run','--disable-extensions']};
 const data={tag,q,v,expected,driver,node:process.version,os:os.release(),cpu:os.cpus()[0].model,start:host(),status:'HOLD',phases:{}};
 let context;
 // Only observe the native linkProgram call duration. Never query its status or force completion.
 const {chromium}=createRequire(launch)('./runtime/index.js'),orig=chromium.launchPersistentContext;
 chromium.launchPersistentContext=async function(...a){
  const ctx=await orig.apply(this,a);context=ctx;
  await ctx.addInitScript(()=>{
   const p=WebGL2RenderingContext.prototype,link=p.linkProgram;window.rxL=[];window.rxEv=[];
   p.linkProgram=function(...args){const t=performance.now();try{return link.apply(this,args)}finally{
    const ms=performance.now()-t;
    window.rxL.push([t,ms,this.canvas?.__p0Frames55?.().at(-1)?.serial??-1]);
   }};
   for(const k of ['pointerdown','pointerup','pointermove'])addEventListener(k,e=>{
    if(e.isTrusted&&e.target?.id==='world')window.rxEv.push([k,e.clientX,e.clientY,document.querySelector('#world').__p0Frames55?.().at(-1)?.serial??-1]);
   },true);
  });return ctx;
 };
 try{
  const {ctx,page,errors,seen,fresh}=await openWorld({high:true,test});context=ctx;
  chromium.launchPersistentContext=orig;
  data.browser=ctx.browser()?.version();data.errors=errors;data.fresh=fresh;
  assert(fresh&&page.url()===entry&&data.browser.startsWith('159.'));
  const client=await ctx.newCDPSession(page);await client.send('Performance.enable',{timeDomain:'threadTicks'});
  const cpu=async()=>Object.fromEntries((await client.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value])).ThreadTime;
  await page.evaluate(q=>{
   document.querySelector('#settings').click();
   const quality=document.querySelector('#quality');
   if(quality.selectedIndex!==q){quality.selectedIndex=q;quality.dispatchEvent(new Event('change',{bubbles:true}))}
   for(const id of ['adaptive','flow','shake','blur']){const c=document.getElementById(id);if(c.checked)c.click()}
   const sun=document.getElementById('sun');sun.value='10.35';sun.dispatchEvent(new Event('input'));
   document.querySelector('#close').click()
  },q);
  await page.waitForFunction(()=>document.querySelector('#world').__p0SealedRead().steps>=125);
  await sleep(3200);
  const state=()=>page.evaluate(()=>{
   const e=document.querySelector('#world'),g=e.__p0Guard53(),s=e.__p0SealedRead(),o=e.c03ReadOnly;
   const yard=JSON.parse(e.dataset.m02UnifiedYard),f=JSON.parse(e.dataset.m02RecoveredForge),gl=e.getContext('webgl2'),gpu=gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL);
   const candidates=Object.keys(localStorage).filter(k=>k.includes('unified-copy-v2')&&k.endsWith('.save.2'));if(candidates.length!==1)throw Error('fresh slot count');const save=JSON.parse(localStorage.getItem(candidates[0]));
   return {xyz:o.p,ground:o.grounded,links:window.rxL.length,gpu,hidden:document.hidden,lost:gl.isContextLost(),res:[e.width,e.height],dpr:devicePixelRatio,offline:!navigator.onLine&&!navigator.serviceWorker?.controller,quality:document.querySelector('#quality').selectedIndex,
    oldAbsent:!Object.keys(localStorage).some(k=>k.endsWith('.save.2')&&!k.includes('copy-v2')),schema:save.saveSchemaVersion,clock:save.clock,prefs:save.prefs,
    active:s.active,steps:s.steps,scans:s.scans,checks:g.checks,owned:g.owned,bodies:g.bodies,total:s.total,fall:g.fallbacks,fallback:s.fallback,
    buffers:s.buffers,parts:f.parts,regions:f.regions,routable:f.routable,ends:f.endBuffers,closed:yard.receiver.closed&&yard.receiver.bufferSolid&&!yard.routeGrant&&!yard.receiver.authority,
    dock:e.__p0DockSweepRead?.()??null,last:e.__p0Frames55().at(-1)};
  });
  const check=x=>{
   assert(/RX 7700S.*D3D11/.test(x.gpu)&&!x.hidden&&!x.lost&&x.offline&&x.oldAbsent&&x.schema===2);
   assert.deepEqual(x.res,[1280,720]);assert(x.quality===q&&x.prefs.quality===q&&!x.prefs.adaptive&&!x.prefs.shake&&!x.prefs.blur&&x.dpr===1);
   assert(x.clock.hour===10.35&&!x.clock.flow&&x.clock.seed===73491&&x.clock.mode===0);
   assert(x.active<7784&&x.owned===7784&&x.total===7784&&x.bodies===1414&&!x.fall&&!x.fallback&&x.parts===52211&&x.regions===10);
   assert(x.closed&&x.ends===2&&!x.routable&&x.buffers.length===2&&x.buffers.every(Boolean));
   assert((x.dock.initial===1182&&x.dock.remaining===1182&&x.dock.leaves===1182&&!x.dock.revoked));
   assert.deepEqual(errors,[]);
  };

  const pre=data.pre=await state();check(pre);assert(pre.links>0&&pre.ground&&Math.hypot(pre.xyz[0],pre.xyz[1]-18.298,pre.xyz[2]-115)<.35);
  console.log(tag,'ready',pre.gpu,pre.last.draw,pre.last.tri,pre.links,pre.last.programs);
  const snap=async()=>({host:host(),cpu:await cpu()});
  const mark=()=>page.evaluate(()=>document.querySelector('#world').__p0Frames55().at(-1).serial);
  const interval=async(n)=>page.evaluate(n=>new Promise(resolve=>{
   const c=document.querySelector('#world'),start=c.__p0Frames55().at(-1).serial;
   function tick(){if(c.__p0Frames55().at(-1).serial>=start+n)resolve(start);else requestAnimationFrame(tick)}
   requestAnimationFrame(tick);
  }),n);
  const record=(id,rows,before,after)=>{
    assert(rows.length&&rows.every((r,i)=>r.serial===rows[0].serial+i&&r.pins&&!r.fallback&&r.active<7784&&r.raf>0&&r.draw>0&&r.tri>0));
    data.phases[id]={rows,before,after};const mean=k=>Math.round(rows.reduce((s,r)=>s+r[k],0)/rows.length*100)/100;
    console.log(tag,id,rows.length,mean('raf'),mean('render'),mean('sim'),mean('draw'),mean('tri'),rows.filter(r=>r.cameraMoves).length);
  };
  const h0=await snap();
  await page.locator('#ws-full-perf-run').click({timeout:30000});
  await page.waitForFunction(()=>!!document.querySelector('#ws-full-perf-raw').value,null,{timeout:45000,polling:175});
  const h1=await snap();
  const {raw,window:frames}=await page.evaluate(k=>({raw:JSON.parse(document.querySelector('#ws-full-perf-raw').value),window:document.querySelector('#world').__p0Frames55(k)}),pre.last.serial);
  const {rows}=align(raw,frames,pre);
  assert(rows.every(r=>r.cameraMoves===0));record('idle',rows,h0,h1);
  data.scale=raw.renderScale;data.afterIdle=await state();check(data.afterIdle);
  const read=async(start,end)=>page.evaluate(([a,b])=>document.querySelector('#world').__p0Frames55(a).filter(f=>f.serial<=b),[start,end]);
  const steady=async(id,n)=>{
   await interval(4);const before=await snap(),a=await interval(n),after=await snap();
   const r=await read(a,a+n);assert(r.length===n&&r.every(f=>!f.cameraMoves));record(id,r,before,after);
  };
  const drag=async(id,dx)=>{
   const x=730,y=340;await page.mouse.move(x,y);const before=await snap(),a=await mark();
   await page.mouse.down();try{for(const d of dx)await page.mouse.move(x+d,y)}finally{await page.mouse.up()}
   await interval(2);const b=await mark(),after=await snap(),r=await read(a,b);record(id,r,before,after);
   assert(r.some(f=>f.cameraMoves>0));
  };
  if(q===2){
   await drag('out',[56,112,168,224,280]);await steady('away',20);
   await drag('back',[-56,-112,-168,-224,-280]);await steady('return',20);
  }else{
   const dx=Array.from({length:36},(_,i)=>Math.round(72*Math.sin((i+1)*Math.PI/9)));
   await drag('turn',dx);
  }
  data.post=await state();check(data.post);
  data.events=await page.evaluate(()=>({link:window.rxL,input:window.rxEv,frames:document.querySelector('#world').__p0Frames55()}));
  data.seen=seen.size;assert([...seen].some(k=>k.includes('dock-sweep-')));
  assert(data.events.input.some(r=>r[0]==='pointermove'));data.status='PASS';
 }catch(e){data.error=e.stack.slice(0,650);console.error(tag,data.error);process.exitCode=1}
 finally{chromium.launchPersistentContext=orig;await context?.close();data.end=host();writeFileSync(join(directory,'run.json'),JSON.stringify(data),{flag:'wx'});console.log(tag,data.status,data.end.utc)}
 if(process.exitCode)break;
}
