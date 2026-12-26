// Compare four serial runs to the untouched 65 ride, including every input event,
// every native step and the full post-simulation coach panel snapshot digest.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {createHash} from 'node:crypto';
import {join,resolve} from 'node:path';
process.umask(0o077);
const [n65,out,where]=process.argv.slice(2).map(p=>resolve(p));
const sha=b=>createHash('sha256').update(b).digest('hex');
const json=f=>JSON.parse(read(f));
const stage=json(join(out,'stage.json'));
assert.equal(stage.patch,sha(read(new URL('coach-on-65.patch',import.meta.url))));
const old=json(join(n65,'65-ride','private.json'));
assert.equal(old.source,stage.base);assert.equal(old.inputs.manifest,stage.web);
assert.equal(old.path.trace,'504c25047bf3a5175d1a1195855d8441013008f48fdd3a167c2343dfdbf479f0');
assert.equal(old.path.coachTrace,'504c887451206737cff25f2125aaa4d5678ac2df13dcf6389db8f317a6d2cebb');
const event=(r,name)=>{const e=r.events.find(x=>x.s===name);assert(e,name);return e};
const gameplay=r=>r.samples.map(s=>[s.tick,s.position,s.action,s.animation,s.ground,s.air,s.fly,s.climb,s.swim,s.speed,s.health]);
const clean=r=>r.events.slice(2).map(({p0,...e})=>e);
const load=name=>{
 const dir=join(out,name),r=json(join(dir,'private.json'));
 assert.equal(r.test,sha(read(join(dir,'yard.mjs'),'utf8')+read(join(dir,'host.ts'),'utf8')));
 assert.equal(r.main,old.main);assert.equal(r.source,r.arm==='A'?stage.base:stage.candidate);
 assert.equal(r.inputs.manifest,stage.web);
 assert(!r.error&&r.settlement&&r.path.noRescueWarp);
 assert.equal(r.samples.length,r.ticks);assert.equal(r.path.worldSteps,r.ticks);
 assert.deepEqual(r.bootstrap.buffers,[true,true]);
 assert(r.samples.every((s,i)=>s.tick===i+1&&s.health===100&&s.solves===1&&s.outers===1&&
    s.full-(r.samples[i-1]?.full??1)===s.trees&&(!s.fallback||s.active===7784)));
 return r;
};
const round=x=>+x.toFixed(4);
const sum=(a,k)=>a.reduce((x,r)=>x+r[k],0);
function stats(rows){
 const out={from:rows[0].tick,to:rows.at(-1).tick,n:rows.length,trees:sum(rows,'trees'),reads:sum(rows,'reads')};
 for(const k of ['sim','world','inner','solve','tree']){
   const values=rows.map(r=>r[k]).sort((x,y)=>x-y);
   assert(values.every(x=>Number.isFinite(x)&&x>=0));
   out[k]={mean:round(sum(rows,k)/rows.length),p50:round(values[Math.ceil(rows.length*.50)-1]),p95:round(values[Math.ceil(rows.length*.95)-1])};
 }
 return out;
}

function check(r){
 const b=r.arm==='B',s=r.samples;
 assert.equal(r.state,'PASS_RIDE');assert.equal(s.length,2444);
 assert.deepEqual(r.path,old.path);assert.deepEqual(gameplay(r),gameplay(old));assert.deepEqual(clean(r),clean(old));
 assert.equal(event(r,'restored').legacyKeys,8);assert.equal(event(r,'ordinary-reload').legacy,8);
 assert(event(r,'ordinary-reload').reopened&&event(r,'seated').safeReload&&event(r,'seated').queue===0);
 assert.deepEqual(event(r,'inside-refused').hits,['clear','avatar']);
 assert.deepEqual(event(r,'plate-refused').hits,['avatar']);assert.deepEqual(event(r,'plate-clear').hits,['clear','clear']);
 assert.equal(r.guards.dock.epoch,0);assert.equal(r.dock62.revoked,0);
 const a=r.audit67;
 assert(a.walk===562&&a.carried===55&&a.ungrounded===0&&a.removed===15&&a.floor>0&&a.plate>0);
 assert(a.checks===16*a.walk&&a.minM>=0&&a.penetrations===0);
 assert(s.slice(0,1378).every(x=>x.active===106&&!x.fallback));
 if(b){
  assert(!r.firstFallback&&r.solver.bypass===0&&r.solver.restored===2444);
  assert(s.every(x=>x.active===(x.tick>=2184&&x.tick<=2280?1164:106)&&!x.fallback));
  const d=r.dock67;assert(d.epoch===2&&d.rebinds===2&&d.opens===1&&d.closes===1&&d.refusals===2&&d.count===1&&!d.open);
  assert(r.atOpen.dock.open&&r.atOpen.dock.count===15&&r.atOpen.active===106);
 }else{
  assert.deepEqual(r.firstFallback,old.firstFallback);
  assert(s.slice(1378).every(x=>x.active===7784&&x.fallback==='dock55-owner'));
 }
}
const order=['A1','B1','B2','A2'],runs=order.map(load);
const ref=runs[0],same={trace:old.path.trace,coach:old.path.coachTrace,state:ref.state67,
  gameplay:sha(JSON.stringify(gameplay(ref))),events:sha(JSON.stringify(clean(ref))),contacts:ref.audit67,
  health:100,legacy:8,buffers:[true,true],worldSteps:2444,warp:false,seatQueue:0,
  driftM:event(ref,'stand-40').driftM,airOutsideDoor:ref.path.airTicks,climb:ref.path.climbTicks};
const times=['run\ttick\tsim_us\tworld_us\tsolve_us\ttrees\treads\tactive'];
const summary={scope:'Native Rapier, simulated DOM, no renderer. Timings in ms. QBVH counts from native calls.',
  stage,order,same,events:clean(ref).map(e=>[e.tick,e.s,e.grounded]),runs:{}};
for(const [i,r] of runs.entries()){
 check(r);assert.equal(r.arm,order[i][0]);assert.equal(r.state67,ref.state67);assert.deepEqual(r.audit67,ref.audit67);
 const s=r.samples;
 const stageChanges=s.filter((x,k)=>!k||s[k-1].active!==x.active).map(x=>[x.tick,x.active]);
 for(const x of s.slice(1378)){
   times.push([order[i],x.tick,...['sim','world','solve'].map(k=>Math.round(x[k]*1000)),x.trees,x.reads,x.active].join('\t'));
 }
 summary.runs[order[i]]={driver:r.test,deployMs:round(r.deployMs),deployPlusStepMs:round(r.deployMs+s[1378].sim),
  stageChanges,atOpen:r.atOpen,gate:r.dock67??null,firstFallback:r.firstFallback?.why??null,
  bypass:r.solver.bypass,restored:r.solver.restored,
  waiting:stats(s.slice(0,1378)),first:stats(s.slice(1378,1379)),open:stats(s.slice(1379,1995)),
  after:stats(s.slice(1995)),all:stats(s.slice(1378))};
}
const raw=times.join('\n')+'\n';
summary.timingSha256=sha(raw);
for(const [name,body] of [['timing.tsv',raw],['native.json',JSON.stringify(summary,null,2)+'\n']]){
 write(join(where,name),body,{flag:'wx'});
}
console.log('PASS ABBA, exact 65 character and coach paths, gameplay states, native contact distances, old keys, interlocks and reload');
