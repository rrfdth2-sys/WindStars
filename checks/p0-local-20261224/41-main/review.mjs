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
 delete d.draw;delete d.tri;
 const ms=["native","mask","tree","warm","control","motion","stream","kinematic","sim","render","frame","hitTime"];
 const by=t=>Object.fromEntries(ms.map(k=>[k,r(d[k]/d[t])]));
 return {sum:d,perStep:by("step"),perFrame:by("frames"),scenario:[a.step,b.step]};
}
const trip=frames.slice(key[0][2]-1,key.at(-1)[2]);
const times=trip.slice(1).map((q,i)=>q[0]-trip[i][0]);
const walk=cut(show(trip[0]),show(trip.at(-1)));const get=k=>trip.slice(1).map(row=>show(row)[k]);
 walk.draw=quant(get("draw"),.5);walk.tri=quant(get("tri"),.5);walk.drawP95=quant(get("draw"),.95);walk.triP95=quant(get("tri"),.95);
const idle=x.idle?cut(x.preIdle.clock,x.afterIdle.clock):null;
const at=stage=>x.events.find(e=>e.stage===stage)?.data;
const cross=frames.filter((q,i)=>i&&(q[2]<0)!==(frames[i-1][2]<0));
const timings={fps:r(1000*times.length/(trip.at(-1)[0]-trip[0][0])),p95ms:r(quant(times,.95)),p50ms:r(quant(times,.5)),intervals:times.length,duration:r(trip.at(-1)[0]-trip[0][0]),xDelta:r(trip.slice(1).reduce((n,z,i)=>n+Math.abs(z[2]-trip[i][2]),0)),allGrounded:frames.every(t=>t[5]),grounded:frames.filter(t=>t[5]).length,rows:frames.length,rangeY:[r(Math.min(...frames.map(t=>t[3]))),r(Math.max(...frames.map(t=>t[3])))],x0:cross.map(t=>[t[1],t[5]])};
const med=x.idle?.stats;
return {mode:x.mode,site:x.site,entryMs:at("entry").ms,gpu:at("entry").gpu,idle:idle&&{...idle,fps:r(med.fps),p95ms:r(med.raf.p95),p50ms:r(med.raf.p50),draw:med.draw.p50,tri:med.tri.p50,world:med.colliders.p50,renderMs:r(med.render.p50),simMs:r(med.sim.p50),n:med.n},walk:{...walk,...timings},guard:{rest:at("walking-end").ground,old:x.after?.unchanged,board:at("board")?.phase,exit:at("exit")?.phase,playerBody:at("exit")?.capsule,locked:!x.final.yard.grant&&x.final.yard.receiver.bufferSolid,forgeBuffers:x.final.cells.buffers,forgeActive:x.afterWalk.cells.active,solverMasked:x.afterWalk.solver.masked,fullIndexes:x.afterWalk.cells.fullIndexes,stepBuilds:x.afterWalk.local.stepBuilds,restored:x.final.solver.restored,steps:x.final.solver.steps,bypass:x.final.solver.bypass,fallback:x.final.cells.fallback}};
}

const flags=get("query.build.json"),changed=get("opt.build.json"),browser=get("web.json");
assert.equal(flags.noncodeSHA256,changed.noncodeSHA256);
assert.equal(flags.input,changed.input);
assert.deepEqual({...flags.flags,VITE_WS_PRIVATE_P0_SILLS41:"1"},changed.flags);
assert(!changed.flags.VITE_WS_PRIVATE_P0_NEAR&&!changed.flags.VITE_WS_PRIVATE_P0_FIXED33);
assert.equal(flags.flags.VITE_WS_PRIVATE_P0_STATION_SELF,"1");
assert.equal(flags.flags.VITE_WS_PRIVATE_M03_STATIC_SUBMIT,"1");
assert.equal(flags.flags.VITE_WS_PRIVATE_P0_RENDER34,"1");assert(!changed.flags.VITE_WS_PRIVATE_M03_FRAME_MATRICES&&!changed.flags.VITE_WS_PRIVATE_M03_MIRROR_SUBMIT);
for(const t of [browser.pair]){assert.equal(t.status,"PASS");assert.equal(t.quality,1);assert.equal(t.adaptive,false);assert.equal(t.deviceScaleFactor,1)}
const check=get("patch-check.json");assert(check.applied&&check.reversed);
const inputs=["web-query-meadow.json","web-opt-meadow.json","web-opt-tide.json"].map(get);
const [start,next]=inputs;assert.equal(start.seed,next.seed);
const rows=inputs.map(x=>{
 const s=calculate(x),g=s.guard,d=s.walk.sum;
 assert.equal(x.status,"PASS");assert.equal(g.old,8);assert.deepEqual(x.before.hashes,x.after.hashes);
 assert(!g.fallback&&g.locked&&g.forgeBuffers.every(Boolean)&&g.rest&&g.steps===g.restored&&!g.bypass);
 assert.equal(d.frames,s.walk.intervals);assert.equal(d.step,d.controllerCalls);
 assert(x.travel.rows.every(t=>t[1]===t[11]&&!t[7]&&!t[8]&&t[9]));
 assert.deepEqual(x.final.res,[1280,720]);assert.match(s.gpu,/RX 7700S/);
 if(x.site==="meadow"){
  assert.equal(x.idle.captureMs,10000);assert.equal(x.idle.renderScale,1);
  const index=k=>x.idle.fields.indexOf(k);
  assert.equal(x.idle.frameValues.length,x.idle.stats.n);
  assert(x.idle.frameValues.every(f=>f.length===x.idle.fields.length&&f[index("solverCalls")]===f[index("fixed")]&&f[index("fixed")]===f[index("steps")]&&f[index("steps")]>0));
 }else{assert.equal(g.board,"ride");assert.equal(g.exit,"walk");assert.equal(g.playerBody,"true")}
 return s;
});
const [a,b,tide]=rows;
assert.equal(a.gpu,b.gpu);
assert.equal(flags.inventory.sha256,"12a2f4696dfe02a3566dc6b56fcec32708ab666ffbcbe3e5c8698bbd93689897");
assert.equal(flags.flags.VITE_WS_PRIVATE_M03_WATER_SAMPLES,"1");assert.deepEqual(flags.inventory,start.source);assert.deepEqual(changed.inventory,next.source);assert.deepEqual(changed.inventory,inputs[2].source);

const relative=(m,n)=>+((n/m-1)*100).toFixed(2);
const effects=(m,n)=>({fpsPct:relative(m.fps,n.fps),p95Pct:relative(m.p95ms,n.p95ms),drawPct:relative(m.draw,n.draw),triPct:relative(m.tri,n.tri)});
const crossed=[a,b].every(x=>x.walk.x0.length>=3&&x.walk.x0.every(t=>t[1]));
const zero=x=>x.changed===0&&x.max===0&&x.alpha===0;
function compare(p){
 const {old,ref,replay}=p;
 assert.equal(p.tick,p.after);assert.equal(p.visible[0],p.visible[1]);
 for(const t of [old,ref,replay]){
  assert.equal(t.draw,Object.values(t.bins).reduce((x,y)=>x+y.draw,0));
  assert.equal(t.tri,Object.values(t.bins).reduce((x,y)=>x+y.tri,0));
  assert.deepEqual(t.reflection,[512,320,0]);assert(t.tex.max>t.tex.min&&t.rgb.max>t.rgb.min);
  for(const key of ["camera","proj","mirror","projection"])assert.deepEqual(t[key],ref[key]);
 }
 assert.equal(p.diff.pixels,1280*720);assert.equal(p.texture.pixels,512*320);
 const equal=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
 const v=ref.bins.main,u=replay.bins.main,cut=v.draw-u.draw;
 const removed=ref.sill-replay.sill,pooled=replay.pooled-ref.pooled,added=replay.instances-ref.instances;
 const safe=equal(ref.bins.mirror,replay.bins.mirror)&&equal(ref.bins.shadow,replay.bins.shadow)&&
  equal(old.bins,ref.bins)&&ref.tri===replay.tri&&v.tri===u.tri&&ref.water===replay.water&&
  removed===208&&ref.sill===208&&replay.sill===0&&added===removed&&pooled===2&&
  removed===v.yard-u.yard&&cut===removed-pooled&&cut===ref.draw-replay.draw;
 return {fixed:p.tick,shore:p.bank,draw:[ref.draw,replay.draw],tri:[ref.tri,replay.tri],before:ref.bins,after:replay.bins,
  removed:cut,originalSills:[ref.sill,replay.sill],pools:[ref.pooled,replay.pooled],instances:[ref.instances,replay.instances],shareMainPct:+(100*cut/v.draw).toFixed(3),shareTotalPct:+(100*cut/ref.draw).toFixed(3),texture:p.texture,frame:p.diff,textureNoise:p.textureNoise,noise:p.noise,
  waterDepthPassed:[old,ref,replay].map(t=>t.visibility.passed),restoredYard:p.visible,
  samePixels:[p.diff,p.texture,p.noise,p.textureNoise].every(zero)&&equal(ref.rgb,replay.rgb)&&equal(ref.tex,replay.tex),onlyMainSills:safe};
}
const pairs=[next.profile,next.shore].map(compare);
const proof=pairs.every(p=>p.samePixels&&p.onlyMainSills)&&pairs[0].removed>0&&pairs[1].waterDepthPassed.every(Boolean);
const performanceGate=b.idle.fps>=a.idle.fps&&b.walk.fps>=a.walk.fps&&b.walk.p95ms<=a.walk.p95ms&&b.idle.p95ms<=a.idle.p95ms;
const status=proof&&crossed?"PASS two-view pixels, main batches and crossings. HOLD broad release.":"HOLD visual proof or draw scope.";
console.log(JSON.stringify({stage:"P0-41",base:"f853b82a3d76727992b400f8ae752fe51e89f0f7",performanceGate,performanceCriteria:"Both idle and walk FPS no lower and p95 no higher in this single pair. No long-run claim.",default:"OFF",
 status,browser:browser.pair.browser,quality:"Windows, one sequential Q1 1280x720 1x, adaptive off, reflection 512x320 single-sample. query = archived P0-35 opt. opt = P0-35 with only main support batching and a test observer.",
 measured:"10 s idle UI. Walk from first movement keydown through last keyup including reversals. All passes. Idle renderMs and simMs are medians. Walk perFrame CPU is arithmetic mean. No readbacks or replay during timing.",
 proof:"Outside timing on B, bypass added support batches twice then enable at the same fixed step and camera. Read full drawing buffer and actual mirror target, compare bytes, no image export. Shore uses only a temporary diagnostic camera at a surveyed bank, not player travel.",
 pairs,relative:{idle:effects(a.idle,b.idle),walk:effects(a.walk,b.walk),meanRenderWalkPct:relative(a.walk.perFrame.render,b.walk.perFrame.render),medianRenderIdlePct:relative(a.idle.renderMs,b.idle.renderMs)},
 crossed,tideGrounded:tide.walk.allGrounded,notRun:["Android","user saves","long session or all viewpoints","emergency braking or full lift cycle","separate GPU timing","matrix reuse combination","isolated shadow texture readback"],
 rows},null,2));
