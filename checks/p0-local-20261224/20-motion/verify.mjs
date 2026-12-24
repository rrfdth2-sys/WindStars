// Offline readback. Inputs are immutable full-world entry receipts.
// Emit only aggregate counters, synthetic trace positions, digests and meter rows.
import fs from "node:fs";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
const root="../M02-Train-UX/",d=root+"checks/m02/local-m02-train-ux-20261224/";
const read=p=>fs.readFileSync(p),json=p=>JSON.parse(read(p));
const sha=b=>createHash("sha256").update(b).digest("hex");
const hash=p=>sha(read(p)),blob=b=>createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex");
const pin={
  "34-pair.mjs": "2370bf217c63aab91bb9c24af56c5872e1bfd86b",
  "36-memo.json": "1c96aad1b4d94063ed5a9f3c5af15da8fddadafe",
  "37-edge.json": "754ffdd541e39442ceef24935629ce8779172940",
  "39-d19.json": "d3c523c08bb7974c05b3bf5a1dd72cda089aaea1",
  "39-runtime.patch": "0739e3f5be923419cac26bd3a363b340e5caed57",
  "39-wake.json": "e050bd1e0a45768c72f49fb820d4bd236a85fb4d",
  "40-check.mjs": "2ffc55bc64823664a37e31b2d635a86d2600ad48",
  "40-edge.json": "b731aa725f4be4f22ce0756eb988c4ae7bb8fe16",
  "40-route.mjs": "0a9aea4cc1799207f4c342b209830666f242f9f7",
  "40-summary.json": "beb5853aba690266cd6cf1d93eebafa9d960dbb1"
};
for(const [file,value] of Object.entries(pin))assert.equal(blob(read(d+file)),value,file);
const C=json(root+"C18-RECEIPT.json"),D=json(root+"D19-RECEIPT.json"),ref=json(d+"40-edge.json");
const original=json(d+"40-summary.json"),historical=json(d+"39-wake.json");
assert.equal(C.remote.head,"953930419ce84deb7ed3aa10212eb0dbdc28044e");
assert.equal(D.remote.head,"7387e8d36029b6c9b4d21c3d268114db566dcc23");
assert.equal(C.files[0].sha256,hash(d+"37-edge.json"));
assert.equal(D.files[0].sha256,hash(d+"40-edge.json"));
assert.deepEqual(D.summary,original);
assert.deepEqual(C.candidate.inventory,ref.cases[0].source);
assert.deepEqual(D.candidate.inventory,ref.cases[1].source);
assert.equal(D.native.receipt,hash(d+"39-wake.json"));
assert.deepEqual(historical.history.off.checks,historical.history.on.checks);
assert.equal(historical.history.on.checks.length,25);
assert.equal(historical.history.on.checks.find(t=>t.id==="dynamic-contact").drop.length,42);
for(const w of historical.wakes)assert(w.measured===20&&w.indexes===19&&w.state.active===52211&&w.ix.steps===20);
for(const h of Object.values(historical.history))assert.equal(h.history.at(-1).state.steps,64);
const local="checks/p0/work/20-motion/receipt.json";
const ctrl="checks/p0/work/20-control/receipt.json";
const rawD=json(local),rawC=json(ctrl);
const fresh={cases:[rawD.cases[0],rawC.cases[0]]},byMode=(log,mode)=>log.cases.find(v=>v.mode===mode&&v.site==="meadow");
const get=(c,stage)=>c.events.find(v=>v.stage===stage).data;
const sum=l=>l.reduce((s,t)=>s+t,0),mean=l=>sum(l)/l.length;
const pct=(a,p)=>[...a].sort((x,y)=>x-y)[Math.ceil(a.length*p)-1];
const describe=dt=>({n:dt.length,elapsed:sum(dt),fps:1000/mean(dt),p50:pct(dt,.5),p95:pct(dt,.95)});
const modes=["memo","d19"];
const checkCount=(s,mode)=>{
  assert(s.cells.steps===s.local.steps&&s.cells.steps===s.local.stepBuilds+s.local.deferred);
  assert.equal(s.cells.fullIndexes,1+s.local.stepBuilds+s.local.explicit);
  assert.equal(s.cells.fallback,"");
  assert.deepEqual(s.cells.buffers,[true,true]);
  assert.equal(s.cells.total,52211);
  assert(s.owners===3&&s.shaft.noPublicRouting&&!s.jade&&!s.yard.grant&&s.yard.receiver.bufferSolid);
  if(mode==="d19"){
    assert.equal(s.solver.steps,s.cells.steps);
    assert.equal(s.solver.steps,s.solver.bypass+s.solver.restored);
    assert.equal(s.solver.indexed,s.solver.remaining+s.solver.invalidated+s.solver.activated);
  }else assert.equal(s.solver,null);
};
function span(c){
  const [a,b]=[c.post??c.pre,c.final];
  const diff=(bag,k)=>(b[bag][k]??0)-(a[bag][k]??0);
  const pick=(bag,keys)=>Object.fromEntries(keys.map(k=>[k,diff(bag,k)]));
  return {scope:c.post?"after standing meter through final snapshot, includes lead-in and settling":"before movement meter through final snapshot, includes lead-in and settling",
    cells:pick("cells",["steps","changes","updates","scans","queries","controllers","fullIndexes"]),
    local:pick("local",["steps","reads","explicit","demand","deferred","stepBuilds"]),
    why:Object.fromEntries(Object.entries(b.local.why).map(([k,n])=>[k,n-(a.local.why[k]??0)])),
    solver:a.solver?pick("solver",["steps","restored","bypass","visits","activated","invalidated","remaining","masked"]):null,
    startMask:a.solver?.masked??null,endMask:b.solver?.masked??null};
}
const labels=["full","demand","ray","rayNormal","stepBuild","changes","updates","active","activated","invalidated",
 "visits","masked","scans","queries","reads","explicit","age","deferred","remaining"];
function review(log,c){
 const {rows:r,events:e,counts:k}=c.trace,mode=c.mode,base=byMode(ref,mode);
 const lead=r.findIndex(x=>x[2]>.03),turn=r.findIndex(x=>x[2]>=2.1),end=r.findIndex((x,i)=>i>turn&&x[2]<=-.85);
 assert(lead>0&&turn>lead&&end>turn);
 assert.deepEqual(e.map(x=>x.slice(0,2)),[["keydown","KeyD"],["keyup","KeyD"],["keydown","KeyA"],["keyup","KeyA"]]);
 assert.deepEqual(c.source,base.source);assert.equal(c.seed,base.seed);
 assert.deepEqual(c.errors,[]);assert.deepEqual(c.faults,[]);
 const image=get(c,"visible-frame");assert.deepEqual(image,get(ref.cases[0],"visible-frame"));
 assert.equal(c.before.unchanged,8);assert.deepEqual(c.before.hashes,base.before.hashes);
 checkCount(c.pre,mode);
 if(c.final){checkCount(c.final,mode);assert.deepEqual(c.after.hashes,c.before.hashes);}
 const dt=i=>r[i][0]-r[i-1][0];
 const route=describe(Array.from({length:end-lead},(_,z)=>dt(z+1+lead)));
 const intervals=[],metrics=c.perf.frames;
 if(log===ref){
   assert.equal(c.status,"PASS");checkCount(c.post,mode);
   for(const q of ["n","fps","p50","p95"])assert(Math.abs(route[q]-get(c,"route-intervals")[q])<1e-7);
 }else{
   assert.equal(r.length,metrics.length+1);assert.equal(r.length,k.length);
   assert.equal(c.perf.status,"complete");assert.equal(c.perf.renderScale,1);
   assert.deepEqual(c.perf.resolution,[1280,720]);
   assert.equal(c.pre.gpu,base.pre.gpu);assert.equal(c.pre.cells.total,52211);
 }
 for(let i=0;i<r.length;i++){
   const t=r[i];assert(!t[6]&&!t[7]&&t[8]);
   if(i===0)continue;
   const old=r[i-1],steps=t[1]-old[1];
   assert.equal(steps,6);
   if(mode==="d19"){
     assert.equal(t[9]-old[9],steps);assert.equal(t[10]-old[10],steps);
     assert.equal(t[11],0);assert.equal(t[9],t[1]);assert.equal(t[10],t[1]);
   }
   if(log===ref)continue;
   const f=metrics[i-1];
   assert.equal(f.raf,dt(i));assert(f.steps===steps&&f.fixed===steps&&f.solverCalls===steps);
   const v=Object.fromEntries(labels.map((name,j)=>[name,k[i][j]==null?null:k[i][j]-k[i-1][j]]));
   assert.equal(v.full,f.queryOtherCalls+f.queryStepCalls);assert.equal(v.full,v.explicit);
   assert.equal(v.changes+v.updates,0);assert.equal(k[i][7],3520);
   assert.equal(v.stepBuild,0);assert.equal(v.deferred,6);assert.equal(v.scans,8484);
   if(mode==="d19"){
     assert.equal(v.activated+v.invalidated,0);
     assert.equal(k[i][11],6193);assert.equal(k[i][18],6193);
   }
   if(i>=lead&&i<=end)intervals.push({i,step:t[1],x:t[2],changes:v,colliders:f.colliders});
 }
 assert(r.at(-1)[5]);
 const window=(a,b)=>Array.from({length:b-a+1},(_,j)=>a+j);
 const groups=[window(e[0][2],e[1][2]-1),window(e[2][2],Math.min(e[3][2]-1,end))];
 const changes=log===ref?null:Object.fromEntries(["full","demand","ray","rayNormal","stepBuild","changes","updates","scans","queries","activated","invalidated","visits"].map(n=>[n,intervals[0].changes[n]===null?null:sum(intervals.map(v=>v.changes[n]))]));
 const hits=log===ref?null:intervals.filter(({i,colliders})=>metrics[i-2].colliders!==colliders)
   .map(({i,x,colliders})=>({i,x,colliders,before:metrics[i-2].colliders}));
 if(changes){
   assert.equal(changes.full,35);assert.equal(changes.rayNormal,13);assert.equal(changes.ray,20);
   assert.deepEqual(hits.map(v=>v.colliders),[66219,66225]);
 }
 const first=r[lead-1],last=r[end];
 return {mode,source:c.source,seed:c.seed,primary:image,pre:c.pre,priorSpan:log===ref?span(c):undefined,events:e,
   counts:changes,inventorySwitches:hits,route,lead,turn,end,groups,leadInThroughStop:{n:end-lead+1,steps:last[1]-first[1],
     restored:mode==="d19"?last[10]-first[10]:null,bypass:mode==="d19"?last[11]-first[11]:null},
   releaseStep:e[3][2],lastPose:r.at(-1).slice(2,6),afterHashesChecked:!!c.after,
   frames:log===ref?undefined:metrics,trace:c.trace};
}
function paired(log){
 const samples=modes.map(mode=>review(log,byMode(log,mode)));
 const [c,d]=samples;const points=[],pairs=[];
 for(let side=0;side<2;side++){
   const [a,b]=samples.map(v=>v.groups[side]);assert.equal(a.length,b.length);
   for(let j=0;j<a.length;j++){
     const i=a[j],k=b[j],u=c.trace.rows[i],v=d.trace.rows[k];
     const rel=u[1]-c.trace.rows[a[0]][1];
     assert.equal(rel,v[1]-d.trace.rows[b[0]][1]);
     const gap=Math.hypot(...[2,3,4].map(n=>u[n]-v[n]));
     assert.equal(u[5],v[5]);points.push(gap);
     if(j===0)continue;
     const left=u[0]-c.trace.rows[i-1][0],right=v[0]-d.trace.rows[k-1][0];
     pairs.push({side:side?"A":"D",rel,cIndex:i,dIndex:k,xC:u[2],xD:v[2],left,right,delta:right-left});
   }
 }
 const subset=(p)=>({c:describe(p.map(v=>v.left)),d:describe(p.map(v=>v.right)),extra:sum(p.map(v=>v.delta))});
 const focus=pairs.filter(v=>v.side==="A"&&(v.rel===36||v.rel===42));
 const result={maxXYZm:Math.max(...points),points:points.length,pairs,all:subset(pairs),out:subset(pairs.filter(v=>v.side==="D")),
   back:subset(pairs.filter(v=>v.side==="A")),returnAtZero:subset(focus),other:subset(pairs.filter(v=>!focus.includes(v))),samples};
 if(log===ref){
   assert.equal(result.maxXYZm,original.matched.maxXYZm);
   for(const [i,s]of [result.all.c,result.all.d].entries())for(const key of ["n","p50","p95"])assert.equal(s[key],original.matched.pairs[i][key]);
 }else{
   assert.equal(result.points,17);assert.equal(pairs.length,15);
   for(const t of pairs){
     const f=c.frames[t.cIndex-1],g=d.frames[t.dIndex-1];assert.equal(f.colliders,g.colliders);
     assert.equal(f.queryOtherCalls,g.queryOtherCalls);
   }
   result.work=samples.map(s=>{
     const f=pairs.map(t=>s.frames[(s===c?t.cIndex:t.dIndex)-1]);
     const avg=k=>mean(f.map(x=>x[k]));
     const slice=n=>s.frames.slice(s.lead-1,s.end).filter(x=>x.queryOtherCalls===n);
     return {mode:s.mode,matched:Object.fromEntries(["raf","frame","sim","rapier","solver","queryStep","queryOther","render","draw","tri"].map(k=>[k,avg(k)])),
       simulationOutsideWorldStep:avg("sim")-avg("rapier"),
       anchorThroughStopByBuilds:[1,2].map(n=>({builds:n,frames:slice(n).length,queryMs:mean(slice(n).map(t=>t.queryOther))}))};
   });
 }
 return result;
}
const old=paired(ref),reverse=paired(fresh);
assert(rawD.status==="HOLD"&&rawD.cases[0].error.includes("f.colliders===66225"));
assert.equal(rawC.cases[0].inventoryGuard,"HOLD");
assert.equal(rawD.browser,rawC.browser);assert.equal(rawD.browser,ref.browser);
const files=["physics.ts","world/local-index.ts","world/sealed-cells.ts","world/solver-regions.ts","cartography/m02-full-world-perf.local.ts"];
const sources=Object.fromEntries(files.map(p=>[p,hash(root+"Map-D19-R20/src/"+p)]));
for(const p of files.slice(0,4))assert.equal(sources[p],hash("src/"+p));
console.log(JSON.stringify({status:"HOLD",counterReadback:"PASS",inventoryGuard:"HOLD both. Static count 66225 varies in motion. D19 stopped after its meter, before the final save check. C18 resumed in a separate process.",causality:"Order reversal changed sign. No unique cause shown. Do not combine the runs or infer a new FPS result for the game.",
  provenance:{core:D.remote.head,prior:C.remote.head,pin,sources,priorReceipt:hash(root+"C18-RECEIPT.json"),coreReceipt:hash(root+"D19-RECEIPT.json"),
    raw:[hash(d+"40-edge.json"),hash(local),hash(ctrl)],native:D.native.receipt,unchangedRuntime:true},
  columns:{trace:"rAF ms, cumulative physical steps, x, y, z, grounded, grant, seated, buffer solid, solver calls, restored, bypass",counts:labels,
    alignment:"meter frames[i-1] recorded at rows[i], all rAF differences equal. RAF interval ends at frame start. Frame work and prior presentation interval are not additive."},
  order:{original:ref.when,D19:rawD.when,C18:rawC.when,browser:ref.browser},old,reverse},null,2));
