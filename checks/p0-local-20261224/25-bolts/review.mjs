// Offline verifier. Recompute gates without Vite, Rapier, a browser, models or saves.
import {readFileSync as read,writeFileSync as write} from "node:fs";
import {createHash} from "node:crypto";
import {isDeepStrictEqual as eq} from "node:util";
import {fileURLToPath} from "node:url";
import {dirname,join} from "node:path";
import assert from "node:assert/strict";
const dir=dirname(fileURLToPath(import.meta.url));
const sha=b=>createHash("sha256").update(b).digest("hex");
const digest=x=>sha(JSON.stringify(x)),get=k=>JSON.parse(read(join(dir,k+".json")));
const status=x=>x?"PASS":"HOLD",peak=x=>Math.max(...x);
const raw=read(join(process.env.P0_ORIGINAL??join(dir,"../24-forge100"),"base.json"));
assert.equal(sha(raw),"27a19617362cd1fcd784c6c3c3394cf1f13221904b1028154fefb173e163bb5d");
const ref=JSON.parse(raw),p=get("proof"),a=get("base"),b=get("mask"),u=get("base-touch"),v=get("mask-touch");
const stats=x=>{const y=[...x].sort((p,q)=>p-q),n=x.length;
 return {n,mean:x.reduce((p,q)=>p+q,0)/n,p50:y[Math.ceil(n*.5)-1],p95:y[Math.ceil(n*.95)-1]}};
function describe(t){
 const near=t.run.slice(1,49);
 assert.equal(t.run.length,56);
 assert(t.run.every(([n,d])=>n<=637&&d===(t.mode==="mask"?n:0)));
 const n=new Set(near.map(([c])=>c));assert.equal(n.size,1);
 const active=["predicted","close","end"].map((tag,i)=>{
  const {sample,all}=t.use[tag],[considered,suppressed]=t.run[[0,48,55][i]];
  return {tag,publicSample:sample,publicForge:all,considered,suppressed,solveSample:sample-suppressed,solveForge:all-suppressed};
 });
 return {mode:t.mode,stock:t.stock,segment:t.segment,active,memoryBytes:{packed:t.memory.packed,
  mountRSS:t.memory.after.rss-t.memory.before.rss,mountHeap:t.memory.after.heapUsed-t.memory.before.heapUsed},
  rawNearMS:stats(near.map(r=>r[2])),includingTogglesMS:stats(near.map(r=>r[3])),instrumentedMS:stats(t.trace.slice(1,49))};
}
const identical=keys=>keys.every(k=>eq(a[k],b[k])&&eq(a[k],ref[k]));
const probes=get("probes"),tie=get("tie");
const gates={
 solids:status(p.registered===52211&&p.bolts===644&&p.plates===322&&p.corners===5152&&p.minRoundedM>0&&p.minExactM>0),
 handleVisibility:status(p.first===644&&p.outer===644&&p.both===644&&p.exclusive===644),
 initialTiePreservedByDisable:status(eq(tie.original.ties,tie.disabled.ties)),
 initialTieRestored:status(eq(tie.original,tie.restored)),
 fullDeletionEquivalent:status(p.exclusive===0&&p.both===0),
 stockAndRender:status(identical(["stock","count","fixed","visualHash","original","segment","meshCount","faces","pilot"])&&a.segment===5011&&a.count===52211&&a.meshCount===0&&!a.pilot),
 interior:status(identical(["interior"])&&a.interior.hit===2592&&a.interior.total===2592),
 railCivilClearance:status(identical(["tests","wheel","civil"])&&!a.tests.failures),
 allProbesIncludingFloors:status(probes.every(r=>r===probes[0])&&probes[0]==="14ff990cf94dcdcb657178f31a5f50613157d0278ebbf40fbeda20cd402acc26"),
 controller:status(identical(["move"])&&a.move.length===48),
 drop:status(identical(["drop"])&&a.drop.length===48),
 preheatAndEdges:status(identical(["use"])&&a.use.far.sample===0&&a.use.predicted.sample>0&&a.use.end.steps===56&&a.use.solver.restored===56&&a.use.solver.bypass===0),
 restoredQueries:status(eq(a.post,b.post)&&a.post.both===644&&a.post.n===644)
};
const body=a=>a.actors.map(({frames,...r})=>r);
assert.deepEqual(body(u),body(v));assert.deepEqual(u.skipped,v.skipped);
assert.deepEqual(u.envelope,v.envelope);
const gap=(p,q)=>Math.hypot(...p.map((x,i)=>x-q[i]));
const actors=u.actors.map((actor,i)=>{
 const y=v.actors[i],f=actor.frames;
 const pairs=f.map((x,k)=>[x,y.frames[k]]);
 const bolt=f.flatMap(x=>x.contacts.filter(r=>r.type==="bolt").map(r=>({step:x.step,...r})));
 const omitted=y.frames.flatMap(x=>x.contacts.filter(r=>r.type==="bolt"));
 const differs=k=>pairs.findIndex(([x,z])=>!eq(x[k],z[k]))+1;
 return {kind:actor.kind,s:actor.s,gap:actor.gap,ccd:actor.ccd,initialGapM:[actor.dp,actor.db],
  firstContactDifference:differs("contacts"),firstPositionDifference:differs("p"),firstVelocityDifference:differs("v"),
  firstRotationDifference:differs("q"),firstAngularDifference:differs("a"),
  manifolds:bolt.length,maskedBoltManifolds:omitted.length,solverContacts:bolt.reduce((n,r)=>n+r.solve.length,0),
  positiveImpulses:bolt.flatMap(r=>r.d).filter(d=>d[1]>0).length,maxImpulse:peak([0,...bolt.flatMap(r=>r.d.map(t=>t[1]))]),
  maxDeltaM:peak(pairs.map(([x,z])=>gap(x.p,z.p))),maxDeltaMps:peak(pairs.map(([x,z])=>gap(x.v,z.v)))};
});
gates.focusInput=status(eq(body(u),body(v))&&!u.skipped.length&&actors.length===6&&actors.every(x=>x.initialGapM.every(n=>n>0))&&
 eq(u.sealed,v.sealed)&&eq(u.solver,v.solver)&&[u,v].every(a=>a.dt===Math.fround(1/60)&&a.stats.length===6&&a.actors.every(t=>t.frames.length===6)&&a.sealed.buffers.every(Boolean)&&!a.sealed.fallback&&!a.solver.bypass));
gates.contacts=status(actors.every(x=>!x.firstContactDifference));
gates.posesAndVelocities=status(actors.every(x=>!x.firstPositionDifference&&!x.firstVelocityDifference&&!x.firstRotationDifference&&!x.firstAngularDifference));
const summary={release:"HOLD",world:"P0-23 solid boxes. Test-only native temporary mask. No service or live change.",
 gates,base:describe(a),mask:describe(b),envelope:u.envelope,actors};
if(process.argv[2]==="--capture")write(join(dir,"summary.json"),JSON.stringify(summary,null,2)+"\n",{flag:"wx"});
else assert.deepEqual(summary,get("summary"));
console.log(gates,actors.map(x=>[x.kind,x.s,x.solverContacts,x.positiveImpulses,x.maxDeltaM]));
