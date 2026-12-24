// Offline verifier for the public, stripped P0-30 evidence. No builds or users' profiles.
import fs from "node:fs";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
const file=p=>fs.readFileSync(new URL(p,import.meta.url));
const load=p=>JSON.parse(file(p));
const hash=b=>createHash("sha256").update(b).digest("hex");
const r=x=>{const y=Math.round(x*1000)/1000;return Object.is(y,-0)?0:y}; // JSON serializes signed zero as 0
const p95=a=>[...a].sort((a,b)=>a-b)[Math.ceil(.95*a.length)-1];
const a=load("29-ordinary.json"),b=load("30-civil.json"),survey=load("30-plan.json");
assert.equal(a.visualHash,b.visualHash);assert.equal(a.stock,28813);
assert.equal(b.stock,a.stock-survey.source+survey.after);
assert.equal(b.stock,survey.stock);
assert.equal(survey.corners,survey.source*8);
assert.equal(b.clear.failures.length,0);
assert.equal(b.clear.rays,215);
assert.equal(a.shell.meshes,b.shell.meshes);
assert.equal(a.kept.steel,b.kept.steel);
for(const d of Object.values(survey.byKind)){
 assert(d.source===2979&&d.protected===94&&d.maxExtraY<=.035&&d.maxExtraZ<=.055&&d.maxRun<=9);
}
assert.deepEqual(a.sameSeal,b.sameSeal);
const native=[a,b].map(x=>{
 assert.equal(x.visualParts,52211);assert.equal(x.dt,Math.fround(1/60));
 assert(x.finish.buffers.every(Boolean)&&!x.finish.fallback);
 assert.equal(x.finish.steps,160);
 assert(x.walk.length===4&&x.walk.every(w=>w.canStand&&w.rows.at(-1)[2]>1&&w.rows.at(-1)[0]&&!w.rows.at(-1)[4]));
 assert.equal(x.stats.failures.length,0);
 assert(x.drives.length===4&&x.drives.every(d=>d.deny&&d.braking&&d.final[2]===0&&!d.final[4]&&d.final[3]===d.order.toUpperCase()));
 assert(x.save.length===11&&x.save[0].accepted&&x.save.slice(1).every(s=>!s.accepted)&&x.save.every(s=>s.writes===0));
 const frames=x.walk.flatMap(w=>w.rows);
 return {mode:x.mode,stock:x.stock,start:x.start.active,end:x.finish.active,visual:x.visualParts,
  grounded:frames.filter(f=>f[0]).length,wall:frames.filter(f=>f[1]).length,overlap:frames.filter(f=>f[4]).length,
  support:x.stats.wheel,sweeps:x.stats.sweeps,brakes:x.drives.length,invalidRejected:x.save.length-1};
});
const full=["ordinary","civil"].map(mode=>load(mode+".build.json"));
const {VITE_WS_PRIVATE_P0_FORGE_CIVIL:on,...flags}=full[1].flags;
assert.equal(on,"1");assert.deepEqual(flags,full[0].flags);assert.equal(full[0].noncodeSHA256,full[1].noncodeSHA256);
const access=load("nonintrusive.json");
assert.equal(access.status,"PASS");
const live=access.cases.map(c=>{
 const st=c.pre.cells,q=c.final.cells,s=c.census;
 assert(c.site==="tide"&&c.status==="PASS"&&!st.fallback&&!q.fallback&&st.active===q.active);
 assert.equal(st.active,s.buckets.forge.enabled);assert.equal(q.total,s.buckets.forge.all);
 assert.equal(s.masked,c.final.solver.masked);assert(c.final.cells.steps>=s.step+12);
 assert.equal(c.final.solver.bypass,0);assert.deepEqual(c.before.hashes,c.after.hashes);
 assert(c.final.cells.buffers.length===2&&c.final.cells.buffers.every(Boolean));
 assert.equal(c.final.sealed.routable,false);
 const f=s.buckets.forge,o=s.buckets.outsideForge;
 return {mode:c.mode,step:s.step,masked:s.masked,forge:[f.all,f.enabled],nonForge:[o.all,o.enabled],
  enabled:f.enabled+o.enabled,regions:Object.fromEntries(Object.entries(s.buckets).map(([k,v])=>[k,[v.all,v.enabled]]))};
});
assert.deepEqual(live.map(x=>x.mode),["ordinary","civil"]);
const trials=[];
for(const site of ["meadow","tide"]){
 const rows=["ordinary","civil"].map(mode=>load("web-"+mode+"-"+site+".json"));
 assert.equal(rows[0].seed,rows[1].seed);
 for(const [i,c] of rows.entries()){
  c.idle.frames=c.idle.frameValues.map(row=>Object.fromEntries(c.idle.fields.map((k,j)=>[k,row[j]])));
  assert.equal(c.site,site);assert.equal(c.mode,full[i].kind);assert.deepEqual(c.source,full[i].inventory);
  assert.deepEqual(c.errors,[]);assert.deepEqual(c.faults,[]);assert.equal(c.status,"PASS");
  const event=n=>c.events.find(e=>e.stage===n)?.data;
  const initial=event("entry"),pic=event("first-frame"),stop=event("walking-end");
  assert(/RX\s*7700S/.test(initial.gpu)&&!(/software|swiftshader/i.test(initial.gpu)));
  assert.deepEqual(c.before.hashes,c.after.hashes);assert.equal(c.before.unchanged,8);assert.equal(c.before.quality,1);
  assert.equal(c.idle.renderScale,1);assert.deepEqual(pic.res,[1280,720]);assert(pic.nonempty&&!pic.error);
  for(const q of [initial,c.afterIdle,c.afterWalk]){
   assert(q.sealed.parts===52211&&!q.sealed.routable&&q.owners===3&&q.shaft.noPublicRouting&&!q.yard.grant);
   assert(q.yard.receiver.bufferSolid&&q.yard.receiver.bufferEnabled&&!q.yard.receiver.authority);
   assert(!q.cells.fallback&&q.cells.total===native[i].stock&&q.cells.buffers.length===2&&q.cells.buffers.every(Boolean));
  }
  const f=c.idle.frames;
  assert(f.every(x=>x.steps===x.fixed&&x.fixed===x.solverCalls&&x.draw>0));
  const {keys,rows:motion, end}=c.travel;
  assert(keys.length===8&&motion.every(q=>!q[7]&&!q[8]&&q[9])&&end>=keys.at(-1)[2]);
  // Include the first key-down interval, all reversals, up to the last
  // sampled frame preceding final key-up. No selecting the fastest frames.
  const trip=motion.slice(keys[0][2]-1,keys.at(-1)[2]);
  const ms=trip.slice(1).map((q,j)=>q[0]-trip[j][0]);
  const steps=trip.slice(1).map((q,j)=>q[1]-trip[j][1]);
  const travelM=trip.slice(1).reduce((n,q,j)=>n+Math.hypot(q[2]-trip[j][2],q[4]-trip[j][4]),0);
  assert(ms.length>3&&ms.every(d=>d>0)&&travelM>1);
  const mid=event("board"),out=event("exit");
  const aboard=!!(mid&&out&&mid.capsule==="false"&&mid.phase==="ride"&&out.phase==="walk"&&out.capsule==="true"&&out.ground);
  const t=c.idle.stats;
  // The first observer used a wrapped unbounded query. Its results are
  // rejected, not used as active counts. Preserve the post-sample fallback.
  const snap=c.census,bk=snap.buckets;
  assert.equal(c.final.cells.fallback,"forEachCollider");
  assert.equal(bk.forge.all,native[i].stock);assert.equal(bk.forge.enabled,c.final.cells.total);
  assert(snap.step>c.afterWalk.cells.steps&&c.final.cells.steps>=snap.step);
  assert.equal(c.afterWalk.solver.bypass,0);
  if(site==="tide"){
   assert.equal(live[i].forge[1],c.afterWalk.cells.active);
   assert.equal(live[i].masked,c.afterWalk.solver.masked);
  }
  const total=k=>f.reduce((a,b)=>a+b[k],0);

  trials.push({site,mode:c.mode,observer:"HOLD after timings",maskedDuringWalk:c.afterWalk.solver.masked,entryActive:initial.cells.active,idleActive:c.afterIdle.cells.active,travelActive:c.afterWalk.cells.active,worldColliders:t.colliders.p50,
   idle:{solverMsPerStep:r(total("solver")/total("steps")),sumSteps:total("steps"),simMsFrame:r(total("sim")/f.length),renderMsFrame:r(total("render")/f.length),n:f.length,fps:r(t.fps),p95:r(t.raf.p95),solverP50:r(t.solver.p50),solverP95:r(t.solver.p95),drawP50:t.draw.p50,triP50:t.tri.p50,fixed:[...new Set(f.map(x=>x.steps))]},
   walk:{n:ms.length,fps:r(1000*ms.length/ms.reduce((n,x)=>n+x,0)),p95:r(p95(ms)),steps:[...new Set(steps)],travelM:r(travelM),
    y:[r(Math.min(...trip.map(x=>x[3]))),r(Math.max(...trip.map(x=>x[3])))],air:trip.filter(x=>!x[5]).length,stopGround:stop.ground},
   ride:site==="tide"?(aboard?"PASS":"NOT RUN"):"n/a",startXYZ:event("position").xyz.map(r),pixelStep:pic.fixed,sameFirstRGB:pic.rgb===rows[0].events.find(e=>e.stage==="first-frame").data.rgb});
 }
}
const results={native,trials,live,forge:{initial:52211,before:a.stock,after:b.stock,dropPct:r((1-b.stock/52211)*100),vs29Pct:r((1-b.stock/a.stock)*100)}};
if(fs.existsSync(new URL("manifest.json",import.meta.url))){
 const m=load("manifest.json");for(const [k,h] of Object.entries(m.files))assert.equal(hash(file(k)),h,k);
 assert.deepEqual(load("summary.json"),results);
}
console.log(JSON.stringify(results,null,2));
