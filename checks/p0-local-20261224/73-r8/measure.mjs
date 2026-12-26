// Privately verify full records, export only counts, digests, intervals and evidence.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {join,resolve} from 'node:path';
import {createHash} from 'node:crypto';
process.umask(0o077);
const [mode,dir,target]=process.argv.slice(2);
assert(target&&['native','web','diagnostics','profile'].includes(mode));
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const get=(n,f='private.json')=>JSON.parse(read(join(dir,n,f)));
const row=x=>[x.tick,x.position,x.body72,x.v,x.dist,x.phase,x.permitted,x.clock,x.point,x.seat,x.door,x.lock,x.cap,x.fixed,x.gap,x.ls,x.heads,x.shapes,x.parts,x.action,x.animation,x.ground,x.health];
const sum=(a,k)=>a.reduce((s,x)=>s+x[k],0);
const quant=(a,p)=>a.slice().sort((x,y)=>x-y)[Math.ceil(a.length*p)-1];
const fix=x=>{assert(Number.isFinite(x));return +x.toFixed(5)};
const source={A:'87aa56313129457671257ca308a2fafa9a08ff3c3e49364aa21604533746c82f',B:'57d0df8b382fd91d1f3c0f9acc57aecb936112ea86f9ec3c389cb439bdce0ecc',C:'5b50d374229e6d23d575259174f55923f08475d41dab4e7e24e730e3a8e3b1d1'};
const world69='809381dba46ef1643a5ef86352706da4e96d5b29323122f6156e4eb4979e592a',world73='80ab2cd8adcdf589d87e90eb47d1b5bea1ad46400072d5609b9a347330fd4922';
const status='HOLD',ft='new-attachment';
const data={mode,status};
function verify(r,arm){
 assert.equal(r.source,source[arm]);assert.equal(r.state,'PASS_RIDE');
 assert.equal(r.end72.legacy,8);assert.equal(r.ticks,r.path.worldSteps);
 assert.equal(r.ticks,r.solver.steps);assert(r.path.noRescueWarp);
 assert.deepEqual(r.bootstrap.buffers,[true,true]);
 assert(r.guards.guard.vehicles===5&&r.guards.guard.lifts===2&&r.guards.guard.bodies===1414&&r.guards.guard.owned===7784);
 assert(r.audit67.penetrations===0&&r.audit67.ungrounded===0);
 assert.equal(r.samples.length,r.ticks);
 assert(r.samples.every((x,i)=>x.tick===i+1&&x.solves===1&&x.health===100&&(!x.lock||
   x.seat==='seated'&&!x.cap&&!x.fixed&&!x.door&&!x.gap&&!x.controls&&x.point==='through'&&x.parts===21809&&x.v>=0&&x.v<=1.18)));
}
function summary(a){
 const mean=k=>fix(sum(a,k)/a.length),p95=k=>fix(quant(a.map(x=>x[k]),.95));
 return {steps:a.length,reads:sum(a,'reads'),solves:sum(a,'solves'),trees:sum(a,'trees'),
  sim:mean('sim'),p50:fix(quant(a.map(x=>x.sim),.5)),p95:p95('sim'),query:mean('query'),query95:p95('query'),
  rapier:mean('solve'),rapier95:p95('solve'),tree:mean('tree'),wrapper:mean('index'),
  max:fix(Math.max(...a.map(x=>x.sim))),over100:a.filter(x=>x.sim>100).length};
}
if(mode==='native'){
 data.scope='Native fixed steps, simulated DOM, original 69 and 69 + east read only. Durations in ms, nested timers. Pooled quantiles use nearest rank.';
 data.columns=['simUs','queryUs','solveUs','treeUs','reads','trees'];
 data.windows={recall:[717,1346],launch:[1645,1645],steady:[1675,1866],outbound:[1645,1902],brake:[1903,1932]};
 data.on=get('on','verification.json');data.inverse=get('off','verification.json');
 assert(data.on.on73&&!data.on.on72&&data.on.manifest.sha256===world73&&data.on.buildSource===source.B&&data.on.sameFixed===70);
 assert(!data.inverse.on73&&!data.inverse.on72&&data.inverse.manifest.sha256===world69&&data.inverse.sameWebBytesByName===100);
 data.launcher=get('stage','package-proof.json');
 const anchor=get('A1');
 const baseline=anchor.samples.map(row),all={A:[],B:[]};
 const run=(id,i)=>{
  const r=get(id),a=r.samples,arm=id[0];verify(r,arm);assert.equal(r.ticks,1932);
  assert.equal(r.state67,'4529f8d2103c8f1be0a03e1aebd67abe8be1ffee952c91e68f04bd7147ecb2a1');
  assert.deepEqual(a.map(row),baseline);assert.deepEqual(r.audit67,anchor.audit67);
  assert.deepEqual(r.guards.local.why,anchor.guards.local.why);
  assert(a.every((x,j)=>x.full===anchor.samples[j].full&&x.active===anchor.samples[j].active&&
    x.fallback===anchor.samples[j].fallback&&x.trees===anchor.samples[j].trees&&
    (arm==='B'&&j>=1644&&j<1902?x.reads<anchor.samples[j].reads:x.reads===anchor.samples[j].reads)));
  assert(a.slice(686,1377).every(x=>x.phase==='calling'&&x.active===106&&!x.fallback&&!x.lock));
  assert.equal(a[1377].dist,18.73928984933547);
  assert(a[1643].parts===21808&&a[1643].fixed&&a[1643].door&&r.buttons[0].delta===1);
  assert(r.firstFallback.tick===1645&&r.firstFallback.why===ft);
  assert(a.slice(1644,1902).every(x=>x.phase==='outbound'&&x.lock&&x.active===7784&&x.fallback===ft));
  assert(a.slice(1902).every(x=>x.phase==='hold'&&x.lock&&x.v===0&&x.dist===a[1901].dist&&x.active===7784));
  assert.deepEqual(a[1902].body72,a[1901].body72);
  assert(r.end72.hold==='user-stop'&&r.end72.brake==='brake'&&r.end72.travel.lastFault==='unlocked');
  const stages=Object.fromEntries(Object.entries(data.windows).map(([k,[lo,hi]])=>[k,summary(a.slice(lo-1,hi))]));
  assert(stages.steady.trees===192&&stages.recall.trees===630);
  const checks={heads:a[1865].heads-a[1673].heads,body:a[1865].shapes-a[1673].shapes};
  assert.deepEqual(checks,{heads:27732,body:4622});
  all[arm].push(a);
  return {id,source:r.source,driver:r.test,state:r.state67,route:hash(a.map(row)),ticks:r.ticks,keys:r.end72.legacy,checks,
    activeBefore:a[1643].active,activeAfter:a[1644].active,doorAttachments:a[1644].parts-a[1643].parts,reason:r.firstFallback.why,
    buffers:r.bootstrap.buffers,peakSeatGap:Math.max(...a.slice(1644).map(x=>x.gap)),gateChecks:a.filter(x=>x.lock).length,
    contactChecks:r.audit67.checks,penetrations:r.audit67.penetrations,contactDigest:r.audit67.pairHash,why:r.guards.local.why,
    button:r.buttons.map(b=>({name:b.name,tick:b.at,ms:fix(b.handler),active:b.active,builds:b.trees})),
    outboundM:fix(a[1901].dist-a[1643].dist),speedBefore:a[1901].v,firstStopMs:fix(a[1902].sim),
    firstStopV:a[1902].v,stopDelta:fix(a[1902].dist-a[1901].dist),hold:r.end72.hold,
    ...stages,series:a.slice(1674,1866).map(x=>[...['sim','query','solve','tree'].map(k=>Math.round(x[k]*1000)),x.reads,x.trees])};
 };
 data.runs=['A1','B1','B2','A2'].map(run);
 data.pooled=Object.fromEntries(Object.entries(all).map(([arm,rows])=>[arm,Object.fromEntries(Object.entries(data.windows)
  .map(([k,[lo,hi]])=>[k,summary(rows.flatMap(a=>a.slice(lo-1,hi)))]))]));
 data.critical='The empty call is a negative control. This change does not reduce tree rebuilds or avoid 69 full fallback.';
}
if(mode==='profile'){
 const lines=read(join(dir,'probe/log'),'utf8').split('\n').filter(x=>x.startsWith('PROFILE '));
 data.scope='Selected 69 ticks. Instrumented caller stack attribution only. Timers nest and include diagnostic overhead.';
 data.frames=lines.map(line=>{
   const [,tick,s]=/^PROFILE (\d+) (.*)$/.exec(line),calls=JSON.parse(s),rows={},edits={};
   let reads=0,trees=0,trigger='';
   for(const [key,x] of Object.entries(calls)){
     if(typeof x==='number'){edits[key.slice(6)]=x;continue}
     if(key.startsWith('update ')){trees+=x.trees;if(x.trees)trigger=x.names[0]==='standalone'?'post-solve':(x.names[0]?.startsWith('castRayAndGetNormal eval (cartography/m02-unified-yard.local')?'recall/safeFloor':x.names[0]?.split(' (')[0]);continue}
     let name=key.split(' ')[0];
     if(key.includes('occupied ('))name+='/'+(key.includes('prepareFixed')?'prepareFixed':key.includes('point (cartography/m02-transfer-travel')?'grant':'feedback')+(key.includes('fixture.ts:279:')?'/fine':'/broad');
     else if(key.startsWith('castRayAndGetNormal eval (cartography/m02-unified-yard.local'))name+='/yard';
     else if(key.includes('m02-s43-carrier'))name+='/switch';
     else if(key.includes('transfer-desk'))name+='/dispatch';
     else if(key.includes('cabinBench'))name+='/bench';
     else if(key.includes('Object.head'))name+='/wheel';
     else if(key.includes('good ('))name+='/envelope';
     else name+='/other';
     const r=rows[name]??={n:0,hits:0,repeated:0,different:0,ms:0,full:0};
     r.n+=x.n;r.hits+=x.h;r.repeated+=x.rep;r.different+=x.variants;r.ms=fix(r.ms+x.ms);r.full+=x.trees;reads+=x.n;
   }
   return {tick:+tick,reads,trees,trigger,edits,rows};
 });
 assert.equal(data.frames.length,11);
}
if(mode==='web')Object.assign(data,(await import('./web-proof.mjs')).proof(get,world69,world73));
if(mode==='diagnostics')Object.assign(data,(await import('./diagnostics.mjs')).proof(get,verify,row,hash));
write(resolve(target),JSON.stringify(data)+'\n',{flag:'wx',mode:0o600});
console.log(mode,status);
