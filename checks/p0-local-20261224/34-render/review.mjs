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
assert.deepEqual({...flags.flags,VITE_WS_PRIVATE_P0_RENDER34:"1"},changed.flags);
assert(!changed.flags.VITE_WS_PRIVATE_P0_NEAR&&!changed.flags.VITE_WS_PRIVATE_P0_FIXED33);
assert.equal(flags.flags.VITE_WS_PRIVATE_P0_STATION_SELF,"1");
assert.equal(flags.flags.VITE_WS_PRIVATE_M03_STATIC_SUBMIT,"1");
assert.equal(browser.a.browser,browser.b.browser);
for(const t of [browser.a,browser.b]){assert.equal(t.status,"PASS");assert.equal(t.quality,1);assert.equal(t.adaptive,false);assert.equal(t.deviceScaleFactor,1)}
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
  assert(x.idle.frameValues.every(row=>row[index("solverCalls")]===row[index("fixed")]&&row[index("fixed")]===row[index("steps")]));
 }else{assert.equal(g.board,"ride");assert.equal(g.exit,"walk");assert.equal(g.playerBody,"true")}
 return s;
});
const [a,b,tide]=rows;
assert.equal(a.gpu,b.gpu);
const p=next.profile,orig=start.profile.single;
assert.equal(p.tick,p.after);
assert.equal(p.diff.pixels,1280*720);assert.equal(p.noise.changed,0);assert.equal(p.diff.changed,0);
assert(p.stats.exact&&p.stats.active===1&&p.stats.original===p.stats.instances);
const saved=p.stats.original-p.stats.batches;
for(const f of [orig,p.old,p.ref,p.replay]){
 assert(f.draw===f.seen&&f.tri===f.faces);
 assert.equal(f.draw,f.pass.reduce((n,t)=>n+t.n,0));assert.equal(f.tri,f.pass.reduce((n,t)=>n+t.t,0));
}
for(const f of [p.old,p.ref]){
 assert.deepEqual(f.camera,p.replay.camera);assert.deepEqual(f.projection,p.replay.projection);
 assert.equal(f.tri,p.replay.tri);assert.equal(f.draw-p.replay.draw,2*saved);
}
const passes=p.ref.pass.map(u=>{
 const v=p.replay.pass.find(x=>x.name===u.name);
 assert.equal(u.n-v.n,u.name==="shadow"?0:saved);
 assert.equal(u.t,v.t);assert.equal(u.i,v.i);assert.equal(u.shadow,v.shadow);
 return {name:u.name,before:u.n,after:v.n,tri:u.t,instancesOrObjects:u.i};
});
const relative=(m,n)=>+((n/m-1)*100).toFixed(2);
const effects=(m,n)=>({fpsPct:relative(m.fps,n.fps),p95Pct:relative(m.p95ms,n.p95ms),drawPct:relative(m.draw,n.draw)});
const crossed=[a,b].every(x=>x.walk.x0.length>=3&&x.walk.x0.every(t=>t[1]));
console.log(JSON.stringify({stage:"P0-34",base:"03fa168916f17b85591e6793bd8ef707d90e25c1",parent:"1ba95608f8da33a9bd0b21a94faf88b70f021a24",default:"OFF",
 status:"PASS same-frame image, geometry and fewer draws. HOLD sustained FPS, idle tail and general integration.",
 browser:browser.a.browser,quality:"Q1 1280x720 1x, adaptive off. Same synthetic meadow spawn and input targets. Single sequential timed A/B.",
 measured:"10 s idle UI. Walk is first keydown to last keyup including reversals. Draw and triangle medians cover reflection, shadows and primary together. Idle renderMs and simMs are medians, walk perFrame CPU is arithmetic mean. No replay during timing.",
 proof:"B untimed, same fixed step and camera. Original, original repeat, then batched. RGB compares the framebuffer after all passes. First reference can inherit earlier scene state. No geometry edits, no time controls.",
 sameFrame:{fixed:p.tick,stats:p.stats,passes,draw:[p.ref.draw,p.replay.draw],triangles:[p.ref.tri,p.replay.tri],diff:p.diff,noise:p.noise},
 relative:{idle:effects(a.idle,b.idle),walk:effects(a.walk,b.walk),meanRenderWalkPct:relative(a.walk.perFrame.render,b.walk.perFrame.render)},
 crossed,tideGrounded:tide.walk.allGrounded,
 notRun:["Android","user saves","full lift cycle or train and emergency brake","full journey or closed service","sustained performance","every camera angle","isolated reflection texture readback"],
 rows},null,2));
