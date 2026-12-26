// Usage: node pair.mjs BASE65 PRIVATE_INPUT 65|69 1|2 TAG [depart]
// Host and input files are external. No browser service, game code edit or state write outside a fresh test profile.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write,mkdirSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import os from 'node:os';
import {execFileSync} from 'node:child_process';
import {fromNative,inject,movement} from './adapter.local.mjs';
import {watch,inspect} from './monitor.mjs';
const [path65,fixture,v,q,tag,variant='station']=process.argv.slice(2),quality=+q;
assert(['65','69'].includes(v)&&[1,2].includes(quality)&&/^[a-z0-9-]{2,22}$/.test(tag)&&['station','depart'].includes(variant));
const base=resolve(path65),folder=resolve(tag),root=join(v==='65'?base:process.cwd(),'WindStars-R8-'+v);
const sha=b=>createHash('sha256').update(b).digest('hex');
const pin=(p,digest)=>assert.equal(sha(read(p)),digest);
pin(join(base,'hostAB.mjs'),'4b99cd5c5866087a75cc1a8172c2a04c8763973966d6bc0a5075beb113887cb0');
const {host:system,safety,viewport}=await import(pathToFileURL(join(base,'hostAB.mjs')));
const launcher=join(root,'play.mjs'),proof=JSON.parse(read('package-proof.json'));
const launcherSHA=v==='65'?'78b9ad4ab19c476942c7f3f77e6e0d4daf6fa5ff7978bb62a35db7ace4f185be':proof.launcherSHA;
pin(launcher,launcherSHA);
const host=await import(pathToFileURL(launcher));
assert.equal(host.expected,v==='65'?'d310977ee054925ca7608f2a5bbb91c2ad0ceac30c3ae60be991dc331221b406':proof.build);
host.validate();
const fixtures=fromNative(fixture);
const {chromium}=createRequire(launcher)('./runtime/index.js'),orig=chromium.launchPersistentContext;
const args=['--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-audio-output'];
const browser='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const power=()=>execFileSync('powershell.exe',['-NoProfile','-Command','Add-Type -AssemblyName System.Windows.Forms; [System.Windows.Forms.SystemInformation]::PowerStatus.PowerLineStatus.ToString()'],{encoding:'utf8',windowsHide:true}).trim();
safety();assert(!existsSync(folder));assert.equal(power(),'Online');mkdirSync(folder);
const data={tag,version:+v,quality,variant,web:host.expected,launcherSHA,entry:host.entry,viewport,fixtureMatch:true,
  cpu:os.cpus()[0].model,profile:'isolated',powerStart:'Online',start:system(),marks:[],moves:[],stages:{},driver:sha(read('pair.mjs')),observer:sha(read('monitor.mjs'))};
const output=(k,x)=>write(join(folder,k+'.json'),JSON.stringify(x)+'\n',{flag:'wx'});
chromium.launchPersistentContext=async function(...a){
 const ctx=await orig.apply(this,a);await inject(ctx,host,fixtures);return ctx;
};
console.log(tag,'loading',data.start.utc);
const {page,ctx,seen,errors,fresh}=await host.openWorld({test:{directory:folder,browser,viewport,args}});
chromium.launchPersistentContext=orig;
try{
 data.browser=ctx.browser().version();data.fresh=fresh;assert.equal(data.browser,'159.0.4402.78');
 assert(fresh&&page.url()===host.entry);assert.deepEqual(errors,[]);
 await page.evaluate(async quality=>{
   const ui=k=>document.querySelector('#'+k),next=()=>new Promise(r=>requestAnimationFrame(r));
   if(ui('quality').selectedIndex!==0)throw Error('input quality');
   ui('settings').click();if(!document.querySelector('dialog').open)throw Error('menu unavailable');
   ui('quality').selectedIndex=quality;ui('quality').dispatchEvent(new Event('change',{bubbles:true}));
   ui('close').click();
   for(let i=0;i<30;i++)await next();
 },quality);
 const pre=data.pre=await page.evaluate(inspect,fixtures);
 console.log('pre',JSON.stringify(pre));
 assert(pre.offline&&pre.visible&&pre.context&&pre.canCall&&pre.unselected&&pre.ground&&pre.platform&&pre.receiver&&pre.copy&&pre.legacy===8);
 assert(pre.quality===quality&&!pre.adaptive&&!pre.shake&&!pre.flow&&!pre.blur&&pre.dpr===1&&pre.sun===10.35&&pre.weather===0);
 assert.deepEqual(pre.size,[1280,720]);assert.deepEqual(pre.viewport,pre.size);
 assert(/RX\s*7700S.*D3D11/.test(pre.engine)&&!/swiftshader|software/i.test(pre.engine));
 assert(pre.pins&&pre.native&&pre.total===7784&&pre.active===106&&pre.owners===3&&pre.parts===52211&&pre.regions===10&&pre.clips===28&&pre.bones===65&&pre.vehicles===5&&pre.lifts===2);
 await page.evaluate(watch);
 const mark=async (label,wait='')=>{
   const state=await page.evaluate(async wait=>{
     const qa=window.__station69QA;
     for(let n=0;n<(wait==='docked'?1250:120);n++){
       await qa.next();const s=qa.read();
       if(!wait||wait==='opened'&&s.door&&s.fixedBody||wait==='closed'&&!s.door&&!s.fixedBody||
          wait==='walk'&&s.seat==='walk'&&s.capsule&&s.ground||s.seat===wait||s.phase===wait)return s;
       if(qa.limit||s.phase==='hold')break;
     }
     throw Error('timeout '+wait+' '+JSON.stringify(qa.read()));
   },wait);
   data.marks.push({label,...state});
   console.log('mark',label,state.serial,state.step,state.phase,state.seat,state.active,state.parts,state.reason,state.blocked);
   assert(state.pinned&&state.solverCalls===state.steps,label);
   if(!state.reason)assert.equal(state.bypass,0);
   return state;
 };
 const press=async(name,label=name)=>{
   const b=page.locator('#m02-unified-yard-controls button[data-yard="'+name+'"]');
   await b.waitFor({state:'visible',timeout:15000});
   await page.evaluate(arg=>window.__station69QA.arm(arg),{name,label});
   await b.click({timeout:30000});
 };
 const section=async(label,n,warm=10)=>{
   const result=await page.evaluate(async({label,n,warm})=>{
     const qa=window.__station69QA;
     qa.segment=label+'-lead';for(let j=0;j<warm;j++)await qa.next();
     const a=qa.read();qa.segment=label;
     for(let j=0;j<n;j++)await qa.next();
     const b=qa.read();qa.segment=label+'-end';
     const frames=qa.samples.filter(s=>s.serial>a.serial&&s.serial<=b.serial);
     const times=frames.map(s=>s.raf).sort((a,b)=>a-b);
     return {from:a.serial+1,to:b.serial,n:times.length,fps:1000*times.length/times.reduce((s,x)=>s+x,0),
       p95:times[Math.ceil(times.length*.95)-1],max:times.at(-1),active:b.active,parts:b.parts,stepDelta:b.step-a.step,indexDelta:b.fullIndexes-a.fullIndexes};
   },{label,n,warm});
   data.stages[label]=result;console.log('segment',label,JSON.stringify(result));assert.equal(result.n,n);
 };
 const walk=async target=>{
   await page.evaluate(t=>{window.__station69QA.segment=t},target);
   const move=await movement(page,target);data.moves.push(move);console.log('walk',JSON.stringify(move));
   assert(move.ground&&move.residualMm<135&&move.displacementMm>150,target);
   return mark(target);
 };
 const depart=variant==='depart';
 await section('platform',depart?6:32,2);
 await press('passenger');const arrived=await mark('arrived','docked');
 assert(arrived.zone==='platform'&&arrived.brake==='brake'&&arrived.speed===0&&arrived.legs===1);
 await section('docked',depart?6:32,4);
 await press('deploy');const opened=await mark('opened','opened');
 await page.evaluate(async()=>{const qa=window.__station69QA;await qa.next();await qa.next()});
 console.log('TIMING',JSON.stringify(await page.evaluate(()=>window.__station69QA.events)));
 assert(opened.door&&opened.fixedBody&&opened.bodies===arrived.bodies);
 await section('open',depart?6:96);
 const aisle=await walk('aisle');assert(aisle.cabin);
 await press('retract','inside-refused');const inside=await mark('inside-refused');assert(inside.door&&inside.blocked===aisle.blocked+1);
 const near=await walk('window');assert(near.cabin);
 await press('sit');const seated=await mark('seated','seated');assert(!seated.capsule&&seated.door);
 await page.evaluate(async()=>{const {key,next}=window.__station69QA;for(const k of ['KeyQ','KeyR','Space']){key(k,true);key(k,false)}await next()});
 const held=await mark('seated-guard');assert(held.seat==='seated'&&!held.queue&&!held.capsule);
 await section('seated',depart?10:96);
 if(depart){
   await press('depart');const moving=await mark('outbound','outbound');
   await section('outbound',32,0);await mark('short-trip');assert(moving.lock&&moving.seat==='seated');
 }else{
   await press('stand');const stand=await mark('stood','walk');assert(stand.ground&&stand.cabin);
   await walk('doorway');const edge=await walk('plate');assert(edge.deck&&!edge.cabin);
   await press('retract','plate-refused');const denied=await mark('plate-refused');assert(denied.door&&denied.blocked===edge.blocked+1);
   const safe=await walk('safe');assert(safe.deck&&!safe.cabin);
   await press('retract');const closed=await mark('retracted','closed');assert(!closed.door&&closed.bodies===arrived.bodies);
   await section('closed',24,5);
 }
 data.post=await page.evaluate(inspect,fixtures);assert.equal(data.post.legacy,8);
 assert(['liora.glb','scenery.glb','index.html'].every(k=>seen.has(k)));assert.deepEqual(errors,[]);
 data.completed=true;
}finally{
 try{
  const trace=await page.evaluate(()=>{const qa=window.__station69QA;if(!qa)return null;qa.done=true;return {samples:qa.samples,events:qa.events,keys:qa.keys,limit:!!qa.limit}});
  if(trace)output('trace',trace);
  data.assets=seen.size;data.assetSet=sha(JSON.stringify([...seen].filter(k=>!k.startsWith('assets/')).sort()));
  data.errorCount=errors.length;data.end=system();
 }finally{
   await ctx.close();data.powerEnd=power();output('run',data);console.log(tag,'released',data.completed||false,data.end?.utc);
 }
}
