// Validate immutable source/build hashes and paired production entry evidence. No browser launch.
import fs from "node:fs";import {resolve,join} from "node:path";import assert from "node:assert/strict";import {createHash} from "node:crypto";
const read=p=>fs.readFileSync(p),str=p=>read(p).toString(),json=p=>JSON.parse(read(p)),sha=b=>createHash("sha256").update(b).digest("hex"),hash=p=>sha(read(p)),blob=b=>createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex");
const d="checks/m02/local-m02-train-ux-20261224/",base="Map-Clear-18-R20",dest="Map-D19-R20",root="evidence/map-p019/",p0="../P0-Performance/checks/p0/";

import {pathToFileURL} from "node:url";
const verify=async(folder,id,web)=>{
 const b=json(d+id+".json"),root=resolve(folder,"evidence",web);
 const {verify}=await import(pathToFileURL(resolve(folder,"tests/m02-r20-summon-build.local.mjs")));
 const inv=json(folder+"/evidence/input-files.json");
 for(const [name,digest] of Object.entries(inv))assert.equal(hash(join(folder,name)),digest,name);
 assert.equal(sha(JSON.stringify(Object.entries(inv).sort(([a],[b])=>a<b?-1:a>b?1:0))),b.inputTreeSHA256);
 assert.equal(hash(root+".receipt.json"),b.receiptSHA256);assert.deepEqual(verify(root).receipt.result,b.inventory);
 assert.equal(!!b.flags.VITE_WS_PRIVATE_P0_SOLVER_REGIONS,folder===dest);assert.equal(fs.existsSync(join(folder,"src/world/solver-regions.ts")),folder===dest);
 assert.equal(b.versions["@dimforge/rapier3d-compat"],"0.17.3");assert.equal(b.retainedAssets,70);
 assert.equal(b.source.closedReturn.authorized,false);assert.equal(b.source.shaft.publicRoute,false);
 return b;
};
const b=await verify(base,"36-memo","web-memo"),c=await verify(dest,"39-d19","web-d19");
assert.equal(b.inventory.sha256,"eff4e897e2bdb31dd44d60bb725bc2f38fd52d227e45af6221671a9a7042bc36");
assert.equal(c.inventory.sha256,"75c64c8bab646f1a7f6ecf3ad41f041bcf5d4940eb483f1b5022c98935c598c7");
assert.deepEqual(c.flags,{...b.flags,VITE_WS_PRIVATE_P0_SOLVER_REGIONS:"1"});
assert.equal(c.retainedSHA256,b.retainedSHA256);assert.deepEqual(b.originalInputs,c.originalInputs);
for(const [p,h] of Object.entries(c.originalInputs))assert.equal(hash(join("../..",p)),h,p);
const zip=json(d+"32-package.json").zip;assert.equal(hash(zip.file),zip.sha256);
const oldZip=json(d+"38-package.json").zip;assert.equal(hash(oldZip.file),oldZip.sha256);
const stage=json(d+"39-stage.json"),native=json(d+"39-wake.json");assert.equal(hash(d+"39-runtime.patch"),stage.patch);
assert.equal(stage.output,c.inputTreeSHA256);assert(stage.restored&&stage.stage17&&stage.stage19);
assert.equal(native.status,"PASS");assert.deepEqual(native.history.off.checks,native.history.on.checks);
assert.equal(native.history.on.checks.length,25);
for(const w of native.wakes){
 assert(w.measured===20&&w.indexes===19&&w.ix.steps===20&&w.state.steps===20&&w.ix.deferred===18&&w.ix.stepBuilds===2);
 assert(w.events.filter(e=>e.kind==="index"&&e.phase===20).every(e=>e.full&&e.stops.every(Boolean)));
}
for(const v of Object.values(native.history)){const last=v.history.at(-1);assert(last.live===52211&&last.state.steps===64&&last.state.fullIndexes===63)}
const r=json(d+"40-edge.json"),get=(x,id)=>x.events.find(e=>e.stage===id).data;
assert.equal(r.status,"PASS");assert.equal(r.test,hash(d+"40-route.mjs"));assert.equal(r.cases.length,3);
assert.equal(r.quality,1);assert(!r.adaptive);assert.equal(r.deviceScaleFactor,1);
const [left,right,yard]=r.cases;assert.equal(left.seed,right.seed);
assert.equal(left.mode,"memo");assert.equal(right.mode,"d19");assert.equal(yard.mode,"d19");assert.equal(yard.site,"yard");
const measurements=[];
for(const x of r.cases){
 assert.deepEqual(x.source,(x.mode==="memo"?b:c).inventory);
 assert.equal(x.status,"PASS");assert.deepEqual(x.errors,[]);assert.deepEqual(x.faults,[]);
 assert.equal(x.before.unchanged,8);assert.deepEqual(x.after.hashes,x.before.hashes);
 for(const v of [get(x,"entry"),x.final]){
  assert.equal(v.ready,"1");assert.deepEqual(v.res,[1280,720]);assert.equal(v.gpu,get(left,"entry").gpu);
  assert(!v.lost&&v.owners===3&&v.shaft.noPublicRouting&&!v.yard.grant&&!v.jade);
  assert.deepEqual(v.sealed,{parts:52211,regions:10,endBuffers:2,routable:false});
  assert.deepEqual(v.yard.receiver,{closed:true,donorMounted:false,bufferEnabled:true,bufferSolid:true,authority:false});
  assert.equal(!!v.solver,x.mode==="d19");
  if(v.solver)assert.equal(v.solver.steps,v.solver.restored+v.solver.bypass);
  assert(v.cells.buffers.length===2&&v.cells.buffers.every(Boolean)&&!v.cells.fallback&&v.local);
 }
 if(x.site!=="meadow")continue;
 const h=get(x,"primary-canvas");assert.deepEqual(h,get(left,"primary-canvas"));
 assert.equal(h.frame.fixed,24);assert.equal(h.frame.pixels,921600);assert.equal(h.decoded,h.frame.rgb);
 assert.equal(h.pngSHA256,"1ddf5789ce7a618cf84b97207c9f26db4f03d8afc0b93cba504138462ff1ab6d");
 const {frames:f,stats:s}=x.perf;assert.equal(x.perf.captureMs,10000);
 assert.equal(x.perf.renderScale,1);assert.equal(x.perf.dpr,1);assert.deepEqual(x.perf.resolution,[1280,720]);
 assert(f.length>0&&f.every(o=>o.colliders===66225&&o.fixed===6&&o.steps===6&&o.solverCalls===6&&o.cameraMoves===0&&o.queryStepCalls+o.queryOtherCalls===1));
 const mean=k=>f.reduce((t,i)=>t+i[k],0)/f.length;
 measurements.push({mode:x.mode,frames:f.length,fps:s.fps,raf:s.raf,meanSim:mean("sim"),meanStep:mean("rapier"),meanOther:mean("sim")-mean("rapier"),
   meanSolver:mean("solver"),meanRender:mean("render"),draw:s.draw,tri:s.tri,physicalSteps:f.length*6});
}
const motion=[];
for(const x of [left,right]){
 const m=get(x,"cross-and-return"),intervals=get(x,"route-intervals"),{rows,events}=x.trace;
 assert(m.east.xyz[0]>2.1&&m.west.xyz[0]<-.85&&m.final.grounded);
 for(const k of ["a","east","west","final"]){const q=m[k];assert(!q.authorized&&!q.occupied&&q.receiver.bufferSolid&&q.receiver.closed);assert.deepEqual(q.mine,m.a.mine)}
 assert.deepEqual(events.map(v=>v[1]),["KeyD","KeyD","KeyA","KeyA"]);
 assert(rows.every(v=>!v[6]&&!v[7]&&v[8]&&(x.mode!=="d19"||v[9]===v[10]+v[11])));
 const lo=rows.findIndex(v=>v[2]>.03),turn=rows.findIndex(v=>v[2]>=2.1),hi=rows.findIndex((v,i)=>i>turn&&v[2]<=-.85);
 const t=rows.slice(lo+1,hi+1).map((v,i)=>v[0]-rows[lo+i][0]).sort((a,b)=>a-b);
 assert.equal(t.length,intervals.n);
 for(const p of [50,95])assert.equal(intervals["p"+p],t[Math.ceil(p*t.length/100)-1]);
 assert.equal(intervals.fps,t.length*1000/(rows[hi][0]-rows[lo][0]));
 if(x.mode==="d19")assert(m.solver.restored>0&&m.solver.peak>0);
 motion.push({mode:x.mode,...intervals,east:m.east.xyz,west:m.west.xyz,settled:m.final.xyz,solver:m.solver});
}
// Secondary comparison: align by trusted key-down, omit the extra turnaround wait.
// Keep only intervals with both endpoints on the same key, before the same spatial cutoff.
const windows=x=>{const {rows,events}=x.trace,stop=get(x,"route-intervals").stop;
 return [[events[0][2],events[1][2]-1],[events[2][2],Math.min(events[3][2]-1,stop)]].map(([a,b])=>rows.slice(a,b+1));};
const active=[left,right].map(windows);
const deltas=[];
for(let k=0;k<2;k++){
 const a=active[0][k],b=active[1][k];assert.equal(a.length,b.length);
 for(let j=0;j<a.length;j++){assert.equal(a[j][1]-a[0][1],b[j][1]-b[0][1]);deltas.push(Math.hypot(...[2,3,4].map(i=>a[j][i]-b[j][i])));}
}
const matched={maxXYZm:Math.max(...deltas),samples:deltas.length,pairs:active.map(groups=>{
 const dt=groups.flatMap(g=>g.slice(1).map((x,i)=>x[0]-g[i][0])).sort((a,b)=>a-b);
 return {n:dt.length,elapsed:dt.reduce((a,x)=>a+x,0),p50:dt[Math.ceil(.5*dt.length)-1],p95:dt[Math.ceil(.95*dt.length)-1]};
})};
const old=json(d+"37-edge.json").cases.at(-1);assert.equal(yard.seed,old.seed);
const rail=get(yard,"reload-parked"),prior=get(old,"reload-parked");
for(const k of ["unchangedKeys","parking","mine","xyz","summonMetres","receiver"])assert.deepEqual(rail[k],prior[k],k);
const s=get(yard,"seated"),out=get(yard,"walked-out"),a=get(yard,"original-deck"),stop=get(yard,"stopped-at-platform");
assert.equal(s.id,rail.mine);assert.equal(s.id,out.id);assert.deepEqual(a.passenger,out.passenger);
assert.deepEqual(stop.pos,out.pos);assert(!stop.moving&&stop.v===0);assert(s.occupied&&!s.seat.capsule&&s.seat.revision===1);
assert(out.grounded&&out.platform&&out.seat.capsule&&!out.occupied&&out.seat.revision===2);
assert(get(yard,"blocked-close").blocks>get(yard,"walked-into-car").blocks);
assert.deepEqual(yard.preReload.hashes,yard.after.hashes);
const summary={status:"PASS",scope:"exact builds, Q1 single viewpoint, movement, interlocks and synthetic keys",measurements,primary:get(left,"primary-canvas"),
 matched,motion,rail,stableZip:zip.sha256,performance:"HOLD",promotion:false,android:"NOT RUN"};
console.log(JSON.stringify(summary,null,2));