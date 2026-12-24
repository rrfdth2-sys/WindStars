// Run from P0 after the pinned local probes. Only test coordinates, counters
// and hashes are exported. There is no save payload, browser profile or map.
import fs from "node:fs";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
const dir="checks/p0/21-queries/",work="checks/p0/work/",read=fs.readFileSync;
const sha=b=>createHash("sha256").update(b).digest("hex"),hash=o=>sha(JSON.stringify(o));
const json=p=>JSON.parse(read(p)),pin=t=>json("checks/p0/21-"+t+".build.json");
const raw=t=>work+"21-run-"+t+"/receipt.json";
const run=t=>{const r=json(raw(t));assert.equal(r.status,"PASS");return r};
const source=run("source"),guard=run("guard"),pair=run("compare");
const [left,right]=pair.cases;
const sample=(a,name)=>a.events.find(e=>e.stage===name).data;
const [trace,witness]=[source,guard].map(r=>r.cases[0]);
const sets=[trace,witness,left,right];
const shot=sample(left,"visible-frame");
assert.equal(shot.fixed,24);
const builds=Object.fromEntries(["trace","witness","local","rollback"].map(t=>[t,pin(t)]));
const sorted=x=>[...x].sort();
assert.deepEqual(builds.rollback.inventory,builds.local.base);
assert.equal(builds.rollback.sameAsBase,true);
assert.deepEqual(builds.local.changes,builds.rollback.changes);
assert.deepEqual({...builds.rollback.flags,VITE_WS_PRIVATE_P0_LOCAL_RAYS:"1"},builds.local.flags);
assert.deepEqual(sets.map(x=>x.source),[builds.trace.inventory,builds.witness.inventory,builds.local.base,builds.local.inventory]);
assert.deepEqual(trace.detail.probes,witness.detail.probes);
assert.equal(trace.detail.probes.length,81);
const shape=c=>[c.kind,...c.position,c.r??null,c.hh??null];
const region=(map,center)=>{
  const [x,z]=center.split(",").map(Number);
  const span=[-1,0,1];
  assert.deepEqual(sorted(Object.keys(map)),sorted(span.flatMap(i=>span.map(j=>(x+i)+","+(z+j)))));
  const ids=Object.values(map).flat();assert.equal(ids.length,new Set(ids).size);
  return new Set(ids);
};
function crossings(e){
  assert.equal(e.probeStep,24);assert.equal(e.streams.length,2);
  const changes=[];
  for(const s of e.streams){
    const old=region(s.old,s.from),cur=region(s.current,s.to);
    const delta=(x,y)=>sorted([...x].filter(k=>!y.has(k)));
    const put=s.ops.filter(x=>x.name==="createCollider"),gone=s.ops.filter(x=>x.name==="removeCollider");
    assert.equal(s.to,Math.floor(s.p[0]/32)+","+Math.floor(s.p[2]/32));
    assert.equal(s.n-old.size,66177);assert.equal(s.after-cur.size,66177);
    assert.deepEqual(delta(cur,old),sorted(put.map(x=>x.id)));
    assert.deepEqual(delta(old,cur),sorted(gone.map(x=>x.id)));
    assert.equal(put.length+gone.length,s.ops.length);
    for(const [map,ops] of [[s.old,gone],[s.current,put]]){
      for(const x of ops){
        assert(x.enabled&&!x.sensor&&x.body===null);
        assert(["HeightField","Cylinder"].includes(x.kind));
        const key=Object.keys(map).find(k=>map[k].includes(x.id));
        assert.equal(key,Math.floor(x.position[0]/32)+","+Math.floor(x.position[2]/32));
      }
      assert.equal(ops.filter(x=>x.kind==="HeightField").length,3);
    }
    for(const k of Object.keys(s.old))if(s.current[k])assert.deepEqual(s.old[k],s.current[k]);
    const full=e.builds.filter(b=>b.stream===s.seq);assert.equal(full.length,1);
    assert(full[0].invalid&&full[0].source==="Physics.stream"&&full[0].step===s.step&&full[0].n===s.after);
    changes.push([s.from,s.to,s.n,s.after,put.length,gone.length]);
  }
  assert.deepEqual(changes,[["-1,3","0,3",66225,66219,12,18],["0,3","-1,3",66219,66225,18,12]]);
  const [east,west]=e.streams;
  assert.deepEqual(east.current,west.old);
  for(const [a,b] of [["createCollider","removeCollider"],["removeCollider","createCollider"]]){
    const group=(s,k)=>sorted(s.ops.filter(x=>x.name===k).map(x=>JSON.stringify(shape(x))));
    assert.deepEqual(group(east,a),group(west,b));
  }
  for(const r of e.builds)assert.equal(r.fullBefore+1,r.fullAfter);
  for(const r of e.frames){
    assert(r.solver===r.restored&&r.bypass===0);
    assert.equal(r.n,{"-1,3":66225,"0,3":66219}[r.center]);
  }
  return changes;
}
const t=trace.detail,w=witness.detail;
const inventory=crossings(t);
assert.deepEqual(crossings(w),inventory);
const layout=({from,to,n,after,old,current,ops})=>({from,to,n,after,old,current,ops});
assert.deepEqual(t.streams.map(layout),w.streams.map(layout));
const counts=e=>Object.fromEntries([...new Set(e.builds.map(b=>b.source))].map(s=>[s,e.builds.filter(b=>b.source===s).length]));
const camera="src/physics.ts:406",deck="src/cartography/m02-unified-yard.local.ts:124",player="0000000000000000";
const first=t.builds.find(b=>b.source==="castRayAndGetNormal");
const picks=new Set([first.frame,...t.streams.map(s=>s.frame)]);
const selected=t.builds.filter(r=>picks.has(r.frame)).map(r=>({...r,ray:r.request==null?null:t.rays[r.request]}));
for(const b of t.builds.filter(b=>b.request!=null)){
  const q=t.rays[b.request];assert.equal(q.step,b.step);
  assert(!q.invalid&&q.full&&q.box&&q.age>0);
  assert.deepEqual(b.leaves.filter(x=>x.overlap).map(x=>x.id),[player]);
  if(q.site===camera)assert(q.exclude===player&&!q.bounded&&q.max===6.47);
  else assert(q.site===deck&&q.max===.3&&!q.exclude);
}
for(const n of picks){
  const builds=selected.filter(b=>b.frame===n);
  assert.equal(builds.length,2);assert(builds[1].step>builds[0].step);
  assert.equal(builds[1].ray.site,camera);
}
assert(w.rays.every(r=>!r.full&&r.exclude===player&&r.bounded));
for(const q of w.rays.filter(r=>r.site===camera&&r.age))assert.deepEqual(q.near,[[player,true]]);
assert(w.builds.every(b=>b.source==="Physics.stream"||b.source==="step"&&b.age===59));
const failed=json(raw("pair")).cases[0];
assert(failed.status==="HOLD"&&failed.error.includes("final.grounded")&&!failed.after);
assert(!sample(failed,"cross-and-return").final.grounded&&failed.trace.rows.at(-1)[5]);
const pct=(v,p)=>[...v].sort((a,b)=>a-b)[Math.ceil(p*v.length)-1];
const timing=frames=>{
  const n=frames.length,tot=k=>frames.reduce((s,f)=>s+f[k],0),avg=k=>tot(k)/n;
  const dt=frames.map(f=>f.raf);
  return {n,steps:tot("steps"),ms:tot("raf"),fps:1000/avg("raf"),p50:pct(dt,.50),p95:pct(dt,.95),
    complete:tot("queryOtherCalls")+tot("queryStepCalls"),periodic:tot("queryStepCalls"),
    build:avg("queryOther")+avg("queryStep"),solver:avg("solver"),sim:avg("sim"),render:avg("render"),
    frame:avg("frame"),draw50:pct(frames.map(f=>f.draw),.5),tri50:pct(frames.map(f=>f.tri),.5)};
};
function verify(a){
  const {rows,counts,events}=a.trace,{frames}=a.perf;
  assert.deepEqual(sample(a,"visible-frame"),shot);
  assert.equal(sample(a,"entry").gpu,sample(left,"entry").gpu);
  assert(sample(a,"entry").gpu.includes("7700S"));
  assert.equal(a.seed,left.seed);
  assert.equal(a.before.unchanged,8);
  if(a!==failed){assert.equal(a.after.unchanged,8);assert.deepEqual(a.after.hashes,a.before.hashes)}
  assert.deepEqual(a.before.hashes,left.before.hashes);
  assert.equal(a.errors.length+a.faults.length,0);
  const cross=sample(a,"cross-and-return");
  assert(cross.east.xyz[0]>2.1&&cross.west.xyz[0]<-.85&&!cross.final.occupied&&!cross.final.authorized);
  assert.deepEqual(cross.a.mine,cross.final.mine);
  assert.deepEqual(events.map(x=>x.slice(0,2)),[["keydown","KeyD"],["keyup","KeyD"],["keydown","KeyA"],["keyup","KeyA"]]);
  assert.deepEqual(a.perf.resolution,[1280,720]);assert.equal(a.perf.renderScale,1);
  assert.equal(rows.length,frames.length+1);
  assert(rows.every(r=>!r[6]&&!r[7]&&r[8]&&r[1]===r[9]&&r[9]===r[10]&&r[11]===0));
  let step=rows[0][1];const switches=[];let n=66225;
  for(const [i,f] of frames.entries()){
    const r=rows[i+1],x=r[2];step+=6;
    assert.equal(r[1],step);
    assert(f.fixed===6&&f.solverCalls===6&&f.steps===6&&f.draw>0&&f.tri>0);
    assert(Math.abs(r[0]-rows[i][0]-f.raf)<.001);
    assert.equal(counts[i+1][0]-counts[i][0],f.queryOtherCalls+f.queryStepCalls);
    assert.equal(f.colliders,x<0?66225:66219);
    if(n!==f.colliders){n=f.colliders;switches.push([i,step,x,n])}
  }
  assert.deepEqual(switches.map(x=>x[3]),[66219,66225]);
  const start=rows.findIndex(r=>r[2]>.03),turn=rows.findIndex(r=>r[2]>=2.1),end=rows.findIndex((r,i)=>i>turn&&r[2]<=-.85);
  assert(start>=0&&turn>start&&end>turn);
  const route=timing(frames.slice(start,end));
  if(a!==failed)assert(Math.abs(sample(a,"route-intervals").fps-route.fps)<1e-6);
  const release=cross.final.grounded?"PASS":"HOLD";
  if([left,right].includes(a))assert.equal(a.releaseGate,release);
  const q=counts.at(-1).map((x,i)=>x-counts[0][i]);
  const out={mode:a.mode,hash:a.source.sha256,seed:a.seed,gpu:sample(a,"entry").gpu,entryMS:sample(a,"entry").ms,
    full:timing(frames),route,outward:timing(frames.slice(start,turn)),keyWindow:timing(frames.slice(events[0][2],events[3][2])),
    range:[start,turn,end],switches,release,events,air:rows.filter(x=>!x[5]).map(x=>x[1]),last:rows.at(-1).slice(1,6),
    delta:{full:q[0],demand:q[1],ray:q[2],normal:q[3],solverChanges:q[8],invalidated:q[9],stepBuilds:q[4],deferred:q[17]},
    after:a.after?.unchanged??"NOT RUN",atFinalRead:a.final?.yard?.grounded??null};
  if(a!==failed){
    assert.deepEqual(a.final.cells.buffers,[true,true]);
    assert(!a.final.cells.fallback&&!a.final.yard.grant&&a.final.yard.receiver.bufferSolid);
    assert.equal(a.final.solver.restored,a.final.solver.steps);
  }
  return out;
}
const checks=[...sets,failed].map(verify);
const compact=a=>({mode:a.mode,captureStatus:a.status,releaseGate:a.releaseGate,entry:sample(a,"entry").ms,
  pre:{cells:a.pre.cells,solver:a.pre.solver,local:a.pre.local},before:a.before.hashes,after:a.after?.hashes??null,
  cross:sample(a,"cross-and-return"),end:a.final?{cells:a.final.cells,solver:a.final.solver,local:a.final.local,yard:a.final.yard}:null,
  captureMS:a.perf.captureMs,frames:a.perf.frames,trace:a.trace});
const rawBuild=(b,e)=>[b.step,b.frame,b.source,b.fullBefore,b.fullAfter,b.n,b.ms,b.request==null?null:e.rays[b.request].site];
const one=e=>({frames:e.frames.length,builds:counts(e),events:e.builds.map(b=>rawBuild(b,e)),streamHash:hash(e.streams.map(layout)),
  probes:hash(e.probes),rayCount:e.rays.length,allRequests:hash(e.rays),fullTrace:hash(e),first:e.frames[0],last:e.frames.at(-1)});
const motionWindow=(v,k)=>{
  const {events,rows}=v.trace,start=events[0][2],end=events[1][2];
  return {poses:rows.slice(start,Math.min(start+k,end)).map(r=>r.slice(2,5)),start,end,items:v.perf.frames.slice(start-1,Math.min(start+k,end)-1)};
};
const down=[left,right].map(v=>motionWindow(v,100));
const common=Math.min(...down.map(x=>x.items.length));
const [d1,d2]=[left,right].map(v=>motionWindow(v,common));
const distances=d1.poses.map((p,i)=>1000*Math.hypot(...p.map((v,j)=>v-d2.poses[i][j])));
const summary={status:"HOLD",release:"HOLD",capture:"PASS",pairExit:1,
  gates:{native:"PASS",probes81:"PASS",RGB24:"PASS",inventory:"PASS",syntheticFinal8:[left.after.unchanged,right.after.unchanged],
    firstD19:checks.at(-1).release,pairRelease:[left.releaseGate,right.releaseGate],settledAtFinalRead:[left.final.yard.grounded,right.final.yard.grounded],
    fps30:"HOLD",fps60:"HOLD",mobile:"NOT RUN"},
  interpretation:"D19 control release failed twice. First trial ended before save reread. Both sides read all eight keys in the complete pair. The last independent grounded read was false on both. No stable landing or performance promotion.",
  order:["d19","local"],when:pair.when,run:"D19 Q1 1280x720, one serial pair, 1/60s, 6 steps/frame, fixed step 24 RGB",shot,browser:pair.browser,
  hashes:Object.fromEntries(["source","guard","candidate","pair","compare"].map(t=>[t,sha(read(raw(t)))])),
  builds,diagnostic:[one(t),one(w)],inventory,checks,
  commonOut:{common,poseDiffMM:distances,frames:[timing(d1.items),timing(d2.items)]},native:json("checks/p0/21-native.json"),
  initialHold:{assertion:failed.error,release:sample(failed,"cross-and-return").final,trace:failed.trace.rows,
   keyEvents:failed.trace.events,after:"NOT RUN",errorPreserved:true},
  firstTrial:{note:"Rapier castClosure caused first candidate to reject every long ray. Superseded, excluded from timing.",
   builds:counts(run("candidate").cases[0].detail),index:pin("audit").changes["src/world/local-index.ts"]}};
const diagnostics={id:"IEEE754 handle bits as hex, including generation",probeStep:t.probeStep,probes:t.probes,
  first:t.streams,second:w.streams,sourceBuilds:selected,after:w.builds.map(({leaves,...rest})=>rest),
  afterRays:w.rays.filter(q=>q.frame===w.streams[0].frame||q.frame===w.streams[0].frame+1)};
assert.equal(sha(read("src/world/local-index.ts")),summary.native.index);
assert.equal(sha(read("src/cartography/m02-unified-yard.local.ts")),summary.native.deck);
assert.equal(summary.native.status,"PASS");
assert.deepEqual(summary.gates.pairRelease,["HOLD","PASS"]);
assert.deepEqual(summary.gates.settledAtFinalRead,[false,false]);
const payload={"receipt.json":summary,"trace.json":diagnostics,"moving.json":[compact(left),compact(right)]};
for(const [file,v] of Object.entries(payload)){
  const data=JSON.stringify(v)+"\n";
  assert(!/[a-z]:\\\\|Users[\\/]|\b(?:password|bearer|access_token)\b/i.test(data));
  if(process.argv.includes("--record"))fs.writeFileSync(dir+file,data,{flag:"wx"});
  else if(fs.existsSync(dir+file))assert.deepEqual(json(dir+file),v);
}
console.log("Evidence verified. Release",summary.status,summary.gates);