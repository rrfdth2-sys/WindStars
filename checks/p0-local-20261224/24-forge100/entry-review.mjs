// Compact the sole paired entry capture. Keep fixed-step timing and hashes.
// No raw saves, images, private models or unrestricted logs.
import fs from "node:fs";
import {createHash} from "node:crypto";
import {dirname,join} from "node:path";
import {fileURLToPath} from "node:url";
import {isDeepStrictEqual as eq} from "node:util";
import assert from "node:assert/strict";
const dir=dirname(fileURLToPath(import.meta.url));
const sha=b=>createHash("sha256").update(b).digest("hex"),digest=x=>sha(JSON.stringify(x));
const read=p=>JSON.parse(fs.readFileSync(p)),local=name=>read(join(dir,name+".json"));
const put=(name,d)=>fs.writeFileSync(join(dir,name+".json"),JSON.stringify(d,null,2)+"\n",{flag:"wx"});
const [flag,raw,path]=process.argv.slice(2),cap=flag==="--capture";
const probeFile=(cap?path:flag)??join(dir,"../22-dock/a21-probes.json");
assert.equal(sha(fs.readFileSync(probeFile)),"61a32fc40e7f699b23aa0d832b34ccaf4b5528748c615cec5bf3bc4b2fd21f82");
const refs=read(probeFile),meta=local("forge-build");
const pick=(x,keys)=>Object.fromEntries(keys.split(" ").map(k=>[k,x[k]]));
const plain=s=>pick(s,"gpu res lost ready steps sealed owners shaft yard jade");
const noIDs=p=>p.map(r=>({...r,hit:r.hit?pick(r.hit,"owner toi normal"):null}));
const stats=x=>{if(!x.length)return null;const a=[...x].sort((a,b)=>a-b),n=x.length;
 return {n,mean:x.reduce((a,b)=>a+b,0)/n,p50:a[Math.ceil(.5*n)-1],p95:a[Math.ceil(.95*n)-1]}};
const grade=b=>b?"PASS":"HOLD";
if(cap){
 const d=read(raw);
 assert.equal(d.status,"COLLECTED");assert.deepEqual(d.samples.map(x=>x.tag),["a23","b24"]);
 const rows=d.samples.map(s=>{
  const x=s.audit;
  const motions=x.steps.map(r=>({...r,contacts:r.contacts.map(c=>c.slice(1))}));
  const faults=x.probes.flatMap((q,i)=>eq(refs[i],q)?[]:[{i,hit:q.hit}]);
  const frames=x.frames.filter(r=>r[0]>0);
  return {...pick(s,"tag before after seed inventory image"),boot:plain(s.boot),end:plain(s.end),errors:s.errors.length,faults:s.faults.length,
   ...pick(x,"events probeStep solver sweeps"),frames,finish:x.end,probeHash:digest(x.probes),count:x.probes.length,probeDiff:faults,
   geometryProbeHash:digest(noIDs(x.probes)),trajectory:digest(x.steps),motion:digest(motions),
   sequence:x.steps.map(r=>r.n),air:x.steps.filter(r=>!r.ground).map(r=>r.n),
   controls:x.steps.filter(r=>r.riding||r.held).length,
   xyz:x.steps.map(r=>r.after),edges:x.streams.map(r=>pick(r,"step prior current"))};
 });
 put("entry",{browser:d.browser,scope:"Synthetic meadow, sealed non-service segment. Not an underground ride.",frames:["completed steps","rAF timestamp ms","JS heap bytes if available"],rows});
}
const data=local("entry"),[a,b]=data.rows;
function inspect(s,i){
 const x=s.finish,idx=x.sealed.steps,seq=s.sequence;
 const stock=i?49666:52211;
 const validate=q=>q.ready==="1"&&!q.lost&&eq(q.res,[1280,720])&&q.gpu.includes("SwiftShader")&&q.sealed.parts===52211&&
  q.sealed.endBuffers===2&&!q.sealed.routable&&q.owners===3&&q.shaft.closed&&q.shaft.cap.hit>0&&!q.jade&&!q.yard.grant&&
  !q.yard.occupied&&q.yard.receiver.closed&&!q.yard.receiver.authority&&q.yard.receiver.bufferSolid&&q.yard.receiver.bufferEnabled&&!q.yard.receiver.donorMounted;
 const gates={
  entry:grade(validate(s.boot)&&validate(s.end)&&eq(s.boot.yard.mine,s.end.yard.mine)&&!s.errors&&!s.faults&&!s.controls&&eq(s.inventory,meta[i].inventory)),
  full:grade(x.count===66225+stock-52211&&x.sealed.total===stock&&eq(x.sealed.buffers,[true,true])&&!x.sealed.fallback),
  physics:grade(idx===72&&seq.length===idx&&seq.every((n,k)=>n===k+1)&&[x.sealed.controllers,x.solver.restored,x.local.steps,s.solver.length,s.sweeps.length].every(n=>n===idx)&&
   x.solver.scans===1414*(1+idx)&&!x.solver.bypass),
  oldKeys:grade(s.before.length===8&&eq(s.before,s.after)&&eq(a.before,s.before)&&a.seed===s.seed),
  exactProbes:grade(s.probeStep===24&&s.count===81&&s.probeHash===digest(refs)&&s.probeDiff.length===0),
  ownerDistanceNormals:grade(s.probeStep===24&&s.count===81&&s.geometryProbeHash===digest(noIDs(refs))),
  control:grade(eq(s.events,[[30,"keydown","KeyD"],[42,"keyup","KeyD"],[48,"keydown","KeyA"],[66,"keyup","KeyA"]])&&
    eq(s.edges.filter(r=>r.step>30).map(r=>[r.prior,r.current]),[["-1,3","0,3"],["0,3","-1,3"]]))
 };
 const gaps=s.frames.slice(1).map((f,i)=>f[1]-s.frames[i][1]),raf=stats(gaps);
 const tail=s.frames.filter(f=>f[0]>=30);
 const steady=stats(tail.slice(1).map((f,i)=>f[1]-tail[i][1]));
 const capture=s.frames.find(f=>f[0]===30)?.[1]-s.frames.find(f=>f[0]===24)?.[1];
 return {afterCaptureMS:steady,afterCaptureHz:steady?1000/steady.mean:null,frame24to30MS:capture,tag:s.tag,gates,stock:x.count,forge:x.sealed.total,activeForge:x.sealed.active,builds:x.sealed.fullIndexes,
   rawSolverMS:stats(s.solver),rawSolverSteadyMS:stats(s.solver.slice(1)),preheatMS:stats(s.sweeps),
   frameSteps:s.frames.map(f=>f[0]),raf,observedHz:raf?1000/raf.mean:null,probeDifferences:s.probeDiff.length,
   air:s.air,swaps:s.edges.map(r=>r.step)};
}
const rows=data.rows.map(inspect);
const gates={assets:grade(meta.every(r=>r.retained===70&&r.inventory.files===93)&&meta[0].assets===meta[1].assets&&meta[0].hooks===meta[1].hooks),
 image:grade(eq(a.image,b.image)&&a.image.w===1280&&a.image.h===720&&a.image.nonempty&&!a.image.error&&a.image.steps===24),
 frames:grade(rows[0].raf&&rows[0].raf.n>=2&&eq(rows[0].frameSteps,rows[1].frameSteps)),
 exactTrajectory:grade(a.trajectory===b.trajectory),motionWithoutHandles:grade(a.motion===b.motion),
 edges:grade(eq(a.edges,b.edges)),sameInput:grade(eq(a.events,b.events))};
const report={release:"HOLD",browser:data.browser,gates,rows,scope:data.scope,
 maxPositionDeltaM:Math.max(...a.xyz.map((p,i)=>Math.hypot(...p.map((x,j)=>x-b.xyz[i][j])))),
 windows:"NOT RUN",android:"NOT RUN",riding:"NOT RUN"};
if(cap)put("entry-review",report);else assert.deepEqual(report,local("entry-review"));
console.log(JSON.stringify(report));

if(!cap){
 const replay=data.rows.map(t=>{
  const probes=structuredClone(refs);
  for(const {i,hit} of t.probeDiff)probes[i].hit=hit;
  assert.equal(digest(probes),t.probeHash);
  return probes;
 });
 const changes=(a,b)=>{
  const count=fn=>a.filter((r,i)=>!eq(fn(r.hit),fn(b[i].hit))).length;
  return {owner:count(h=>h?.owner),module:count(h=>h?.owner.replace(/:\d+$/,"")),id:count(h=>h?.id),
   geometry:count(h=>h?[h.toi,h.normal]:null)};
 };
 const [first,second]=replay;
 console.log("Strict receipt unchanged. Differences by field",changes(refs,first),changes(refs,second),changes(first,second));
}
