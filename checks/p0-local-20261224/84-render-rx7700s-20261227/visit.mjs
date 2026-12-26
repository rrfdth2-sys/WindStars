// The game, distribution launcher, runtime and Web bundle remain byte-identical.
// Test folders must be fresh. Launch only via guard.py. No original saves.
import {createRequire} from 'node:module';
import {readFileSync as read, writeFileSync, mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {freemem} from 'node:os';
import assert from 'node:assert/strict';
import {observe} from './observe.mjs';
const [bundle,tag,gpu,cpu,idle]=process.argv.slice(2);
assert(/^r[123]$/.test(tag)&&+gpu>=0&&+gpu<25&&+cpu<=40&&+idle>=120&&freemem()/2**30>=3);
const root=resolve(bundle),folder=resolve(tag),launch=join(root,'play.mjs');
const hash=b=>createHash('sha256').update(b).digest('hex');
const launcherSHA=hash(read(launch));
assert.equal(launcherSHA,'146eb26a0792e392f69900dc202acbcd9479891db1453f606d20ef9bfc30bdbf');
const {entry,expected,openWorld,validate}=await import(pathToFileURL(launch));
assert.equal(expected,'809381dba46ef1643a5ef86352706da4e96d5b29323122f6156e4eb4979e592a');
assert.equal(validate().length,100);
assert.equal(entry,'https://appassets.androidplatform.net/index.html');
mkdirSync(folder);
const save=(name,v)=>writeFileSync(join(folder,name+'.json'),JSON.stringify(v)+'\n',{flag:'wx'});
const snap={tag,start:new Date().toISOString(),launcherSHA,web:expected,entry,
  gate:{gpu:+gpu,cpu:+cpu,idle:+idle,free:+(freemem()/2**30).toFixed(2)},node:process.version,
  logic:Object.fromEntries(['guard.py','visit.mjs','observe.mjs'].map(k=>[k,hash(read(k))]))};
const {chromium}=createRequire(launch)('./runtime/index.js'),orig=chromium.launchPersistentContext;
let own,interrupted=false;
const stop=()=>{interrupted=true;void own?.close().catch(()=>{});};
process.stdin.resume();process.stdin.once('end',stop);
const limit=setTimeout(stop,150000);
chromium.launchPersistentContext=async function(...a){
 if(interrupted)throw Error('monitor stopped');
 const ctx=own=await orig.apply(this,a);
 if(interrupted){await ctx.close();throw Error('monitor stopped');}
 await ctx.addInitScript(()=>{
   const ui=window.__THREE_DEVTOOLS__=new EventTarget(),ws=window.__ws84={scenes:[]};
   ui.addEventListener('observe',e=>{
     const o=e.detail;
     if(o?.isWebGLRenderer&&o.domElement.id==='world')ws.r=o;
     if(o?.isScene)ws.scenes.push(o);
   });
 });
 return ctx;
};
try{
 const test={directory:folder,viewport:{width:1280,height:720},
   args:['--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-audio-output'],
   browser:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'};
 const {page,ctx,errors,fresh,seen}=await openWorld({test});
 chromium.launchPersistentContext=orig;
 assert(fresh&&page.url()===entry);assert.deepEqual(errors,[]);
 snap.browser=ctx.browser().version();
 await page.evaluate(()=>{
  const ui=k=>document.getElementById(k);
  ui('settings').click();if(!document.querySelector('dialog').open)throw Error('menu');
  if(ui('quality').selectedIndex!==1){ui('quality').selectedIndex=1;ui('quality').dispatchEvent(new Event('change',{bubbles:true}))}
  for(const k of ['adaptive','flow','shake','blur'])if(ui(k).checked)ui(k).click();
  ui('sun').value='10.35';ui('sun').dispatchEvent(new Event('input'));ui('close').click();
 });
 const tick=n=>page.evaluate(async n=>{while(n-->0)await new Promise(requestAnimationFrame)},n);
 const state=()=>page.evaluate(()=>{
   const c=document.getElementById('world'),gl=c.getContext('webgl2'),e=gl.getExtension('WEBGL_debug_renderer_info');
   const g=c.__p0Guard53(),s=c.__p0SealedRead(),f=JSON.parse(c.dataset.m02RecoveredForge),o=c.c03ReadOnly;
   const ui=k=>document.getElementById(k),a=window.__ws84,r=a.r;
   return {gpu:e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):'',res:[c.width,c.height],dpr:devicePixelRatio,scale:r?.getPixelRatio(),
    q:ui('quality').selectedIndex,flags:['adaptive','flow','shake','blur'].map(k=>ui(k).checked),sun:+ui('sun').value,weather:ui('weather').selectedIndex,
    offline:!navigator.onLine&&!navigator.serviceWorker?.controller,visible:!document.hidden&&!document.querySelector('dialog').open,
    ok:!gl.isContextLost(),checks:r?.debug?.checkShaderErrors,scenes:a.scenes.length,parts:f.parts,regions:f.regions,
    active:s.active,total:s.total,pins:s.buffers.length===2&&s.buffers.every(Boolean),vehicles:g.vehicles,lifts:g.lifts,solver:c.__p0SolverRead().bypass,
    grounded:o.grounded,bones:o.bones,clips:o.clips.length,position:o.p,unselected:!c.dataset.m02Coach,step:s.steps,serial:c.__p0Frames55().at(-1)?.serial};
 });
 const check=s=>{
   assert(/RX\s*7700S.*D3D11/i.test(s.gpu)&&!/swiftshader|software/i.test(s.gpu));assert.deepEqual(s.res,[1280,720]);
   assert(s.q===1&&s.scale===1&&s.dpr===1&&s.flags.every(x=>!x)&&s.sun===10.35&&s.weather===0);
   assert(s.visible&&s.offline&&s.ok&&s.checks&&s.pins&&!s.solver&&s.unselected);
   assert(s.parts===52211&&s.regions===10&&s.total===7784&&s.vehicles===5&&s.lifts===2&&s.bones===65&&s.clips===28);
 };
 await tick(40);snap.pre=await state();save('pre',snap.pre);console.log('PRE',JSON.stringify(snap.pre));check(snap.pre);
 const client=await ctx.newCDPSession(page);
 await client.send('Performance.enable',{timeDomain:'threadTicks'});
 const metrics=async()=>Object.fromEntries((await client.send('Performance.getMetrics')).metrics.filter(m=>['ThreadTime','RecalcStyleDuration','LayoutDuration','LayoutCount','RecalcStyleCount','ScriptDuration','TaskDuration'].includes(m.name)).map(m=>[m.name,m.value]));
 const windowFrames=async n=>page.evaluate(async n=>{
   const c=document.querySelector('#world'),next=()=>new Promise(requestAnimationFrame);
   await next();const first=c.__p0Frames55().at(-1),p0=[...c.c03ReadOnly.p];
   for(let i=0;i<n;i++)await next();
   const a=c.__p0Frames55(first.serial-1);
   return {a,p0,p1:[...c.c03ReadOnly.p]};
 },n);
 const native=async(label,n)=>{
  const begin=await metrics();const z=await windowFrames(n);const end=await metrics();save(label,{...z,begin,end});
  assert(z.a.length===n+1&&z.a.every((x,i)=>x.serial===z.a[0].serial+i&&x.draw>0&&x.tri>0&&x.pins&&x.raf>0&&x.frame>0&&!x.fallback));
  console.log(label,z.a[0].serial,z.a.at(-1).serial,'fps',+(n*1000/z.a.slice(1).reduce((s,x)=>s+x.raf,0)).toFixed(3));
 };
 await native('still',96);
 const photo=async name=>{const buf=await page.screenshot({type:'png',timeout:12000});writeFileSync(join(folder,name+'.png'),buf,{flag:'wx'});snap[name]=hash(buf);};
 await photo('spawn');
 await tick(6);
 await client.send('Profiler.enable');await client.send('Profiler.setSamplingInterval',{interval:500});
 await client.send('Profiler.start');const measured=await windowFrames(100);
 const {profile}=await client.send('Profiler.stop');await client.send('Profiler.disable');save('cpu',profile);save('sampled',measured);
 console.log('PROFILE',profile.samples?.length);
 const plan=await page.evaluate(observe);save('inventory',plan);console.log('SCENE',JSON.stringify(plan));
 await tick(6);
 const phase=async(label,n,kind='time')=>{
  const result=await page.evaluate(async({n,kind})=>window.__ws84.measure(n,kind),{n,kind});
  save(label,result);console.log(label,result.rows.length,result.timer,result.pending,JSON.stringify(result.rows[0]).slice(0,820));
 };
 await phase('passes',42);
 await phase('counts',9,'count');
 await phase('matrix',5,'matrix');
 const turn=async()=>{
   await page.mouse.move(820,340);await page.mouse.down({button:'right'});
   try{for(const offset of [65,130,195,130,65,0,-65,-130,-195,-130,-65,0]){await page.mouse.move(820+offset,340);await tick(2)}}finally{await page.mouse.up({button:'right'})}
 };
 const record=async(label,job)=>{
  await page.evaluate(()=>window.__ws84.start('count'));
  await job();
  const result=await page.evaluate(()=>window.__ws84.finish());
  save(label,result);console.log(label,result.rows.length,'moves',result.rows.reduce((s,f)=>s+f.native.cameraMoves,0));
 };
 await record('turn',turn);await tick(6);await photo('returned');
 await page.keyboard.down('Control');await page.keyboard.down('w');
 try{await record('walk',()=>tick(22))}finally{await page.keyboard.up('w');await page.keyboard.up('Control')}
 await tick(12);await photo('walked');await phase('walkedPasses',24);await phase('walkedCounts',6,'count');
 await page.evaluate(()=>window.__ws84.restore());
 await tick(6);snap.post=await state();check(snap.post);
 assert.deepEqual(errors,[]);snap.assetCount=seen.size;snap.errors=errors.length;
 assert(['index.html','liora.glb','scenery.glb'].every(k=>seen.has(k)));
 assert.equal(validate().length,100);
 snap.completed=true;
}finally{
 chromium.launchPersistentContext=orig;
 if(own)await own.close().catch(()=>{});
 process.stdin.pause();clearTimeout(limit);snap.interrupted=interrupted;snap.end=new Date().toISOString();save('run',snap);
 console.log('RELEASED',!!snap.completed,snap.interrupted,snap.end);
}
