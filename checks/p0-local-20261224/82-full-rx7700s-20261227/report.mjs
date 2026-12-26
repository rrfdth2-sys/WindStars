// Recheck an existing full ABBA. This script never launches a browser.
// Usage: node report.mjs <full 73 root> <private ABBA output>
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {join,resolve} from 'node:path';
const [dir,out]=process.argv.slice(2).map(p=>resolve(p));
const test=join(dir,'align73.mjs');
const sha=x=>createHash('sha256').update(x).digest('hex');
const driver=sha(read(test));
assert.equal(driver,'2df3e627ded1e58726e1bbe2d7b55a2f2393e29c07017d756497540f9fb1844f');
const review=JSON.parse(execFileSync(process.execPath,[test,'--review',out],{encoding:'utf8',windowsHide:true}));
const order=['A1','B1','B2','A2'];
assert.deepEqual(review.order,order);
const phases=['empty','walk','ride','stop'];
const round=x=>+x.toFixed(6);
const sum=(a,k)=>a.reduce((s,x)=>s+x[k],0);
const p95=(a,k)=>a.map(f=>f[k]).sort((a,b)=>a-b)[Math.ceil(a.length*.95)-1];
const data=order.map(id=>JSON.parse(read(join(out,id+'.json'))));
const {browser,pre:{engine,size,settings},assets,fixedSet}=data[0];
assert(/^\d+(\.\d+){3}$/.test(browser));
assert(/^ANGLE \([ -~]{1,240}\)$/.test(engine)&&/RX\s*7700S.*D3D11/i.test(engine));
assert(/^[0-9a-f]{64}$/.test(fixedSet));
const windows={},checks=[],web={},geometry={};
for(const [i,r] of data.entries()){
 const row=review.rows[i],id=order[i],arm=id[0];
 assert.equal(row.id,id);
 assert.equal(r.driver,driver);
 assert.equal(r.browser,browser);
 for(const s of [r.pre,r.post]){
  assert.equal(s.engine,engine);
  assert.deepEqual(s.size,size);
  assert.deepEqual(s.settings,settings);
  assert(s.copy&&s.legacy===8&&s.pins&&s.context&&s.visible&&s.offline);
 }
 if(!web[arm])web[arm]=r.web;
 assert.equal(web[arm],r.web);
 const clicks=Object.fromEntries(r.events.map(e=>[e.name,e.at]));
 const starts={empty:clicks.passenger,walk:r.keys.find(e=>e.code==='KeyW'&&e.on).at,ride:clicks.depart,stop:clicks.stop};
 const after=r.ticks.filter(t=>t.tick>starts.stop);
 const then=r.ticks.find(t=>t.tick===starts.stop);
 assert(after.length>=30&&after.every(t=>t.v===0&&t.s===then.s&&t.hold==='user-stop'));
 assert(r.frames.every(f=>f.safe&&f.draw>0&&f.tri>0)&&r.ticks.every(t=>t.safe));
 assert(r.refused&&r.seatGuard&&r.errors===0);
 const stop=row.clicks.find(e=>e.name==='stop'),depart=r.events.find(e=>e.name==='depart');
 checks.push({id,frames:r.frames.length,ticks:r.ticks.length,acceptedClicks:r.events.filter(e=>e.down&&e.trusted).length,
  legacyBeforeAfter:[r.pre.legacy,r.post.legacy],guardedFrames:r.frames.filter(f=>f.safe).length,
  arrivalPermitted:r.arrival.permitted,doorRejected:r.refused,seatGuard:r.seatGuard,
  maxWalkResidualMm:round(Math.max(...r.moves.map(m=>m.residualMm))),
  active:[r.pre.active,r.post.active],departColliders:[depart.before,depart.after],
  stoppedSteps:after.length,stopAt:row.stopAt,stopQueueMs:stop.queueMs,stopToRafMs:stop.clickToRAFms,errors:r.errors});
 windows[id]={};
 geometry[id]={};
 for(const name of phases){
  const z=row.windows[name],base=starts[name],lo=base+z.from-1,hi=base+z.to;
  const covering=r.frames.filter(f=>f.step>lo&&f.step-f.steps<hi);
  const inner=covering.filter(f=>f.step-f.steps>=lo&&f.step<=hi);
  const encode=(a,s)=>{
   const vals=[a.length,sum(a,'steps'),round(a.length*1000/sum(a,'raf')),round(p95(a,'raf')),round(p95(a,'frame')),
     a.filter(f=>f.raf>100).length,sum(a,'trees'),sum(a,'reads'),sum(a,'draw'),sum(a,'tri')];
   assert.deepEqual(vals,[s.frames,s.steps,s.fps,s.rafMs.p95,s.cpuMs.p95,s.over100,s.trees,s.reads,s.draw,s.tri]);
   return vals;
  };
  const inside=encode(inner,z.contained),outside=encode(covering,z.covering);
  assert.equal(z.exact,inner.length===covering.length);
  assert.equal(r.ticks.filter(t=>t.tick>lo&&t.tick<=hi).length,z.steps);
  for(const k of Object.keys(z.perStepBounds)){
   assert.deepEqual(z.perStepBounds[k],[inner,covering].map(f=>round(sum(f,k)/z.steps)));
  }
  const weighted=covering.flatMap(f=>Array(Math.min(hi,f.step)-Math.max(lo,f.step-f.steps)).fill(f));
  assert.equal(weighted.length,z.steps);
  assert.deepEqual([round(p95(weighted,'raf')),round(p95(weighted,'frame'))],
   [z.tickWeightedFrameP50P95.raf[1],z.tickWeightedFrameP50P95.cpu[1]]);
  // Sensitivity to including/excluding each indivisible boundary frame.
  // These are observed whole-frame choices, not confidence limits or interpolated rates.
  const margins=covering.filter(f=>!inner.includes(f));
  assert(margins.length<=2);
  const choices=Array.from({length:2**margins.length},(_,mask)=>{
   const fs=inner.concat(margins.filter((_,j)=>mask&(1<<j)));
   return round(fs.length*1000/sum(fs,'raf'));
  });
  const extent=f=>[f[0].step-f[0].steps+1-base,f.at(-1).step-base];
  const w={relative:[z.from,z.to],absolute:[lo+1,hi],metres:z.travelM,headChecks:z.heads,shapeChecks:z.shapes,
   exact:z.exact,wholeFrameFpsRange:[Math.min(...choices),Math.max(...choices)],inside,insideRange:extent(inner),covering:z.exact?null:outside,coveringRange:extent(covering),
   tickWeightedP95Ms:[z.tickWeightedFrameP50P95.raf[1],z.tickWeightedFrameP50P95.cpu[1]],perStep:z.perStepBounds};
  windows[id][name]=w;
  geometry[id][name]=new Map(inner.filter(f=>f.steps>0).map(f=>[f.step-base,[f.draw,f.tri]]));
 }
}
const comparisons={};
for(const name of phases){
 const q=review.comparisons.find(c=>c.name===name),win=review.rows.map(row=>row.windows[name]);
 const auditSame=win.every(w=>w.track===win[0].track)&&
  (name!=='stop'||checks.every(c=>JSON.stringify(c.stopAt)===JSON.stringify(checks[0].stopAt)));
 assert.equal(auditSame,q.sameRoute);
 assert.equal(auditSame&&win.every(w=>w.exact),q.exactFrameWindows);
 const same=auditSame&&win.every(w=>w.travelM===win[0].travelM);
 if(!same)for(const id of order)windows[id][name].wholeFrameFpsRange=null;
 const renderChecks=same?[[0,1],[3,2]].map(([a,b])=>{
  const A=geometry[order[a]][name],B=geometry[order[b]][name];
  const common=[...A.keys()].filter(x=>B.has(x));
  const equal=common.filter(x=>JSON.stringify(A.get(x))===JSON.stringify(B.get(x)));
  return {A:order[a],B:order[b],commonStepEnds:common.length,equalDrawAndTri:equal.length};
 }):null;
 comparisons[name]={sameRoute:same,strictFps:same&&q.exactFrameWindows,pairs:same?q.pairs:null,renderChecks};
}
const result={status:'HOLD',order,driver,web,browser,engine,size,settings,assets,fixedSet,
 columns:['frames','steps','fps','rafP95ms','cpuP95ms','over100ms','trees','queries','drawCalls','triangles'],
 checks,comparisons,windows};
console.log(JSON.stringify(result));
