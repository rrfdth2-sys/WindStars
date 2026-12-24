// CPU wall time, cumulative counters. Parent buckets contain their children.
import fs from "node:fs";
import assert from "node:assert/strict";
const get=n=>JSON.parse(fs.readFileSync(new URL(n,import.meta.url),"utf8"));
function calculate(x){
const frames=x.travel.rows,key=x.travel.keys,labels=x.travel.fields;
const quant=(v,f)=>v.slice().sort((a,b)=>a-b)[Math.ceil(f*v.length)-1];
const r=n=>+n.toFixed(3);
const show=(q)=>Object.fromEntries(labels.map((k,i)=>[k,q[i+11]]));
function cut(a,b){
 const d=Object.fromEntries(labels.map(k=>[k,r(b[k]-a[k])]));
 const ms=["native","mask","tree","warm","control","motion","stream","kinematic","sim","render","frame","hitTime"];
 const by=t=>Object.fromEntries(ms.map(k=>[k,r(d[k]/d[t])]));
 return {sum:d,perStep:by("step"),perFrame:by("frames"),scenario:[a.step,b.step]};
}
const trip=frames.slice(key[0][2]-1,key.at(-1)[2]);
const times=trip.slice(1).map((q,i)=>q[0]-trip[i][0]);
const walk=cut(show(trip[0]),show(trip.at(-1)));
const idle=x.idle?cut(x.preIdle.clock,x.afterIdle.clock):null;
const at=stage=>x.events.find(e=>e.stage===stage)?.data;
const cross=frames.filter((q,i)=>i&&(q[2]<0)!==(frames[i-1][2]<0));
const timings={fps:r(1000*times.length/(trip.at(-1)[0]-trip[0][0])),p95ms:r(quant(times,.95)),p50ms:r(quant(times,.5)),intervals:times.length,duration:r(trip.at(-1)[0]-trip[0][0]),xDelta:r(trip.slice(1).reduce((n,z,i)=>n+Math.abs(z[2]-trip[i][2]),0)),allGrounded:frames.every(t=>t[5]),grounded:frames.filter(t=>t[5]).length,rows:frames.length,rangeY:[r(Math.min(...frames.map(t=>t[3]))),r(Math.max(...frames.map(t=>t[3])))],x0:cross.map(t=>[t[1],t[5]])};
const med=x.idle?.stats;
return {mode:x.mode,site:x.site,entryMs:at("entry").ms,gpu:at("entry").gpu,idle:idle&&{...idle,fps:r(med.fps),p95ms:r(med.raf.p95),p50ms:r(med.raf.p50),draw:med.draw.p50,tri:med.tri.p50,world:med.colliders.p50},walk:{...walk,...timings},guard:{rest:at("walking-end").ground,old:x.after?.unchanged,board:at("board")?.phase,exit:at("exit")?.phase,playerBody:at("exit")?.capsule,locked:!x.final.yard.grant&&x.final.yard.receiver.bufferSolid,forgeBuffers:x.final.cells.buffers,forgeActive:x.afterWalk.cells.active,solverMasked:x.afterWalk.solver.masked,fullIndexes:x.afterWalk.cells.fullIndexes,stepBuilds:x.afterWalk.local.stepBuilds,restored:x.final.solver.restored,steps:x.final.solver.steps,bypass:x.final.solver.bypass,fallback:x.final.cells.fallback}};
}
const flags=get("civil.build.json"),changed=get("query.build.json"),browser=get("web.json");
assert.equal(flags.noncodeSHA256,changed.noncodeSHA256);
assert.deepEqual({...flags.flags,VITE_WS_PRIVATE_P0_STATION_SELF:"1"},changed.flags);
assert(!changed.flags.VITE_WS_PRIVATE_P0_NEAR);
assert.equal(browser.a.browser,browser.b.browser);assert.equal(get("guards.json").status,"PASS");
const inputs=["web-civil-tide.json","web-query-tide.json","web-query-meadow.json"].map(get);
const [start,next]=inputs;assert.equal(start.seed,next.seed);
assert.deepEqual(start.events.find(e=>e.stage==="first-frame").data,next.events.find(e=>e.stage==="first-frame").data);
const rows=inputs.map(x=>{
 const s=calculate(x),g=s.guard,d=s.walk.sum;
 assert.equal(x.status,"PASS");assert.equal(g.old,8);assert.deepEqual(x.before.hashes,x.after.hashes);
 assert(!g.fallback&&g.locked&&g.forgeBuffers.every(Boolean)&&g.rest&&g.steps===g.restored&&!g.bypass);
 assert.equal(d.frames,s.walk.intervals);assert.equal(d.step,d.controllerCalls);
 assert(x.travel.rows.every(t=>t[1]===t[11]&&!t[7]&&!t[8]&&t[9]));
 assert.deepEqual(x.final.res,[1280,720]);assert.match(s.gpu,/RX 7700S/);
 if(x.site==="tide"){
  assert.equal(g.board,"ride");assert.equal(g.exit,"walk");assert.equal(g.playerBody,"true");
  assert(s.walk.allGrounded);assert.equal(x.idle.captureMs,10000);assert.equal(x.idle.renderScale,1);
  const index=k=>x.idle.fields.indexOf(k);
  assert(x.idle.frameValues.every(row=>row[index("solverCalls")]===row[index("fixed")]&&row[index("fixed")]===row[index("steps")]&&row[index("colliders")]===28485));
  assert.equal(d.contactCalls,2*d.frames);assert.equal(d.footCalls,2*d.frames);assert.equal(d.freeCalls,2*d.frames);
  const [u,v]=s.walk.scenario;
  const trace=x.triggered.filter(q=>q[0]>u&&q[0]<=v);
  assert.equal(trace.length,d.demand);
  assert(trace.every(q=>q[4]&&q[6]&&!q[5]&&["foot","free"].includes(q[2])));
  s.walk.fixedPerFrame=+(d.step/d.frames).toFixed(3);
  s.walk.distancePerStep=+(s.walk.xDelta/d.step).toFixed(5);
  s.walk.queriesPerFrame=+(d.queries/d.frames).toFixed(2);
  s.idle.captureFrames=x.idle.stats.n;
 }else assert(s.walk.x0.length===3&&s.walk.x0.every(t=>t[1]));
 return s;
});
const [a,b]=rows;
assert.equal(a.gpu,b.gpu);
assert.equal(a.walk.sum.demand,43);assert.equal(a.walk.sum.demand,a.walk.sum.player);
assert.equal(b.walk.sum.demand,0);assert(b.walk.sum.builds>0&&b.walk.sum.builds<a.walk.sum.builds);
assert(b.walk.fps>a.walk.fps&&b.walk.p95ms<a.walk.p95ms);
const relative=(m,n)=>+((n/m-1)*100).toFixed(2);
console.log(JSON.stringify({stage:"P0-32",base:"d489d15751bed0ab37960f4837dcbfa2b3b9fd8f",default:"OFF",
 status:"PASS single local Tide movement sample and guards / HOLD general release and idle gain",browser:browser.a.browser,
 quality:"Q1 1280x720 1x non-adaptive, single sequential A/B, same frame-25 RGB and spawn",
 cpu:"ms. Frame and step metrics overlap. Idle cumulative brackets include UI dispatch, FPS uses the built-in 10 s window. Walk from first keydown to last keyup including reversals. No time or tick edits.",
 relativePercent:{walkFPS:relative(a.walk.fps,b.walk.fps),walkP95:relative(a.walk.p95ms,b.walk.p95ms),treePerFrame:relative(a.walk.perFrame.tree,b.walk.perFrame.tree),idleFPS:relative(a.idle.fps,b.idle.fps)},
 notRun:["Android","live save","through service or closed branch","full vehicle, emergency braking and lift cycle","repeated FPS trials"],
 rows},null,2));