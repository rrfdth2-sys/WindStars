// With --capture, read only this test's controlled data and emit a redacted replay.
// With no arguments the check works offline on the submitted JSON and the stage 22 probes.
import fs from "node:fs";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {isDeepStrictEqual as equal} from "node:util";
import {resolve,dirname} from "node:path";
import {fileURLToPath} from "node:url";
const dir=dirname(fileURLToPath(import.meta.url));
const read=p=>JSON.parse(fs.readFileSync(p)),get=f=>read(resolve(dir,f));
const sha=x=>createHash("sha256").update(x).digest("hex");
const put=(f,obj,pretty=0)=>fs.writeFileSync(resolve(dir,f),JSON.stringify(obj,null,pretty)+"\n",{flag:"wx"});
const pick=(x,keys)=>Object.fromEntries(keys.split(" ").map(k=>[k,x[k]]));
const cap=process.argv[2]==="--capture";
const probePath=process.argv[cap?4:2]??resolve(dir,"../22-dock/a21-probes.json");
assert.equal(sha(fs.readFileSync(probePath)),"61a32fc40e7f699b23aa0d832b34ccaf4b5528748c615cec5bf3bc4b2fd21f82");
const probes=read(probePath);
const meta=get("build.json"),native=get("native.json"),proof=get("proof.json");
if(cap){
 const raw=read(process.argv[3]);
 assert.equal(raw.status,"COLLECTED");
 assert.deepEqual(raw.samples.map(s=>s.tag),["a22","b23"]);
 const state=x=>pick(x,"ready lost gpu res owners sealed shaft yard jade steps");
 const blocks=new Map(),share=(id,data)=>{
   const h=sha(JSON.stringify(data));
   if(!blocks.has(h)){put(id+".json",data);blocks.set(h,id+".json");}
   return {file:blocks.get(h),sha256:h};
 };
 const samples=raw.samples.map(s=>{
   const x=s.audit;
   const travel=pick(x,"events steps types streams initialRoster");
   return {...pick(s,"tag inventory image seed before after"),boot:state(s.boot),end:state(s.end),
    errors:s.errors.length,faults:s.faults.length,probeStep:x.probeStep,
    exactProbes:equal(x.probes,probes),probeSHA256:sha(JSON.stringify(x.probes)),
    travel:share(s.tag+"-movement",travel),...pick(x,"solves poses sweeps"),stats:x.end};
 });
 put("web.json",{browser:raw.browser,scope:"Independent P0 Q1. SwiftShader. Test-only pose checks are outside comparison time.",
  poses:["step","isFullSnapshot","valid","readPairs","omittedPairs","independentChecks","ms"],samples});
}
const web=get("web.json");
const [a,b]=web.samples;
const movement=s=>{
 assert(/^(a22|b23)-movement\.json$/.test(s.travel.file));
 const m=get(s.travel.file);
 assert.equal(sha(JSON.stringify(m)),s.travel.sha256);return m;
};
const grade=x=>x?"PASS":"HOLD";
const cost=v=>{
 const sorted=v.slice().sort((x,y)=>x-y),n=sorted.length,sum=v.reduce((x,y)=>x+y,0);
 return n?{n,sum,mean:sum/n,p50:sorted[Math.ceil(n*.50)-1],p95:sorted[Math.ceil(n*.95)-1]}:null;
};
const count=(x,i)=>x.reduce((t,r)=>t+r[i],0);
const comparisons=s=>s.poses.filter(r=>!r[1]), saves=s=>s.poses.filter(r=>r[1]);
function controls(s){
 const r=s.yard.receiver;
 return s.ready==="1"&&!s.lost&&/SwiftShader/.test(s.gpu)&&equal(s.res,[1280,720])&&s.owners===3&&
  s.sealed.parts===52211&&s.sealed.endBuffers===2&&s.sealed.routable===false&&s.shaft.closed&&s.shaft.cap.hit>0&&
  !s.jade&&!s.yard.grant&&!s.yard.occupied&&r.closed&&!r.authority&&r.bufferEnabled&&r.bufferSolid&&!r.donorMounted;
}
function inspect(s,i){
 const m=movement(s),h=m.steps,{local,solver,sealed,dock}=s.stats,poses=comparisons(s),full=saves(s);
 let prior=m.initialRoster;
 const edges=m.streams.map(({step,prior:from,current:to,roster})=>{
   const kept=Object.keys(prior).filter(k=>k in roster),before=Object.values(prior).flat().length;
   const unchanged=kept.every(k=>equal(prior[k],roster[k]));
   const after=Object.values(roster).flat().length;
   const row=h.find(r=>r.n===step);
   const rec={step,from,to,before,after,kept:kept.length,unchanged,grounded:row?.ground};
   prior=roster;return rec;
 });
 const slice=(l,r)=>cost(poses.filter(x=>x[0]>=l&&x[0]<=r).map(x=>x[6]));
 const windows=h.filter(r=>[30,42,48,66,90,96].includes(r.n)).map(r=>[r.n,r.ground,r.after]);
 const motion=edges.filter(r=>r.step>30);
 const gates={
  world:grade([s.boot,s.end].every(controls)&&equal(s.boot.yard.mine,s.end.yard.mine)&&!s.errors&&!s.faults&&
     s.stats.count===66225&&s.stats.sealed.total===52211&&equal(s.inventory,meta[i].inventory)),
  oldKeys:grade(s.before.length===8&&equal(s.before,s.after)&&equal(s.before,a.before)&&s.seed===a.seed),
  steps:grade(h.length===96&&h.every((x,j)=>x.n===j+1)&&s.solves.length===96&&s.sweeps.length===96&&
    [local.steps,solver.steps,solver.restored,sealed.controllers,sealed.steps].every(n=>n===96)&&!solver.bypass&&!sealed.fallback),
  guard:grade(equal(sealed.buffers,[true,true])&&solver.scans===1414*97&&dock.initial===1182&&
    h.every(x=>!x.held&&!x.riding&&x.ground===(x.computed&&x.v[1]<=0))),
  keys:grade(equal(m.events,[[30,"keydown","KeyD"],[42,"keyup","KeyD"],[48,"keydown","KeyA"],[66,"keyup","KeyA"]])),
  travel:grade(equal(motion.map(x=>[x.from,x.to]),[["-1,3","0,3"],["0,3","-1,3"]])&&
    edges.every(x=>x.kept===6&&x.unchanged&&x.grounded)&&h[41].after[0]>0&&h[89].after[0]<0&&h[89].ground&&h[95].ground),
  probes:grade(s.exactProbes&&s.probeStep===24&&probes.length===81&&s.probeSHA256===sha(JSON.stringify(probes))),
  snapshots:grade(full.length>0&&full.every(r=>r[2]&&r[3]>0&&r[4]===0&&r[5]===0)),
  witness:grade(poses.length>0&&poses.every(r=>r[2]&&r[4]===r[5])&&(i?count(poses,4)>0:count(poses,4)===0))
 };
 return {tag:s.tag,gates,edges,windows,steps:h.length,allPairs:count(s.poses,3),compared:count(poses,3),omitted:count(poses,4),
  verified:count(poses,5),snapshotReads:count(full,3),stepComparisons:poses.length,full:full.length,
  solverScans:solver.scans,fullIndexes:sealed.fullIndexes,rigidMovers:solver.scans/(solver.steps+1),
  comparisonMS:cost(poses.map(r=>r[6])),snapshotMS:cost(full.map(r=>r[6])),allPoseMS:cost(s.poses.map(r=>r[6])),
  originalSolveWithMaskMS:cost(s.solves),preheatMS:cost(s.sweeps),
  phases:{start:slice(1,30),right:slice(31,42),reverse:slice(49,66),afterRelease:slice(67,96)}};
}
const sides=web.samples.map(inspect),[x,y]=sides;
const format=s=>s.poses.map(r=>[...r.slice(0,3),r[3]+r[4]]);
const gates={
 proof:grade(proof.count===852&&proof.series.length===7&&proof.series.every(t=>t.moved===0&&t.single===852&&t.current===852&&t.target===852)),
 native:grade(native.status==="PASS"&&native.guards.revoked.length===8&&native.guards.checked>0&&native.measured.events===26&&
   native.measured.motion.steps===107&&native.measured.blockedRequests===4&&equal(native.measured.buffers,[true,true])),
 image:grade(equal(a.image,b.image)&&a.image.w===1280&&a.image.h===720&&a.image.steps===24&&a.image.nonempty&&!a.image.error),
 assets:grade(meta[0].assets===meta[1].assets&&meta[0].hooks===meta[1].hooks&&meta.every(r=>r.retained===70&&r.inventory.files===93)),
 identical:grade(equal(a.stats,b.stats)&&equal(a.travel,b.travel)&&equal(format(a),format(b))),
 work:grade(x.compared-y.compared===y.verified&&y.omitted===y.verified&&x.snapshotReads===y.snapshotReads),
 timing:grade(x.comparisonMS.mean>y.comparisonMS.mean&&x.comparisonMS.p50>y.comparisonMS.p50)
};
const status=grade(![...Object.values(gates),...sides.flatMap(x=>Object.values(x.gates))].includes("HOLD"));
const report={status,release:"HOLD",desktopFPS:"NOT RUN",android:"NOT RUN",scope:web.scope,browser:web.browser,gates,sides,
 image:a.image,lessComparisons:100*(1-y.compared/x.compared),lessMeanMS:100*(1-y.comparisonMS.mean/x.comparisonMS.mean)};
if(cap)put("review.json",report,2);else assert.deepEqual(report,get("review.json"));
console.log(status,gates,sides.map(x=>[x.tag,x.gates,x.comparisonMS,x.compared,x.verified,x.snapshotReads,x.stepComparisons]));
if(status!=="PASS")process.exitCode=1;
