// Report the sealed trip and verify the same entry against 69. No saves, locations or raw inputs leave the scratch directory.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
const [base,candidate,output]=process.argv.slice(2);
assert(base&&candidate&&output,'node route.mjs PRIVATE_A_BRAKE PRIVATE_B_TRIP NEW_JSON');
const get=p=>JSON.parse(read(join(p,'private.json'))),a=get(base),r=get(candidate);
const digest=o=>createHash('sha256').update(JSON.stringify(o)).digest('hex');
const fix=n=>Number(n.toFixed(6));
const sum=(rows,f)=>rows.reduce((s,x)=>s+f(x),0);
const between=(i,j)=>r.samples.slice(i-1,j);
const vector=o=>[o.x,o.y,o.z];
const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const metric=(list,key)=>fix(sum(list,t=>t[key])/list.length);
const turn=t=>[t.tick,t.position,t.body72,t.v,t.dist,t.clock,t.permitted,t.point,t.seat,t.door,t.lock,t.cap,t.fixed,t.heads,t.shapes,t.parts];
assert.equal(a.source,'87aa56313129457671257ca308a2fafa9a08ff3c3e49364aa21604533746c82f');assert.equal(r.source,'c00e9c8e2dae55065ae75fa74569572ba42495416d79825c020c863b0a35baf0');
assert.equal(r.lane72,'trip');assert.equal(a.lane72,'brake');
for(const d of [a,r]){
 assert.equal(d.state,'PASS_RIDE');assert.equal(d.end72.legacy,8);assert.equal(d.path.worldSteps,d.ticks);
 assert(d.path.noRescueWarp&&d.audit67.penetrations===0&&d.audit67.ungrounded===0);
 assert(d.samples.every((x,i)=>x.tick===i+1&&x.solves===1));
}
assert.deepEqual(a.samples.slice(0,1902).map(turn),r.samples.slice(0,1902).map(turn));
assert(a.firstFallback.tick===1645&&a.firstFallback.why==='new-attachment');
// The release monitor is deliberately red. An evidence export must not turn that result into a release pass.
const held=r.firstFallback?.tick===3847&&r.firstFallback.why==='trip72-transition'&&r.final67.fallback==='trip72-transition';
assert(held&&r.solver.bypass===334);
assert(r.samples[3846].bypass===0&&r.samples[3846].active===7784&&r.samples[3847].bypass===1);
const locked=r.samples.filter(t=>t.lock),out=between(1645,2741),east=between(2741,2749),inbound=between(2750,3847);
const q=r.end72;
assert.equal(locked.length,2202);assert.equal(r.ticks,4181);
assert(locked.every(t=>t.seat==='seated'&&!t.cap&&t.parts===21809&&!t.fixed&&!t.door&&!t.gap&&!t.controls&&
    !t.fallback&&t.active===106&&t.clock===locked[0].clock&&t.point==='through'&&t.v>=0&&t.v<=1.18));
assert(east.every(x=>x.phase==='east'&&!x.v&&x.lock&&!x.door));
assert(q.stage.seals===1&&q.stage.releases===0&&q.stage.targets===8782&&q.stage.prewarms===2&&q.stage.reason==="transition"&&q.stage.active);
assert(q.deck&&!q.lock&&!q.door&&!q.hold&&q.phase==='docked'&&q.brake==='brake'&&!q.travel.lastFault);
assert(r.dock67.count===16&&r.dock67.refusals===1&&r.dock67.rebinds===2&&r.audit67.removed===15);
const home=inbound.at(-1),end=r.samples.at(-1),seat=between(1644,1644)[0];
assert(home.phase==='docked'&&home.seat==='seated'&&!home.cap&&home.fixed&&home.door&&!home.v&&!home.lock&&home.parts===21808);
assert(end.parts===21793&&end.seat==='walk'&&end.cap&&end.ground);
assert(seat.parts===21808&&seat.seat==='seated'&&!seat.cap&&seat.fixed&&seat.door);
const sections={};
for(const [name,rows] of Object.entries({recall:between(687,1378),outbound:out,eastHold:between(2742,2749),inbound,exit:between(3848,4181)})){
 const x=rows[0],y=rows.at(-1),last=r.samples[x.tick-2];
 const from=name==='recall'?x:last;
 const deltas=rows.map(t=>t.dist-(r.samples[t.tick-2].dist??0));
 const body=rows.map(t=>{const old=r.samples[t.tick-2];return old.body72?distance(vector(old.body72),vector(t.body72)):0});
 if(['outbound','inbound'].includes(name)){
   assert(Math.abs(y.dist-from.dist-18.73928984933547)<1e-10);
   assert(deltas.every(d=>d>=0&&d<=1.18/60)&&Math.max(...body)<.024);
 }
 assert(rows.every(t=>t.point==='through'&&(t.tick<3847?t.active===106&&!t.fallback:t.active===7784&&t.fallback==='trip72-transition')));
 sections[name]={start:x.tick,end:y.tick,steps:rows.length,solves:sum(rows,t=>t.solves),active:[...new Set(rows.map(t=>t.active))],
    metres:fix(y.dist-from.dist),peakMps:fix(Math.max(...rows.map(t=>t.v))),maxCartStepM:fix(Math.max(...deltas)),
    maxCoachStepM:fix(Math.max(...body)),bodyPathM:fix(body.reduce((p,x)=>p+x,0)),indexes:y.full-last.full,
    simMs:metric(rows,'sim'),solveMs:metric(rows,'solve'),indexMs:metric(rows,'tree'),queryMs:metric(rows,'query'),
    gameSeconds:[fix(x.clock),fix(y.clock)],moving:sum(rows,x=>+(x.v>0)),headChecks:y.heads-from.heads,shapeChecks:y.shapes-from.shapes};
}
const transitions=r.samples.filter((x,i)=>x.phase&&['phase','seat','door','lock','fixed','cap'].some(k=>x[k]!==r.samples[i-1]?.[k]));
const events=transitions.map(t=>({tick:t.tick,phase:t.phase,seat:t.seat,lock:t.lock,door:t.door,capsule:t.cap,fixed:t.fixed,ground:t.ground,
 active:t.active,parts:t.parts,metres:fix(t.dist),v:fix(t.v),peakGap:t.gap,gameSeconds:fix(t.clock)}));
const g=r.guards.guard;
assert(g.owned===7784&&g.vehicles===5&&g.lifts===2&&g.bodies===1414&&!g.fallbacks&&g.plans+g.covered===g.checks);
assert(locked.every(x=>x.masked===6193&&x.hot===47&&!x.bypass));
const data={guard:g,solver:r.solver,lockedSolverMask:[...new Set(locked.map(x=>x.masked))],lockedSelected:[...new Set(locked.map(x=>x.hot))],status:'HOLD',firstFallback:r.firstFallback,reason:'Release latch, original full solver resumes at next step. Guard counters are stale after latch.',type:'R8 native private world, simulated input, no GPU',base:a.source,source:r.source,driver:r.test,worldSteps:r.ticks,solves:r.solver.steps,
  actualGateChecks:locked.length,first1902Same:true,first1902SHA256:digest(r.samples.slice(0,1902).map(turn)),allSHA256:digest(r.samples.map(turn)),
  state67:r.state67,route:r.path.coachTrace,originalKeys:q.legacy,noRescueWarp:r.path.noRescueWarp,noFallback:!r.firstFallback,
  rebind:r.dock67,stage:q.stage,doorOpenCollisionAudit:r.audit67,travel:q.travel,sections,events,
  index:r.guards.local,heldStopOnlyAtEast:east.length,solverBypass:r.solver.bypass,returnBodyGapM:fix(distance(vector(home.body72),vector(seat.body72)))};
write(output,JSON.stringify(data,null,2)+'\n',{flag:'wx'});
if(!process.argv.includes('--record-hold'))process.exitCode=2;
console.log('HOLD at release. Physical travel, original full fallback and exit checked',r.ticks,sections.outbound,sections.inbound);
