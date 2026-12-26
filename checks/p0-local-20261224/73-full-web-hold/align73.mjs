// R8-73 HOLD. Compare existing offline builds. No code replacement, clock control or real saves.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write,mkdirSync,existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const HERE=dirname(fileURLToPath(import.meta.url));
const WEB={A:'809381dba46ef1643a5ef86352706da4e96d5b29323122f6156e4eb4979e592a',
 B:'80ab2cd8adcdf589d87e90eb47d1b5bea1ad46400072d5609b9a347330fd4922'};
const PLAY={A:'146eb26a0792e392f69900dc202acbcd9479891db1453f606d20ef9bfc30bdbf',
 B:'8c6060a5aac6e319e2a5328ba136422186c4c6fa023fd602624d3fac07b090d9'};
const ADAPTER='61927f40ff6de0e4d013aba00b76104370b7a3e0ce87b46e662d8fb7bdbaa43f';
const ORDER=['A1','B1','B2','A2'], buttons=['passenger','deploy','retract','sit','depart','stop'];
const entry='https://appassets.androidplatform.net/index.html';
const hash=x=>createHash('sha256').update(x).digest('hex'),json=f=>JSON.parse(read(f));
const save=(p,x)=>write(p,JSON.stringify(x)+'\n',{flag:'wx',mode:0o600});
const near=(a,b,eps=1e-5)=>assert(Number.isFinite(a)&&Math.abs(a-b)<=eps,'out of range: '+a+' vs '+b);
const sum=(a,k)=>a.reduce((n,r)=>n+r[k],0),round=x=>+x.toFixed(6);
function quantile(values,p){assert(values.length);return values.slice().sort((a,b)=>a-b)[Math.ceil(values.length*p)-1]}
function stats(a){
 const dist=k=>({p50:round(quantile(a.map(f=>f[k]),.5)),p95:round(quantile(a.map(f=>f[k]),.95)),mean:round(sum(a,k)/a.length)});
 return {frames:a.length,first:a[0].step-a[0].steps+1,last:a.at(-1).step,steps:sum(a,'steps'),
  cpuMs:dist('frame'),rafMs:dist('raf'),fps:round(1000*a.length/sum(a,'raf')),
  over100:a.filter(x=>x.raf>100).length,draw:sum(a,'draw'),tri:sum(a,'tri'),
  reads:sum(a,'reads'),trees:sum(a,'trees'),sim:round(sum(a,'sim')),rapier:round(sum(a,'rapier'))};
}
// (lo, hi] is immutable. No prorating a mixed frame, moving the window or picking the fastest runs.
export function windowStats(frames,anchor,lo,hi){
 const rows=frames.map(f=>({...f,step:f.step-anchor})),n=hi-lo;
 const cover=rows.filter(f=>f.step>lo&&f.step-f.steps<hi);
 const inner=cover.filter(f=>f.step-f.steps>=lo&&f.step<=hi);
 assert(cover.length&&inner.length&&cover[0].step-cover[0].steps<=lo&&cover.at(-1).step>=hi,'incomplete window');
 for(const [i,f] of cover.entries()){
  assert(Number.isInteger(f.step)&&Number.isInteger(f.steps)&&f.steps>=0&&f.steps<=6&&f.steps===f.solverCalls);
  if(i)assert(f.step-f.steps===cover[i-1].step&&f.serial===cover[i-1].serial+1,'frame gap');
  for(const k of ['reads','trees','sim','rapier','readMs','treeMs','frame','raf','draw','tri'])
   assert(Number.isFinite(f[k])&&f[k]>=0,k);
  assert(f.raf>0&&f.frame>0&&f.draw>0&&f.tri>0&&Number.isInteger(f.reads)&&Number.isInteger(f.trees));
 }
 const bounds=k=>[sum(inner,k),sum(cover,k)].map(v=>round(v/n));
 const exact=inner.length===cover.length;
 const contained=stats(inner),covering=stats(cover);
 // Each tick is assigned the actual full frame that executed it. Not a per-tick timing or a standard FPS.
 const byTick=cover.flatMap(f=>Array(Math.min(hi,f.step)-Math.max(lo,f.step-f.steps)).fill(f));
 assert.equal(byTick.length,n);
 const weighted=k=>[.5,.95].map(p=>round(quantile(byTick.map(f=>f[k]),p)));
 return {from:lo+1,to:hi,steps:n,exact,contained,covering,exactFrameStats:exact?contained:null,
  perStepBounds:Object.fromEntries(['reads','trees','readMs','treeMs','sim','rapier'].map(k=>[k,bounds(k)])),
  tickWeightedFrameP50P95:{cpu:weighted('frame'),raf:weighted('raf')}};
}
function hardware(x){
 assert(/RX\s*7700S.*D3D11/i.test(x.engine)&&!/swiftshader|software|warp/i.test(x.engine));
 assert.deepEqual(x.size,[1280,720,1280,720,1]);assert.deepEqual(x.settings,[1,false,false,false,false,10.35,0]);
 assert(x.offline&&x.visible&&x.context&&x.legacy===8&&x.copy&&x.pins&&x.vehicles===5&&x.lifts===2&&x.total===7784&&!x.trip72);
}
const phases={empty:[30,660],walk:[6,90],ride:[30,222],stop:[0,30]};
function audit(r,id){
 assert.equal(r.id,id);assert.equal(r.web,WEB[id[0]]);assert.equal(r.launcher,PLAY[id[0]]);
 assert(r.entry===entry&&r.fresh&&r.fixture===ADAPTER&&r.powerStart==='Online'&&r.powerEnd==='Online');
 assert(r.finished&&r.errors===0&&r.assets>0&&r.driver===hash(read(fileURLToPath(import.meta.url))));
 hardware(r.pre);hardware(r.post);assert.equal(r.pre.engine,r.post.engine);
 assert(r.pre.canCall&&r.pre.unselected&&r.pre.platform&&r.pre.active===106&&r.pre.receiver);
 assert.deepEqual(r.events.map(t=>t.name),buttons);
 const ev=Object.fromEntries(r.events.map(e=>[e.name,e]));
 for(const e of r.events)assert(e.trusted&&e.down&&e.at>=0&&e.start>=e.stamp&&e.end>=e.start&&e.next>=e.end&&e.nextStep>e.at);
 assert(ev.depart.before===21808&&ev.depart.after===21809&&ev.depart.active===7784);
 assert(r.arrival.permitted===691&&r.arrival.v===0&&r.arrival.phase==='docked'&&r.arrival.brake==='brake');
 near(r.arrival.s,18.73928984933547);
 assert(r.refused&&r.seatGuard&&r.moves.length===2&&r.moves.every(m=>m.ground&&m.cabin&&m.residualMm<135));
 const ticks=new Map(),fs=r.frames;
 assert(r.ticks[0].tick===ev.passenger.at+1&&fs[0].step<=ev.passenger.at&&fs.at(-1).step>=ev.stop.at+30);
 assert.deepEqual(r.moves.map(m=>m.target),['aisle','window']);
 for(let i=1;i<r.events.length;i++)assert(r.events[i].at>r.events[i-1].at);
 assert(!r.keys.some(e=>e.code.startsWith('Shift')));
 for(const [i,t] of r.ticks.entries()){
  assert(t.safe&&(!i||t.tick===r.ticks[i-1].tick+1),'guard or missing coach tick');
  assert(Number.isFinite(t.s)&&Number.isFinite(t.v)&&Number.isInteger(t.heads)&&Number.isInteger(t.shapes));
  if(t.tick>ev.depart.at)assert(t.lock&&!t.door&&!t.cap&&t.seat==='seated'&&t.point==='through'&&t.gap<.001);
  if(t.tick>ev.depart.at&&t.tick<=ev.stop.at)assert(t.phase==='outbound'&&!t.hold);
  if(t.tick>ev.stop.at)assert(t.phase==='hold'&&t.hold==='user-stop'&&t.v===0);
  ticks.set(t.tick,t);
 }
 for(const [i,f] of fs.entries()){
  assert(f.safe&&f.steps===f.solverCalls&&f.draw>0&&f.tri>0&&f.step===f.ownerSteps);
  if(i)assert(f.serial===fs[i-1].serial+1&&f.step===fs[i-1].step+f.steps&&f.totalTrees===fs[i-1].totalTrees+f.trees);
  if(f.step>ev.passenger.at)assert(ticks.has(f.step),'tick/frame mismatch');
  if(f.step<=ev.depart.at)assert(f.active===106&&!f.reason);
  if(f.step>ev.depart.at)assert(f.active===7784&&f.reason==='new-attachment'&&f.parts===21809);
 }
 const w=r.keys.find(e=>e.code==='KeyW'&&e.on),release=r.keys.find(e=>e.code==='KeyW'&&!e.on);
 assert(w&&release&&w.at>ev.deploy.at&&release.at-w.at>=90&&release.at<ev.retract.at);
 assert.deepEqual(r.keys.filter(e=>e.at>=w.at&&e.at<w.at+90).map(e=>[e.code,e.on]),[['ControlLeft',true],['KeyW',true]]);
 const anchor={empty:ev.passenger.at,walk:w.at,ride:ev.depart.at,stop:ev.stop.at};
 const out={id,windows:{},clicks:r.events.map(e=>({name:e.name,queueMs:round(e.start-e.stamp),
  handlerMs:round(e.end-e.start),clickToRAFms:round(e.next-e.stamp),step:e.at}))};
 const start=ticks.get(anchor.stop);
 assert(start.phase==='outbound'&&start.v>1&&anchor.stop-anchor.ride>=252);
 out.stopAt={step:anchor.stop-anchor.ride,metres:round(start.s-r.arrival.s),speed:round(start.v)};
 for(const [name,[lo,hi]] of Object.entries(phases)){
  const a=anchor[name],base=ticks.get(a+lo),end=ticks.get(a+hi);
  assert(base&&end);
  const path=[];
  for(let j=lo;j<=hi;j++){
   const t=ticks.get(a+j);assert(t);
   if(name==='empty')assert(t.phase==='calling'&&!t.door&&!t.hold);
   if(name==='walk')assert(t.phase==='docked'&&t.seat==='walk'&&t.door&&t.fixed&&!t.hold);
   if(name==='ride'||name==='stop'){
    assert(t.seat==='seated'&&t.lock&&!t.door&&!t.cap&&t.gap<.001&&t.point==='through');
    if(name==='ride')assert(t.phase==='outbound'&&!t.hold&&t.v>0);
    if(name==='stop'&&j>0){
     assert(t.phase==='hold'&&t.hold==='user-stop'&&t.v===0&&t.s===base.s);
     assert.deepEqual(t.body,base.body);
    }
   }
   path.push(name==='walk'?t.pos.map(v=>+v.toFixed(4)):[round(t.s-base.s),round(t.v),t.heads-base.heads,t.shapes-base.shapes,t.permitted-base.permitted]);
  }
  const z=out.windows[name]=windowStats(fs,a,lo,hi);
  z.travelM=round(name==='walk'?Math.hypot(end.pos[0]-base.pos[0],end.pos[2]-base.pos[2]):end.s-base.s);
  z.track=hash(JSON.stringify(path));z.heads=end.heads-base.heads;z.shapes=end.shapes-base.shapes;
  z.railChecksPerStep=[round(z.heads/z.steps),round(z.shapes/z.steps)];
  if(name==='empty'){near(z.travelM,18.63258);assert(z.heads===145356&&z.shapes===24226)}
  if(name==='walk')assert(z.travelM>1);
  if(name==='ride'){near(z.travelM,3.34901);assert(z.heads===27732&&z.shapes===4622)}
 }
 assert(ticks.get(anchor.ride+1).v>0&&ticks.get(anchor.stop+1).v===0);
 return out;
}
function summarize(runs){
 assert.equal(runs.length,4);
 const rows=runs.map((r,i)=>{
  assert.equal(r.browser,runs[0].browser);assert.equal(r.pre.engine,runs[0].pre.engine);
  assert.equal(r.fixedSet,runs[0].fixedSet);assert.equal(r.assets,runs[0].assets);
  return audit(r,ORDER[i]);
 });
 const comparisons=Object.keys(phases).map(name=>{
  const z=rows.map(r=>r.windows[name]);
  const sameRoute=z.every(x=>x.track===z[0].track)&&
   (name!=='stop'||rows.every(r=>JSON.stringify(r.stopAt)===JSON.stringify(rows[0].stopAt)));
  const sameFrames=sameRoute&&z.every(x=>x.exact);
  const weightedPairs=sameRoute?[[0,1],[3,2]].map(([a,b])=>{
   const A=z[a],B=z[b],delta=k=>B.tickWeightedFrameP50P95[k].map((v,i)=>round(v-A.tickWeightedFrameP50P95[k][i]));
   const range=k=>[0,1].map(i=>round(B.perStepBounds[k][i]-A.perStepBounds[k][1-i]));
   return {A:ORDER[a],B:ORDER[b],deltaTickWeightedRafP50P95:delta('raf'),deltaTickWeightedCpuP50P95:delta('cpu'),
    deltaReadsPerStep:range('reads'),deltaTreesPerStep:range('trees')};
  }):null;
  return {name,sameRoute,weightedPairs,exactFrameWindows:sameFrames,pairs:sameFrames?[[0,1],[3,2]].map(([a,b])=>{
   const A=z[a].contained,B=z[b].contained;
   return {A:ORDER[a],B:ORDER[b],deltaFps:round(B.fps-A.fps),deltaRafP95:round(B.rafMs.p95-A.rafMs.p95),
    deltaCpuP95:round(B.cpuMs.p95-A.cpuMs.p95),deltaReads:B.reads-A.reads,deltaTrees:B.trees-A.trees};
  }):null};
 });
 return {status:'HOLD',order:ORDER,rows,comparisons};
}

// Browser observers read existing counters. data-m02-coach is published once per fixed world tick.
function inspect(pairs){
 const c=document.querySelector('#world'),gl=c.getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info');
 const ui=k=>document.getElementById(k),s=c.__p0SealedRead(),g=c.__p0Guard53();
 const b=document.querySelector('[data-yard="passenger"]'),y=JSON.parse(c.dataset.m02UnifiedYard||'null');
 return {engine:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'',size:[innerWidth,innerHeight,c.width,c.height,devicePixelRatio],
  settings:[ui('quality').selectedIndex,...['adaptive','shake','flow','blur'].map(k=>ui(k).checked),+ui('sun').value,ui('weather').selectedIndex],
  offline:!navigator.onLine&&!navigator.serviceWorker?.controller,visible:!document.hidden,context:!gl.isContextLost(),
  legacy:pairs.filter(([k,v])=>localStorage.getItem(k)===v).length,copy:localStorage.length>pairs.length,
  pins:s.buffers.length===2&&s.buffers.every(Boolean),total:s.total,active:s.active,vehicles:g.vehicles,lifts:g.lifts,
  trip72:typeof c.__p0Trip72==='function',canCall:!!b&&!b.disabled&&!!b.getClientRects().length&&b.textContent==='召唤客车',
  unselected:!c.dataset.m02Coach,platform:!!y?.grounded&&c.c03ReadOnly.grounded,
  receiver:!!(y?.receiver?.closed&&y.receiver.bufferSolid&&!y.receiver.authority&&!y.routeGrant)};
}
function observe(){
 const c=document.querySelector('#world'),s=()=>c.__p0SealedRead(),q=()=>JSON.parse(c.dataset.m02Coach||'null');
 const next=()=>new Promise(done=>requestAnimationFrame(done)),events=[],frames=[],ticks=[],keys=[];
 const key=(code,on)=>window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true,cancelable:true}));
 const read=()=>({step:s().steps,ground:c.c03ReadOnly.grounded,cabin:q()?.coachFloor,deck:q()?.deck});
 const qa=window.__station69QA={read,next,key,events,frames,ticks,keys};
 let serial=c.__p0Frames55().at(-1).serial,trees=s().fullIndexes;
 const add=value=>{
  if(!value)return;
  const t=JSON.parse(value);
  if(ticks.at(-1)?.tick===t.tick)return;
  if(ticks.length>=6000)throw Error('tick limit');
  ticks.push({tick:t.tick,s:t.s,v:t.v,body:t.body,pos:t.player,heads:t.travel.headChecks,shapes:t.travel.shapeChecks,
   permitted:t.permitted,phase:t.phase,hold:t.hold,seat:t.seat.phase,cap:t.seat.capsule,lock:t.lock,door:t.door,
   fixed:t.fixed,gap:t.peakGap,point:t.point,safe:t.same&&t.receiver&&!t.donor&&t.shaft===null&&
   t.id==='m02.ridge-tide.exchange.car.passenger'&&(!t.hold||t.hold==='user-stop'&&t.phase==='hold'&&t.v===0)});
 };
 const observer=new MutationObserver(records=>{for(const m of records)add(m.oldValue);add(c.dataset.m02Coach)});
 observer.observe(c,{attributes:true,attributeOldValue:true,attributeFilter:['data-m02-coach']});
 function capture(){
  const f=c.__p0Frames55(serial).at(-1);
  if(f){
   const z=s(),g=c.__p0Guard53(),p=c.c03ReadOnly;
   frames.push({serial:f.serial,step:z.steps,ownerSteps:f.ownerSteps,steps:f.steps,solverCalls:f.solverCalls,
    frame:f.frame,raf:f.raf,sim:f.sim,rapier:f.rapier,readMs:f.readMs,treeMs:f.queryStep+f.queryOther,reads:f.reads,
    trees:z.fullIndexes-trees,totalTrees:z.fullIndexes,draw:f.draw,tri:f.tri,active:z.active,reason:z.fallback,parts:p.colliders,
    safe:f.serial===serial+1&&z.buffers.length===2&&z.buffers.every(Boolean)&&z.total===7784&&g.vehicles===5&&g.lifts===2&&
     !document.hidden&&p.bodies===1414&&!c.__p0Trip72&&document.querySelector('#quality').selectedIndex===1});
   serial=f.serial;trees=z.fullIndexes;
  }
  if(!qa.done&&frames.length<2400)requestAnimationFrame(capture);
 }
 requestAnimationFrame(capture);
 for(const type of ['keydown','keyup'])window.addEventListener(type,e=>keys.push({code:e.code,on:type==='keydown',at:s().steps}),true);
 let down;
 const button=e=>e.target.closest('button[data-yard]')?.dataset.yard;
 document.addEventListener('pointerdown',e=>{down=e.isTrusted&&button(e)},true);
 document.addEventListener('click',e=>{
  const name=button(e);if(!name)return;
  const t={name,trusted:e.isTrusted,down:down===name,stamp:e.timeStamp,start:performance.now(),at:s().steps,before:c.c03ReadOnly.colliders};
  events.push(t);down=null;
  requestAnimationFrame(()=>{t.next=performance.now();t.nextStep=s().steps});
 },true);
 document.addEventListener('click',e=>{
  if(!button(e))return;
  const t=events.at(-1);t.end=performance.now();t.after=c.c03ReadOnly.colliders;t.active=s().active;
 });
 qa.finish=()=>{observer.disconnect();qa.done=true;return {events,frames,ticks,keys}};
}
async function inputs(rx,rootB=HERE){
 const adapter=join(rx,'adapter.local.mjs');
 assert.equal(hash(read(adapter)),ADAPTER,'original 69 adapter required');
 const api=await import(pathToFileURL(adapter)),pairs=api.fromNative(join(rx,'transfer','private.json'));
 assert.equal(pairs.length,8);
 const roots={A:join(rx,'WindStars-R8-69'),B:rootB},hosts={};let fixed;
 for(const arm of ['A','B']){
  const file=join(roots[arm],'play.mjs');assert.equal(hash(read(file)),PLAY[arm],'wrong launcher '+arm);
  const h=await import(pathToFileURL(file));assert.equal(h.expected,WEB[arm]);assert.equal(h.entry,entry);
  const list=h.validate(),assets=list.filter(x=>!x.name.startsWith('assets/')&&x.name!=='index.html');
  assert.equal(assets.length,70);assert.equal(hash(JSON.stringify(list)),WEB[arm]);
  if(fixed)assert.deepEqual(fixed,assets);else fixed=assets;
  hosts[arm]={h,file};
 }
 return {hosts,pairs,api};
}
function power(){
 return execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',
  'Add-Type -AssemblyName System.Windows.Forms; [System.Windows.Forms.SystemInformation]::PowerStatus.PowerLineStatus.ToString()'],
  {encoding:'utf8',windowsHide:true,timeout:10000}).trim();
}
async function drive({hosts,api,pairs},id,out,browser,smoke=false){
 const arm=id[0],{h,file}=hosts[arm],dir=join(out,id);
 const args=['--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-audio-output'];
 if(smoke)args.push('--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage');
 else {assert.equal(process.platform,'win32');assert.equal(power(),'Online');args.push('--use-gl=angle','--use-angle=d3d11')}
 mkdirSync(dir,{mode:0o700});
 const {chromium}=createRequire(file)('./runtime/index.js'),launch=chromium.launchPersistentContext;
 let ctx,page,errors,fresh,seen,record;
 try{
  chromium.launchPersistentContext=async function(...a){
   ctx=await launch.apply(this,a);await api.inject(ctx,h,pairs);return ctx;
  };
  try{
   ({page,ctx,errors,fresh,seen}=await h.openWorld({test:{directory:dir,browser,viewport:{width:1280,height:720},args}}));
  }finally{chromium.launchPersistentContext=launch}
  assert(fresh&&page.url()===entry&&!errors.length);
  const progress=async(n)=>page.evaluate(async n=>{while(n-->0)await new Promise(r=>requestAnimationFrame(r))},n);
  await page.evaluate(()=>{
   const b=k=>document.getElementById(k),q=b('quality');
   if(q.selectedIndex!==0)throw Error('wrong input');
   b('settings').click();if(!document.querySelector('dialog').open)throw Error('settings unavailable');
   q.selectedIndex=1;q.dispatchEvent(new Event('change',{bubbles:true}));b('close').click();
  });
  await progress(smoke?6:30);
  const pre=await page.evaluate(inspect,pairs);
  assert(pre.canCall&&pre.unselected&&pre.platform&&pre.receiver&&pre.offline&&pre.legacy===8&&pre.copy&&pre.pins&&pre.active===106);
  assert.deepEqual(pre.size,[1280,720,1280,720,1]);assert.deepEqual(pre.settings,[1,false,false,false,false,10.35,0]);
  if(!smoke)hardware(pre);
  await page.evaluate(observe);
  const press=name=>page.locator('#m02-unified-yard-controls button[data-yard="'+name+'"]').click({timeout:45000});
  const until=async(phase,min=0)=>page.evaluate(async({phase,min})=>{
   const qa=window.__station69QA;
   for(let i=0;i<1300;i++){
    await qa.next();
    const t=JSON.parse(document.querySelector('#world').dataset.m02Coach||'null');
    if(t?.hold&&phase!=='hold'||qa.frames.length>=2399||qa.frames.at(-1)?.safe===false)throw Error('guard '+phase);
    if(t&&(t.phase===phase||t.seat.phase===phase||phase==='open'&&t.door&&t.fixed)&&
      t.tick-qa.events.at(-1).at>=min)return {tick:t.tick,phase:t.phase,seat:t.seat.phase,blocked:t.blocked,
       permitted:t.permitted,v:t.v,s:t.s,brake:t.brake,door:t.door,lock:t.lock,queue:t.queued,cap:t.seat.capsule};
   }
   throw Error('timeout '+phase);
  },{phase,min});
  await progress(smoke?1:8);await press('passenger');
  if(smoke){
   await until('calling',6);await progress(1);
   const trace=await page.evaluate(()=>window.__station69QA.finish()),e=trace.events[0];
   assert(e.down&&e.trusted&&e.next>=e.end&&e.end>=e.start&&e.start>=e.stamp);
   assert(trace.ticks.length>=6&&trace.ticks.every((t,i)=>t.safe&&t.tick===e.at+i+1));
   assert(trace.frames.every(f=>f.safe&&f.steps===f.solverCalls&&f.step===f.ownerSteps));
   assert.deepEqual(errors,[]);assert(['liora.glb','scenery.glb','index.html'].every(k=>seen.has(k)));
   return {kind:'SMOKE ONLY',pre,web:h.expected,assets:seen.size,frames:trace.frames.length,ticks:trace.ticks.length,
    click:e.name,trusted:e.trusted,errors:errors.length,browser:ctx.browser().version()};
  }
  const arrival=await until('docked');assert(arrival.permitted===691&&arrival.v===0);
  await progress(10);await press('deploy');const opened=await until('open');await progress(16);
  const moves=[await api.movement(page,'aisle')];assert(moves[0].cabin);
  await press('retract');const refused=await until('docked',1);
  assert(refused.door&&refused.blocked===opened.blocked+1);
  moves.push(await api.movement(page,'window'));assert(moves[1].cabin);
  await press('sit');await until('seated');
  await page.evaluate(async()=>{
   const {key,next}=window.__station69QA;
   for(const k of ['KeyQ','KeyR','Space']){key(k,true);key(k,false)}await next();
  });
  const held=await until('seated');assert(!held.cap&&!held.queue&&held.door);
  await progress(20);await press('depart');
  const underway=await until('outbound',252);
  assert(underway.lock&&!underway.door&&underway.v>1&&underway.s-arrival.s>=4);
  await press('stop');await until('hold',36);await progress(2);
  const post=await page.evaluate(inspect,pairs);hardware(post);
  const trace=await page.evaluate(()=>window.__station69QA.finish());
  assert.deepEqual(errors,[]);assert(['liora.glb','scenery.glb','index.html'].every(k=>seen.has(k)));
  record={id,driver:hash(read(fileURLToPath(import.meta.url))),web:h.expected,launcher:hash(read(file)),
   fixture:ADAPTER,fresh,entry:page.url(),browser:ctx.browser().version(),pre,post,arrival,moves,
   refused:refused.door&&refused.blocked===opened.blocked+1,seatGuard:held.seat==='seated'&&!held.cap&&!held.queue,
   powerStart:'Online',assets:seen.size,fixedSet:hash(JSON.stringify([...seen].filter(k=>!k.startsWith('assets/')).sort())),
   errors:errors.length,...trace};
 }finally{if(ctx)await ctx.close()}
 h.validate();
 record.powerEnd=power();record.finished=true;
 save(join(out,id+'.json'),record);audit(record,id);console.log(id,'checked and closed');
}

function offline(){
 const f=Array.from({length:38},(_,i)=>({serial:i+1,step:6*i+6,steps:6,solverCalls:6,
  draw:300,tri:1000,reads:60,trees:6,sim:30,rapier:12,readMs:5,treeMs:3,frame:i+1,raf:i+2}));
 const z=windowStats(f,0,30,222);assert(z.exact&&z.contained.frames===32&&z.contained.steps===192);
 assert.deepEqual(z.perStepBounds.reads,[10,10]);assert.deepEqual(z.perStepBounds.trees,[1,1]);
 assert.equal(z.contained.rafMs.p50,22);assert.equal(z.contained.rafMs.p95,37);
 for(const anchor of [1,2,3,4,5]){
  const mixed=windowStats(f,anchor,30,222);
  assert(!mixed.exact&&!mixed.exactFrameStats&&mixed.contained.frames===31&&mixed.covering.frames===33);
  assert.deepEqual(mixed.perStepBounds.reads,[9.6875,10.3125]);
 }
 for(const bad of [a=>a.splice(11,1),a=>a[7].solverCalls--,a=>a[9].step++,a=>a[23].reads=-1,
  a=>a[15].raf=0,a=>a.splice(35),a=>a[26].trees=NaN,a=>a[20].serial++]){
  const a=structuredClone(f);bad(a);assert.throws(()=>windowStats(a,0,30,222));
 }
 console.log('HOLD. Window arithmetic, five phase offsets and eight negative controls verified.');
}
// Optional offline cross-check of the previous partial-build archive. Never accepted as a new run.
function prior(file){
 const bytes=read(file);
 assert.equal(hash(bytes),'a71d841eca9ecac69fbcf006f50a231aa4858ab9dee7876d7c123ab9ad87c724');
 const d=JSON.parse(bytes);assert.notEqual(d.proof.build,WEB.B);
 const samples=[];
 for(const r of d.runs){
  const decode=row=>Object.fromEntries(d.columns.map((k,i)=>[k,row[i]]));
  let prev=decode(r.previous);
  const rows=[...r.samples,r.next].map(x=>{
   const f=decode(x);f.trees=f.fullIndexes-prev.fullIndexes;f.treeMs=f.queryStep+f.queryOther;prev=f;return f;
  });
  const win=windowStats(rows,r.departureAt,30,222);
  assert.equal(win.exact,r.id[0]==='a');
  for(const [key,block] of [['inner',win.contained],['outer',win.covering]]){
   const ref=r.window.commonBounds[key];assert.equal(block.frames,ref.n);assert.equal(block.reads,ref.reads);
   near(block.sim/192,ref.simPer192);near(block.rapier/192,ref.rapierPer192);
  }
  samples.push({id:r.id,exact:win.exact,reads:[win.contained.reads,win.covering.reads],rows:rows.slice(0,32)});
 }
 for(const arm of ['a','b']){
  const a=samples.filter(r=>r.id.startsWith(arm)).flatMap(r=>r.rows),s=stats(a);
  near(s.fps,arm==='a'?2.93:3.92,.005);near(s.rafMs.p95,arm==='a'?517.2:333.2,.05);
  console.log('Historical partial comparison only',arm,s.fps,s.rafMs.p95);
 }
 console.log(samples.map(({id,exact,reads})=>({id,exact,reads})));
}
async function main(){
 const [cmd,...args]=process.argv.slice(2),paths=args.map(x=>resolve(x));
 if(cmd==='--selftest'&&paths.length<=1){offline();if(paths[0])prior(paths[0]);return}
 if(cmd==='--review'&&paths.length===1){
  const result=summarize(ORDER.map(k=>json(join(paths[0],k+'.json'))));
  if(existsSync(join(paths[0],'summary.json')))assert.deepEqual(result,json(join(paths[0],'summary.json')));
  console.log(JSON.stringify(result,null,2));return;
 }
 if(cmd==='--check'&&paths.length===1){await inputs(paths[0]);console.log('HOLD. Full 69, full 73, two launchers, runtime, 70 fixed assets and synthetic input verified.');return}
 if(cmd==='--smoke'&&paths.length===3){
  assert.equal(process.platform,'linux');const env=await inputs(paths[0]);mkdirSync(paths[1],{mode:0o700});
  console.log(JSON.stringify(await drive(env,'B-smoke',paths[1],paths[2],true)));return;
 }
 assert(cmd==='--run'&&paths.length===2,'--check RX69 | --run RX69 NEW | --review RUN | --selftest [OLD_RAW]');
 assert.equal(process.platform,'win32');assert(['22','24'].includes(process.versions.node.split('.')[0]));
 const env=await inputs(paths[0]),out=paths[1];
 const edge=[process.env['ProgramFiles(x86)'],process.env.ProgramFiles].filter(Boolean)
  .map(p=>join(p,'Microsoft','Edge','Application','msedge.exe')).find(f=>existsSync(f));
 assert(edge&&power()==='Online','Edge and AC power required');
 assert(!existsSync(out),'use a new, private output directory');
 for(let p=out;;p=dirname(p)){assert(!existsSync(join(p,'.git')),'keep private traces outside git');if(p===dirname(p))break}
 mkdirSync(out,{mode:0o700});
 for(const id of ORDER)await drive(env,id,out,edge);
 const result=summarize(ORDER.map(k=>json(join(out,k+'.json'))));
 save(join(out,'summary.json'),result);console.log('HOLD',result.comparisons);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)
 main().catch(e=>{console.error('HOLD',e.message);process.exitCode=1});
