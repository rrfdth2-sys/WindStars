// Capture only the controlled P0 diagnostic data. Keep localStorage contents,
// asset paths, process metadata, images and unfiltered logs out of the bundle.
import assert from "node:assert/strict";
import fs from "node:fs";
import {createHash} from "node:crypto";
import {resolve,dirname} from "node:path";
import {fileURLToPath} from "node:url";
import {isDeepStrictEqual as eq} from "node:util";
const args=process.argv.slice(2),dir=dirname(fileURLToPath(import.meta.url));
const read=f=>JSON.parse(fs.readFileSync(f)),sha=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const cols="n,p3,v3,climb,wall,previousGround,center,computedGround,ground,hitWall,held,riding,displacement3,after3,contacts".split(",");
const compact=r=>[r.n,r.p,r.v,!!r.climb,r.wall,r.previous,r.center,r.computed,r.ground,r.hitWall,r.held,r.riding,r.d,r.after,r.contacts];
const expand=a=>Object.fromEntries(cols.map((c,i)=>[c,a[i]]));
const select=(s,keys)=>Object.fromEntries(keys.split(" ").map(k=>[k,s[k]]));
const state=s=>select(s,"ready gpu res lost sealed owners steps shaft yard jade");
const write=(file,data,pretty=0)=>fs.writeFileSync(resolve(dir,file),JSON.stringify(data,null,pretty)+"\n",{flag:"wx"});
const capture=file=>{
  const r=read(file);
  assert.equal(r.status,"COLLECTED");
  assert.deepEqual(r.samples.map(c=>c.tag),["a21","b22"]);
  const table={};
  const share=(tag,items)=>{
    const id=sha(items);
    if(!table[id]){table[id]=tag+".json";write(table[id],items);}
    return {file:table[id],sha256:id};
  };
  const samples=r.samples.map(s=>{
    const a=s.audit;
    const parts=[];
    for(let i=0;i<a.steps.length;i+=72)parts.push(share(s.tag+"-steps-"+String(i+1).padStart(3,"0"),a.steps.slice(i,i+72).map(compact)));
    return {...select(s,"tag before after seed inventory image"),boot:state(s.boot),end:state(s.end),
      pageErrors:s.errors.length,faults:s.faults.length,
      audit:{...select(a,"streams initialRoster events types probeStep end sweeps"),
        parts,probes:share(s.tag+"-probes",a.probes)}};
  });
  const web={pairing:r.pairing,browser:r.browser,scope:r.scope,cols,contact:"Rapier handle bits as hex, normal1 xyz, witness1 xyz",samples};
  write("web.json",web);
};
if(args[0]==="--capture")capture(args[1]);
const web=read(resolve(dir,"web.json"));
assert.deepEqual(web.cols,cols);
const block=ref=>{
  assert(/^[ab][0-9]{2}-(?:probes|steps-[0-9]{3})\.json$/.test(ref.file));
  const b=read(resolve(dir,ref.file));assert.equal(sha(b),ref.sha256);return b;
};
const [a,b]=web.samples;
for(const s of [a,b]){
  const d=s.audit;
  d.steps=d.parts.flatMap(block).map(expand);
  d.rays=block(d.probes);
}
const pass=x=>x?"PASS":"HOLD";
const quant=values=>{
  const a=values.slice().sort((x,y)=>x-y);
  const sum=a.reduce((x,y)=>x+y,0);
  return {n:a.length,mean:sum/a.length,p50:a[Math.ceil(a.length*.5)-1],p95:a[Math.ceil(a.length*.95)-1],sum};
};
function roster(d){
  let prior=d.initialRoster;
  const sizes=s=>Object.values(s).flat().length;
  return d.streams.map(e=>{
    const now=e.roster,kept=Object.keys(prior).filter(k=>k in now);
    const result={step:e.step,from:e.prior,to:e.current,before:sizes(prior),after:sizes(now),
      oldChunks:Object.keys(prior).length,newChunks:Object.keys(now).length,
      kept:kept.length,retainedExact:kept.every(k=>eq(prior[k],now[k])),
      changed:Object.keys(prior).filter(k=>!(k in now)),added:Object.keys(now).filter(k=>!(k in prior))};
    const step=d.steps.find(s=>s.n===e.step);
    result.ground=step.ground;
    result.contacts=step.contacts.map(r=>[r[0],d.types[r[0]].chunk]);
    prior=now;return result;
  });
}
function motion(d){
  const h=d.steps;
  const edge=d.streams.at(-1)?.step??0;
  const take=h.findIndex(x=>x.n>=edge&&x.previousGround&&!x.ground);
  const land=take<0?-1:h.findIndex((x,i)=>i>take&&x.ground);
  const sample=x=>x?select(x,"n p3 v3 climb wall previousGround center computedGround ground hitWall displacement3 after3 contacts"):null;
  const window=[162,186,222,282,288].map(n=>h.find(x=>x.n===n)).filter(Boolean)
    .map(x=>[x.n,x.ground,x.computedGround,x.climb,x.held,x.riding,x.after3]);
  const walls=take<=0?[]:h[take-1].contacts.filter((v)=>Math.abs(v[2])<.56&&v[5]>h[take-1].p3[1]+.32)
    .map(v=>({id:v[0],source:d.types[v[0]],normalY:v[2],relativeWitnessY:v[5]-h[take-1].p3[1]}));
  const hits=take<0?null:h[take];
  const mismatch=h.filter(x=>x.ground!==x.computedGround);
  const switched=h.filter(x=>x.n>=edge&&x.n<(hits?.n??Infinity));
  return {range:[Math.min(...h.map(x=>x.after3[0])),Math.max(...h.map(x=>x.after3[0]))],
    streams:roster(d),window,groundChanges:h.filter(x=>x.previousGround!==x.ground).map(x=>[x.n,x.ground]),
    before:take>0?sample(h[take-1]):null,firstLoss:sample(hits),walls,regained:sample(h[land]),
    climbSteps:h.filter(x=>x.climb).map(x=>x.n),controllerOnly:mismatch.map(x=>x.n),
    allUpward:mismatch.every(x=>x.v3[1]>0),groundedUntilLoss:switched.length>0&&switched.every(x=>x.ground),
    afterReturnSteps:hits?hits.n-edge:null,ordinaryClimb:!!(hits?.wall&&hits.climb&&hits.v3[1]===3.28&&walls.length&&h[take-1].ground&&h[take-1].hitWall),
    lateGround:pass(window.length===5&&window.slice(1).every(x=>x[1]&&!x[4]&&!x[5]))};
}
function closed(s){
  const {yard:y,shaft:h,sealed:f}=s;
  return s.ready==="1"&&!s.lost&&s.owners===3&&f.parts===52211&&f.endBuffers===2&&f.routable===false&&
    !s.jade&&h.closed&&h.cap?.hit>0&&y.grant===false&&y.occupied===false&&y.receiver.closed&&
    !y.receiver.donorMounted&&y.receiver.bufferEnabled&&y.receiver.bufferSolid&&!y.receiver.authority;
}
const refs=read(resolve(dir,'build.json'));
const native=read(resolve(dir,"native.json")),boundary=read(resolve(dir,"boundary.json"));
const [n0,n1]=native.sides;
const testNative=pass(native.status==="PASS"&&boundary.status==="PASS"&&boundary.fallbacks.length===10&&boundary.confirmed.confirmed===1&&boundary.confirmed.revoked===7&&
  eq(n0.motion.sha256,n1.motion.sha256)&&eq(n0.eventsSHA256,n1.eventsSHA256)&&
  native.sides.every(n=>n.blockedRequests===4&&n.events===26&&n.motion.steps===107&&n.buffers.every(Boolean))&&
  n0.motion.scans-n1.motion.scans===n1.motion.after.reused&&n1.motion.after.reused>0);
const A=a.audit,B=b.audit;
const probed=[a,b].map(s=>{
  const d=s.audit, {sealed,solver,local,dock,count}=d.end;
  const t=d.sweeps;
  const groups={};
  for(const p of d.rays){
    const z=groups[p.group]??={n:0,hits:0};z.n++;if(p.hit)z.hits++;
  }
  return {tag:s.tag,total:count,groups,
    motion:motion(d),dock,
    costMS:{all:quant(t),preInput:quant(t.slice(0,36)),out:quant(t.slice(36,78)),
      reverse:quant(t.slice(96,162)),afterRelease:quant(t.slice(162))},
    sealedScans:sealed.scans,solverScans:solver.scans,fullIndexes:sealed.fullIndexes,steps:solver.steps,restored:solver.restored,
    gates:{
      proof:pass(!s.pageErrors&&!s.faults&&eq(s.inventory,refs.find(f=>f.tag===s.tag).inventory)&&
        [s.boot,s.end].every(x=>/SwiftShader/.test(x.gpu)&&eq(x.res,[1280,720]))),
      closed:pass([s.boot,s.end].every(closed)&&eq(s.boot.yard.mine,s.end.yard.mine)&&eq(sealed.buffers,[true,true])),
      synthetic:pass(s.before.length===8&&eq(s.before,s.after)&&eq(s.before,a.before)&&s.seed===a.seed),
      steps:pass(d.steps.length===288&&d.steps.every((r,i)=>r.n===i+1)&&[sealed.steps,sealed.controllers,solver.steps,solver.restored,local.steps].every(x=>x===288)&&solver.bypass===0&&!sealed.fallback&&t.length===288),
      noRide:pass(d.steps.every(x=>!x.held&&!x.riding)),
      timeline:pass(eq(d.events,[[36,"keydown","KeyD"],[78,"keyup","KeyD"],[96,"keydown","KeyA"],[162,"keyup","KeyA"]])),
      settle:pass(eq(d.streams.filter(x=>x.step<=36).map(x=>[x.step,x.prior,x.current]),[[7,"0,3","-1,3"]])),
      crosses:pass(eq(d.streams.filter(x=>x.step>36).map(x=>[x.prior,x.current]),[["-1,3","0,3"],["0,3","-1,3"]])&&
        d.steps[77].after3[0]>0&&d.steps[161].after3[0]<0&&
        eq(roster(d).map(x=>[x.before,x.after]),[[42,48],[48,42],[42,48]])&&
        roster(d).every(x=>x.ground&&x.kept===6&&x.retainedExact&&x.oldChunks===9&&x.newChunks===9)),
      supportFormula:pass(d.steps.every(x=>x.ground===(x.computedGround&&x.v3[1]<=0))),
      probes:pass(d.probeStep===24&&d.rays.length===81&&Object.keys(groups).length===13&&
        groups["buffer-0"]?.hits===6&&groups["buffer-1"]?.hits===6)
    }};
});
const {sealed:sa,solver:ua,local:la}=A.end,{sealed:sb,solver:ub,local:lb,dock}=B.end;
const withoutScan=({scans,...rest})=>rest;
const exact={
  admission:pass(dock?.confirmed>0&&dock.confirmed===dock.expanded&&dock.initial*288===dock.reused+dock.expanded),
  sweeps:pass(A.end.dock===null&&dock?.initial>0&&dock.reused>0&&sa.scans-sb.scans===dock.reused&&ua.scans===ub.scans),
  steps:pass(eq(A.steps,B.steps)),probes:pass(eq(A.rays,B.rays)),
  terrain:pass(eq(A.streams,B.streams)&&eq(A.types,B.types)&&eq(A.initialRoster,B.initialRoster)),
  inventory:pass(A.end.count===B.end.count&&A.end.count>sa.total),
  state:pass(eq(withoutScan(sa),withoutScan(sb))&&eq(ua,ub)&&eq(la,lb)),
  sameFrame:pass(eq(a.image,b.image)&&a.image.steps===24&&a.image.w===1280&&a.image.h===720&&a.image.error===0&&a.image.nonempty),
  assets:pass(refs[0].retained===70&&refs[1].retained===70&&refs[0].assets===refs[1].assets)
};
const prior=read(args[0]==="--capture"?args[2]:args[0]??resolve(dir,"../21-queries/trace.json"));
const rayhit=p=>p.hit?[p.hit.id,p.hit.toi,p.hit.normal]:null;
const oldProbes={input:pass(eq(prior.probes.map(({hit,...p})=>p),A.rays.map(({hit,...p})=>p))),
  ownerAndHitIdentical:prior.probes.filter((p,i)=>eq(p,A.rays[i])).length,
  idNormalAndToiIdentical:prior.probes.filter((p,i)=>eq(rayhit(p),rayhit(A.rays[i]))).length};
let firstCandidate=null;
if(web.pairing){
  const first=read(resolve(dir,"first-web.json")),build=read(resolve(dir,"first-build.json"));
  assert.deepEqual(first.samples[0],read(resolve(dir,"web.json")).samples[0],"same baseline");
  const old=first.samples[1],x=old.audit;
  assert.deepEqual(old.inventory,build[1].inventory);assert.deepEqual(a.inventory,build[0].inventory);
  assert.equal(old.inventory.sha256,web.pairing.firstCandidate);
  assert.equal(a.inventory.sha256,web.pairing.byteMatch);assert.equal(b.inventory.sha256,web.pairing.candidateInventory);
  assert.equal(web.pairing.baseFiles,93);
  assert.deepEqual(x.parts.flatMap(block).map(expand),A.steps);
  assert.deepEqual(block(x.probes),A.rays);
  assert.deepEqual(x.streams,A.streams);assert.deepEqual(x.types,A.types);
  assert.deepEqual(x.end.local,la);assert.deepEqual(x.end.solver,ua);
  assert.deepEqual(withoutScan(x.end.sealed),withoutScan(sa));
  assert.equal(sa.scans-x.end.sealed.scans,x.end.dock.reused);
  assert.deepEqual(old.image,a.image);assert.deepEqual(old.before,old.after);assert.deepEqual(old.before,a.before);
  assert(!old.pageErrors&&!old.faults&&closed(old.boot)&&closed(old.end));
  firstCandidate={inventory:old.inventory,tag:"initial B",sweeps:x.end.sealed.scans,
    dock:x.end.dock,costMS:quant(x.sweeps),probeAndStepMatch:true};
}
const review={scope:"Independent P0 Q1, cloud SwiftShader. Cost is beforeStep only. No desktop FPS.",pairing:web.pairing??null,firstCandidate,native:testNative,
  acceptance:"HOLD",desktopFPS:"NOT RUN",coreE21:"NOT RUN",Android:"NOT RUN",browser:web.browser,
  exact,oldProbes,step24:[a.image,b.image],observations:probed,
  reducedScans:sa.scans-sb.scans,scanPct:100*(sa.scans-sb.scans)/sa.scans};
const tmp=resolve(dir,"review.json");
if(args[0]==="--capture")write("review.json",review,2);
else assert.deepEqual(review,read(tmp),"Review differs");
console.log(JSON.stringify({native:testNative,exact,oldProbes,sides:probed.map(x=>[x.gates,x.motion.lateGround,x.motion.ordinaryClimb,x.dock,x.costMS.all])},null,2));
if([testNative,...Object.values(exact),...probed.flatMap(x=>Object.values(x.gates)),...probed.map(x=>x.motion.lateGround),oldProbes.input].includes("HOLD")||oldProbes.ownerAndHitIdentical!==81)process.exitCode=1;
