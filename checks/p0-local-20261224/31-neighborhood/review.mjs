// Run with Node from this receipt directory. Reads compact arrays exactly.
import fs from "node:fs";
import assert from "node:assert/strict";
const get=f=>JSON.parse(fs.readFileSync(new URL(f,import.meta.url)));
function stats31(c){
 const rnd=x=>Math.round(1000*x)/1000,avg=a=>a.reduce((s,v)=>s+v,0)/a.length,p=(a,f)=>a.slice().sort((a,b)=>a-b)[Math.ceil(a.length*f)-1];
 const r=c.travel.rows,keys=c.travel.keys,trip=r.slice(keys[0][2]-1,keys.at(-1)[2]);
 const dt=trip.slice(1).map((v,i)=>v[0]-trip[i][0]),first=trip[0],last=trip.at(-1),q=c.census.buckets;
 const ev=k=>c.events.find(e=>e.stage===k)?.data;
 const timed=(a,b)=>({steps:b.n-a.n,nativeMsPerStep:rnd((b.native-a.native)/(b.n-a.n)),maskMsPerStep:rnd((b.mask-a.mask)/(b.n-a.n))});
 const time=row=>({n:row[11],native:row[12],mask:row[13]});
 const full=c.census.extent,track=full["m02-transfer-native-fixture@39 fixed.box"];
 const crossing=r.slice(1).filter((x,i)=>(x[2]<0)!==(r[i][2]<0)).length;
 const xRange=r.map(x=>x[2]),yRange=r.map(x=>x[3]);
 return {mode:c.mode,site:c.site,entryMs:ev("entry").ms,gpu:ev("entry").gpu,first:ev("first-frame"),
  ...(c.idle?{idle:{fps:rnd(c.idle.stats.fps),n:c.idle.stats.n,p95ms:rnd(c.idle.stats.raf.p95),p50ms:rnd(c.idle.stats.raf.p50),medianDraw:c.idle.stats.draw.p50,medianTris:c.idle.stats.tri.p50,solverFrameP50ms:rnd(c.idle.stats.solver.p50),...timed(c.preIdle.solver.time,c.afterIdle.solver.time)}}:{}),
  walk:{fps:rnd(1000/avg(dt)),p50ms:rnd(p(dt,.5)),p95ms:rnd(p(dt,.95)),intervals:dt.length,durationMs:rnd(last[0]-first[0]),
     ...timed(time(first),time(last)),x:[rnd(Math.min(...xRange)),rnd(Math.max(...xRange))],y:[rnd(Math.min(...yRange)),rnd(Math.max(...yRange))],grounded:r.filter(q=>q[5]).length,sampled:r.length,crossX0:crossing,
     distance:rnd(trip.slice(1).reduce((n,v,i)=>n+Math.abs(v[2]-trip[i][2]),0)),stepsDelta:last[1]-first[1],controllerRest:ev("walking-end").ground},
  preBoard:{forgeEnabled:c.afterWalk.cells.active,nonForgeMasked:c.afterWalk.solver.masked,nonForgeRegistered:c.idle?c.idle.frames.at(-1).colliders-c.afterWalk.cells.total:null,},
  stock:{world:[q.forge.all+q.outsideForge.all,q.forge.enabled+q.outsideForge.enabled],forge:[q.forge.all,q.forge.enabled],other:[q.outsideForge.all,q.outsideForge.enabled],fixedBoxes:q.outsideForge.types['fixed.box'],transferFixed:track.slice(0,2),solverMasked:c.census.masked,solverStep:c.census.step},
  guard:{oldKeys:c.after.unchanged,board:ev("board")?.phase??null,exit:ev("exit")?.phase??null,fallback:c.final.cells.fallback,buffers:c.final.cells.buffers,route:c.final.yard.grant,closed:c.final.yard.receiver.bufferSolid,recoveredClosed:!c.final.sealed.routable,enabledAtEnd:c.final.cells.active,solverRestored:c.final.solver.restored,solverBypassed:c.final.solver.bypass,steps:c.final.solver.steps,stepIndexes:c.final.local.stepBuilds,fullIndexes:c.final.cells.fullIndexes,activeStepReads:c.final.local.reads}};
}
const A=get("web-civil-tide.json"),B=get("web-near-tide.json"),C=get("web-near-meadow.json"),native=get("31-yard.json");
const qa=get("civil.build.json"),qb=get("near.build.json"),meta=get("web.json");
assert.deepEqual({...qa.flags,VITE_WS_PRIVATE_P0_NEAR:"1"},qb.flags);
assert.equal(qa.noncodeSHA256,qb.noncodeSHA256);assert.equal(A.seed,B.seed);
assert.deepEqual(A.before.hashes,B.before.hashes);assert.equal(native.status,"PASS");
assert.equal(meta.a.browser,meta.b.browser);
const reports=[A,B,C].map(x=>{
 assert.equal(x.status,"PASS");
 if(x.idle){
  x.idle.frames=x.idle.frameValues.map(v=>Object.fromEntries(x.idle.fields.map((k,i)=>[k,v[i]])));
  assert(x.idle.frames.every(f=>f.fixed===f.steps&&f.fixed===f.solverCalls&&f.colliders===x.idle.frames[0].colliders));
  assert(x.idle.renderScale===1&&x.idle.captureMs===10000);
 }
 const result=stats31(x);
 for(const r of x.travel.rows)assert.equal(r[1],r[11]);
 assert.equal(result.walk.steps,result.walk.stepsDelta);assert(result.walk.controllerRest);
 assert(result.guard.oldKeys===8&&!result.guard.fallback&&result.guard.buffers.every(Boolean)&&
    !result.guard.route&&result.guard.recoveredClosed&&result.guard.closed&&result.guard.steps===result.guard.solverRestored);
 assert(x.travel.rows.every(r=>!r[7]&&!r[8]&&r[9]));
 const e=Object.values(x.census.extent);
 assert(e.every(t=>t[1]===t[2]+t[3]+t[4]+t[5]+t[11]&&t[1]===t[6]+t[7]+t[8]+t[9]+t[10]+t[11]));
 for(const i of [0,1])assert.equal(e.reduce((n,t)=>n+t[i],0),result.stock.other[i]);
 if(x.site==="tide"){
  assert.equal(result.walk.grounded,result.walk.sampled);assert.equal(result.guard.board,"ride");assert.equal(result.guard.exit,"walk");
  const u=x.afterIdle.local,v=x.afterWalk.local;
  result.extendedWindow={from:"post idle",to:"after walk plus settle",steps:v.steps-u.steps,
   demand:v.demand-u.demand,normalRay:v.why.castRayAndGetNormal-(u.why.castRayAndGetNormal??0),shape:v.why.intersectionWithShape-u.why.intersectionWithShape,
   fixedBuilds:v.stepBuilds-u.stepBuilds};
 }else{
  const crosses=x.travel.rows.filter((r,i)=>i>0&&(r[2]<0)!==(x.travel.rows[i-1][2]<0));
  assert(crosses.length>=2&&crosses.every(r=>r[5]));result.crossGroundedSteps=crosses.map(r=>r[1]);
 }
 return result;
});
const [a,b]=reports;
assert.equal(a.gpu,b.gpu);assert(a.stock.forge[1]===b.stock.forge[1]);
const diff=(a,b)=>+((b/a-1)*100).toFixed(2);
const deltas=Object.fromEntries(["idle","walk"].map(k=>[k,Object.fromEntries(["fps","p95ms","nativeMsPerStep"].map(n=>[n,diff(a[k][n],b[k][n])]))]));
const report={status:"HOLD",reason:"Mean underground walking FPS lower in one sequential hardware A/B. Keep opt-in only.",
 nativeYard:"PASS",hardwareEntry:"PASS",boardExit:"PASS",threeCrossings:"PASS",continuousMeadowGround:"HOLD",
 gpu:reports[0].gpu,quality:"Q1 1280x720, renderScale 1, no adaptive, Edge "+meta.a.browser,noncodeSHA256:qa.noncodeSHA256,
 inventory:"[registered, enabled] from the single solver snapshot after interactions. Pre-boarding residual mask is separate.",
 walk:"Whole first keydown to last keyup intervals, including reversals. Inputs arrive between frames. Differences in elapsed time and distance remain.",
 clock:"60 Hz without step edits. Solver timing from native PhysicsPipeline.step, mask timed separately. Idle counters bracket the UI capture.",
 relativePercent:deltas,reports,notRun:["same-step pixel comparison","operating closed line","full route / manual lift / emergency stop","Android","private saves","long-session or repeated FPS"]};
console.log(JSON.stringify(report,null,2));