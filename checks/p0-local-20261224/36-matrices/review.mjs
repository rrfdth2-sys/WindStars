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
 const ms=["primaryWorldMs","mirrorWorldMs","native","mask","tree","warm","control","motion","stream","kinematic","sim","render","frame","hitTime"];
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
assert.deepEqual({...flags.flags,VITE_WS_PRIVATE_M03_FRAME_MATRICES:"1"},changed.flags);assert.equal(flags.flags.VITE_WS_PRIVATE_M03_WATER_SAMPLES,"1");
assert(!changed.flags.VITE_WS_PRIVATE_P0_NEAR&&!changed.flags.VITE_WS_PRIVATE_P0_FIXED33);
assert.equal(flags.flags.VITE_WS_PRIVATE_P0_STATION_SELF,"1");
assert.equal(flags.flags.VITE_WS_PRIVATE_M03_STATIC_SUBMIT,"1");
assert.equal(flags.flags.VITE_WS_PRIVATE_P0_RENDER34,"1");assert(!flags.flags.VITE_WS_PRIVATE_M03_FRAME_MATRICES&&!changed.flags.VITE_WS_PRIVATE_M03_MIRROR_SUBMIT);
for(const t of [browser.pair]){assert.equal(t.status,"PASS");assert.equal(t.quality,1);assert.equal(t.adaptive,false);assert.equal(t.deviceScaleFactor,1)}
const check=get("patch-check.json");assert(check.applied&&check.reversed);
const inputs=["web-query-meadow.json","web-opt-meadow.json","web-query-tide.json","web-opt-tide.json"].map(get);
const [start,next,lower,under]=inputs;assert.equal(start.seed,next.seed);assert.equal(lower.seed,under.seed);
const rows=inputs.map(x=>{
 const s=calculate(x),g=s.guard,d=s.walk.sum;
 assert.equal(x.status,"PASS");assert.equal(g.old,8);assert.deepEqual(x.before.hashes,x.after.hashes);
 assert(!g.fallback&&g.locked&&g.forgeBuffers.every(Boolean)&&g.rest&&g.steps===g.restored&&!g.bypass);
 assert.equal(d.frames,s.walk.intervals);assert.equal(d.step,d.controllerCalls);
 assert(x.travel.rows.every(t=>t[1]===t[11]&&!t[7]&&!t[8]&&t[9]));
 assert.deepEqual(x.final.res,[1280,720]);assert.match(s.gpu,/RX 7700S/);
 {
  assert.equal(x.idle.captureMs,10000);assert.equal(x.idle.renderScale,1);
  const index=k=>x.idle.fields.indexOf(k);
  assert(x.idle.frameValues.every(row=>row[index("solverCalls")]===row[index("fixed")]&&row[index("fixed")]===row[index("steps")]));
 }if(x.site==="tide"){assert.equal(g.board,"ride");assert.equal(g.exit,"walk");assert.equal(g.playerBody,"true")}
 assert.deepEqual(x.source,x.mode==="opt"?changed.inventory:flags.inventory);
 return s;
});

const [a,b,low,high]=rows;
assert(rows.every(x=>x.gpu===a.gpu));
const delta=(x,y)=>+((y/x-1)*100).toFixed(2);
function effect(u,v){
 return {idleFPS:delta(u.idle.fps,v.idle.fps),idleP95:delta(u.idle.p95ms,v.idle.p95ms),
   walkFPS:delta(u.walk.fps,v.walk.fps),walkP95:delta(u.walk.p95ms,v.walk.p95ms),
   walkCPU:delta(u.walk.perFrame.render,v.walk.perFrame.render),walkSim:delta(u.walk.perFrame.sim,v.walk.perFrame.sim)};
}
function matrix(t,surface,reuse,frames){
 return t.primaryPass===frames&&t.mirrorPass===(surface?frames:0)&&t.primaryWorld===(surface&&reuse?0:frames)&&t.mirrorWorld===(surface?frames:0);
}
const equal=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
function compare(p,surface){
 const {old,ref,replay}=p;
 assert.equal(p.tick,p.after);assert.equal(p.visible[0],p.visible[1]);
 for(const t of [old,ref,replay]){
  assert.equal(t.draw,Object.values(t.bins).reduce((x,y)=>x+y.draw,0));
  assert.equal(t.tri,Object.values(t.bins).reduce((x,y)=>x+y.tri,0));
  assert.deepEqual(t.reflection,surface?[512,320,0]:null);assert(t.rgb.max>t.rgb.min);
  if(surface)assert(t.tex.max>t.tex.min);
  for(const k of ["camera","proj","mirror","projection"])assert.deepEqual(t[k],ref[k]);
 }
 assert.equal(p.diff.pixels,1280*720);if(surface)assert.equal(p.texture.pixels,512*320);else assert.equal(p.texture,null);
 const zero=x=>x.changed===0&&x.alpha===0&&x.max===0;
 return {step:p.tick,bank:p.bank,counts:[ref.observedWorld,replay.observedWorld],draw:[ref.draw,replay.draw],tri:[ref.tri,replay.tri],
   before:ref.bins,after:replay.bins,diff:p.diff,texture:p.texture,noise:p.noise,textureNoise:p.textureNoise,
   waterVisible:[old,ref,replay].map(t=>t.visibility.passed),restored:p.visible,
   samePixels:[p.diff,p.noise,...(surface?[p.texture,p.textureNoise]:[])].every(zero)&&equal(ref.tex,replay.tex)&&equal(ref.rgb,replay.rgb),
   sameSubmissions:equal(old.bins,ref.bins)&&equal(ref.bins,replay.bins),
   matrixPass:matrix(old.observedWorld,surface,false,1)&&matrix(ref.observedWorld,surface,false,1)&&matrix(replay.observedWorld,surface,true,1)};
}
const pairs=[compare(next.profile,true),compare(next.shore,true),compare(under.profile,false)];
const guards={paired:pairs.every(t=>t.samePixels&&t.sameSubmissions&&t.matrixPass),
 crossings:[a,b].every(o=>o.walk.x0.length>=3&&o.walk.x0.every(z=>z[1])),
 underground:[low,high].every(o=>o.walk.allGrounded),water:pairs[1].waterVisible.every(Boolean),
 matrices:rows.every(x=>[x.idle,x.walk].every(p=>matrix(p.sum,x.site==="meadow",x.mode==="opt",p.sum.frames)))};
const status=Object.values(guards).every(Boolean)?"PASS paired views, matrix counts and short route checks. HOLD sustained performance and formal integration.":"HOLD review guard details.";
console.log(JSON.stringify({stage:"P0-36",base:"f853b82a3d76727992b400f8ae752fe51e89f0f7",upstream:"e47e9999281e6e4115305f9a882214ffbfaa4eee",default:"OFF",status,guards,
 browser:browser.pair.browser,quality:"Windows RX 7700S Q1, 1280 x 720 at 1x, adaptive off. P0-35 water samples active, matrix flag OFF (query) / ON (opt).",
 scope:"One sequential full-world test. Grass OFF then ON, Tide ON then OFF. Separate contexts. Built-in 10 s idle samples, cumulative idle counters include UI dispatch. Walk from first movement keydown to last keyup including reversals. Draw and triangle medians include all passes. Per-frame CPU means nest matrix timings.",
 proof:"After timing on ON variant, compare no reuse twice and then reuse at the same step. Water sampling remains active on both. Read actual reflected color only where present. Diagnostic shoreline uses the same mounted scene without warping the player.",
 relative:{meadow:effect(a,b),tide:effect(low,high)},pairs,
 notRun:["Android","live user saves","full train journey, emergency brake and lift cycle","long-term performance","independent GPU time","separate shadow map readback"],rows},null,2));
