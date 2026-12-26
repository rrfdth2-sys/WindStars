// Compare the three clean runs and independently check the browser's fixed-step trace.
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {lstatSync,readFileSync,readdirSync,writeFileSync} from "node:fs";
import {dirname,join,resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {gunzipSync} from "node:zlib";
const [base,off,on,test,out]=process.argv.slice(2).map(p=>resolve(p));
assert(out,"node 47-verify.mjs BASE OFF COACH TEST NEW_RESULT.json");
const stage=dirname(fileURLToPath(import.meta.url));
const sha=b=>createHash("sha256").update(b).digest("hex"),digest=a=>sha(JSON.stringify(a));
const hash=p=>sha(readFileSync(p)),json=p=>JSON.parse(readFileSync(p));
const inv=p=>readdirSync(p,{recursive:true}).map(n=>n.replaceAll("\\","/")).sort().flatMap(name=>{
  const file=join(p,name),s=lstatSync(file);
  assert(!s.isSymbolicLink());return s.isFile()?[{name,bytes:s.size,sha256:hash(file)}]:[];
});
const load=(path,mode)=>{
 const m=json(join(path,"47-build.json")),web=inv(join(path,"web")),raw=inv(join(path,"source"));
 assert(m.mode===mode&&m.typecheck&&m.reversed);
 assert.equal(raw.length,797);assert.equal(digest(raw),m.base);
 assert.deepEqual(m.result,{files:web.length,bytes:web.reduce((s,f)=>s+f.bytes,0),sha256:digest(web)});
 for(const [file,h] of Object.entries(m.patches))assert.equal(hash(join(stage,file)),h);
 return {m,web};
};
const b=load(base,"--base"),d=load(off,"--off"),a=load(on,"--coach");
for(const run of [d,a]){
 assert.equal(run.m.base,b.m.base);
 assert.deepEqual(run.m.requiredInputs,b.m.requiredInputs);
 assert.deepEqual(run.m.versions,b.m.versions);
 assert.deepEqual(run.m.assets,b.m.assets);
}
assert.equal(a.m.saveRegression.status,"PASS");assert.equal(a.m.saveRegression.cases.length,30);
assert.deepEqual(a.m.saveRegression,d.m.saveRegression);
assert.deepEqual(b.web,d.web);assert.notEqual(a.m.result.sha256,b.m.result.sha256);
assert.deepEqual(a.m.changed,d.m.changed);assert.equal(a.m.compiledSource,d.m.compiledSource);
const payload=run=>run.web.filter(x=>x.name!=="index.html"&&!x.name.endsWith(".js"));
assert.deepEqual(payload(b),payload(a));
const gameName="src/game.ts",find=(m,name)=>m.changed.find(x=>x.name===name);
assert.equal(find(a.m,gameName).sha256,"ddd4b17d4c0b78518e0e938c71f615967133ed6ed0fa38d1da54e6684679ba40");
const delta=a.m.changed.filter(x=>x.sha256!==find(b.m,x.name)?.sha256);
assert.deepEqual(delta.map(x=>x.name).sort(),["src/cartography/active.ts","src/cartography/m02-coach-service.local.ts",
 "src/cartography/m02-dual-entry.ts","src/cartography/m02-unified-yard.local.ts","src/core/m02-coach-origin.local.ts",
 "src/core/u01-v2-copy.ts","src/main.ts","vite.m02-world.config.ts"].sort());
const testFile=join(test,"receipt.json"),run=json(testFile);
assert.equal(run.status,"PASS_PRIVATE_R20_COACH_ROUNDTRIP");assert.deepEqual(run.errors,[]);
assert.equal(run.events.at(-1).kind,"verified");assert(!run.events.some(e=>e.kind==="failed"));
assert.equal(run.test,hash(join(stage,"47-web.mjs")));assert.equal(run.server,hash(join(stage,"47-serve.mjs")));
assert.deepEqual(run.build,a.m.result);
const event=k=>{const r=run.events.filter(v=>v.kind===k);assert.equal(r.length,1,k);return r[0];};
const {rows,inputs}=JSON.parse(gunzipSync(readFileSync(join(test,"trace.json.gz"))));
const continuous=event("continuous-fixed-steps"),start=event("ready"),parked=event("docked"),east=event("no-exit-at-east"),end=event("dry-platform");
assert.equal(digest(rows),continuous.sha256);assert.equal(rows.length,continuous.count);
assert.deepEqual(inputs,continuous.inputs);assert(inputs.every(e=>e.trusted));
const first=event("isolated-first-boot"),references=["underway","before-reload","after-reload","stopped-safe","restarted-safe"];
const reload=event("reload-safe-at-deck"),reset=event("new-station-after-stop");
assert(reload.berth==="surface"&&reset.berth==="surface"&&reset.phase==="ready"&&reset.deck&&reset.ground&&!reset.door);
assert(reset.seat.phase==="walk"&&reset.seat.capsule&&reset.s===0&&reset.v===0&&reset.legs===0);
assert.deepEqual(reset.buttons.map(x=>x.slice(0,2)),[["call",false]]);
assert.equal(event("verified").legacyUnchanged,8);
for(const name of references){const e=event(name);assert.deepEqual(e.keys,first.keys);assert.deepEqual(e.position,first.position);}
assert.equal(Object.keys(first.keys).length,8);
const panels=run.events.filter(x=>x.kind==="panel-layout");
assert.deepEqual(panels.map(x=>x.where),["boarding","compact","portrait","resumed","seated","east","off"]);
for(const p of panels)assert(!p.clipped&&p.labels[0][2]<=p.labels[1][0]&&p.labels.every(r=>r[3]<=p.description[1]));
const screens=run.events.filter(x=>x.kind==="screen");
for(const x of screens){assert(/^[a-z]+$/.test(x.name));assert.equal(x.sha256,hash(join(test,x.name+".png")));}
const xyz=p=>[p.x,p.y,p.z],distance=(p,q)=>Math.hypot(...p.map((x,i)=>x-q[i]));
const vec=q=>xyz(q.body);
const legs=[["empty",start,parked],["outbound",parked,east],["inbound",east,end]].map(([leg,from,to])=>{
  const samples=rows.filter(x=>x.tick>=from.tick&&x.tick<=to.tick);
  assert(samples.length>600);assert.equal(to.v,0);
  const moving=samples.filter((q,k)=>k&&q.s>samples[k-1].s+1e-8);
  const span=to.s-from.s;
  const startP=vec(from),finishP=vec(to);
  const direct=distance(startP,finishP);
  assert(span>18&&span<19.3&&direct>18&&direct<19.3);
  let sum=0,max=0,rail=0;
  for(let i=1;i<samples.length;i++){
    const now=samples[i],prev=samples[i-1];
    const step=distance(vec(now),vec(prev));
    assert(now.s>=prev.s&&step<=.07);
    if(now.s>prev.s&&leg!=="empty"){
     assert(!now.seat.capsule&&now.seat.phase==="seated");
     assert(now.lock||now.phase==="docked"&&now.v===0);
    }
    sum+=step;max=Math.max(max,step);rail+=now.s-prev.s;
  }
  assert(sum>18&&max>.01&&Math.abs(rail-span)<.0001&&moving.length>600);
  return {leg,from:from.berth,to:to.berth,arcM:span,bodyDisplacementM:direct,bodyPathM:sum,maxBodyStepM:max,
    movingTicks:moving.length,peakMps:Math.max(...samples.map(x=>x.v)),terminalMps:to.v};
});
assert.equal(legs.reduce((s,l)=>s+l.movingTicks,0),continuous.travel.continuousSteps);
assert.equal(distance(vec(start),vec(east))<.004,true);assert(distance(vec(parked),vec(end))<.004);
for(const [i,row] of rows.entries()){
 assert(row.tick===i+1&&row.same&&row.receiver&&row.point==="through"&&!row.hold&&!row.travel.lastFault);
 assert.equal(row.id,start.id);assert.deepEqual(row.handles,start.handles);
 assert.deepEqual(row.mine,start.mine);
 assert(row.shaft===null);
}
assert.equal(event("retract-blocked").blocked,1);
assert.equal(event("retract-blocked").door,true);
assert(end.deck&&end.ground&&!end.door&&end.seat.capsule&&end.seat.phase==="walk");
const stop=event("emergency-holds");
assert(stop.clickTick+1===stop.nextTick&&stop.firstHoldStepM<=.07&&stop.stillTicks>=24);
assert(stop.hold==="user-stop"&&stop.speedBefore>0&&stop.speedAfter===0&&!stop.door&&stop.legs===0);
// The separate M04-D observation belongs to another stop. Cross-check IDs
// and the horizontal coordinates only. No sign physics are simulated here.
const transfer=json(join(on,"source/studio/examples/m02/ridge-transfer.candidate.json"));
const posts=json(join(on,"source/studio/examples/m02/silver-ridge.route.json")).construction.stops;
const north=posts.find(s=>s.id==="m02.silver-ridge.b");
assert(transfer.id==="m02.ridge-tide.exchange"&&north.title==="岩台北站"&&transfer.title==="银岭换乘站");
const signFoot=[-114.01778,29.12347,-209.79362];
const separation=p=>Math.hypot(p[0]-signFoot[0],p[2]-signFoot[2]);
const nextStop={sourceCommit:"683f1c690c483c527c76e582a3dc45e1e5fa5dec",source:"docs/m04-d/station-contact.md",
 route:transfer.id,other:north.id,reportedSignContactFoot:signFoot,fromWaitingSpotM:separation(start.player),
 nearestSampleXZMetres:rows.reduce((m,r)=>Math.min(m,separation(r.player)),Infinity),
 signRetest:"NOT RUN · different station and host"};
assert(nextStop.nearestSampleXZMetres>40);
const files=Object.fromEntries(["47-coach.patch","47-build.mjs","47-serve.mjs","47-web.mjs","47-verify.mjs"].map(n=>[n,hash(join(stage,n))]));
files["47-web.json"]=hash(testFile);
const proof={status:"PASS_PRIVATE_R20_WEB_ONLY",files,nextStop,
 build:{versions:a.m.versions,node:a.m.node,requiredInputs:a.m.requiredInputs,patches:a.m.patches,
   pristine:{files:a.m.baselineCount,sha256:a.m.base},reversedAndTypechecked:["base","off","coach"],
   originalPlusPriorPatches:b.m.compiledSource,withCoachPatch:a.m.compiledSource,
   delta,priorGame:find(a.m,gameName),base:b.m.result,off:d.m.result,on:a.m.result,
   webOffSameBytes:true,verifiedUnchangedStaticFiles:b.m.assets.length,unchangedStaticDigest:digest(b.m.assets),
   unchangedGlbs:payload(a).filter(x=>x.name.endsWith(".glb")).length,
   saveRegression:a.m.saveRegression,offGate:d.m.originProof,onGate:a.m.originProof},
 run:{browser:run.browser,viewport:run.viewport,status:run.status,id:start.id,
    legs,continuousSteps:continuous.travel.continuousSteps,fixedTicks:rows.length,
    traceSha256:continuous.sha256,walkM:continuous.walkM,peakGapM:continuous.peakGap,
    mineStationary:true,closedPort:start.closedPort,cap:start.cap,forge:start.forge,shaftAuthority:null,
    originalEightSyntheticKeysUnchanged:["isolated-first-boot",...references],screens:screens.map(x=>x.name),panels:panels.map(x=>x.where),profile:run.host,
    warnings:run.warnings,errors:run.errors,emergency:stop,restarted:{berth:reset.berth,phase:reset.phase,s:reset.s,deck:reset.deck,seat:reset.seat,buttons:reset.buttons}},
 boundaries:{realPlayerSave:"NOT RUN",R8_P0_49:"NOT RUN",Windows:"NOT RUN",Android:"NOT RUN",signing:"NOT RUN",FPS:"NOT RUN",
  route:"Existing east coach only. No shaft or cross-region grant.",newRailM:0}};
writeFileSync(out,JSON.stringify(proof,null,2)+"\n",{mode:0o600,flag:"wx"});
console.log(proof.status,legs,files["47-web.json"]);
