// Real private W11 candidate + C interface; isolated Node network, no water in S4.
import {readFileSync,readdirSync} from "node:fs";
import {loadForge} from "../tools/forge-loader.mjs";
import {pathToFileURL} from "node:url";
import {createHash} from "node:crypto";
import {join} from "node:path";
import assert from "node:assert/strict";
const cache=process.argv[2]??".studio-build/v01g", raw=readFileSync;
const digest=b=>createHash("sha256").update(b).digest("hex");
const dir=process.env.W11_DIST;
if(!dir)throw Error("NOT RUN: W11_DIST required");
const hash=createHash("sha256");
for(const f of readdirSync(dir).filter(f=>f.endsWith(".js")).sort())
  hash.update(f).update("\0").update(raw(join(dir,f))).update("\0");
const w11=hash.digest("hex"), c=digest(raw(".studio-build/v01g/c/hydro-preview.ts"));
assert.equal(w11,"98cf6e97553d814eaaaefb0ad75436e6bde567b79d23b6a2f264e7e3ace7dff3");
assert.equal(c,"10db4ce35af8d35863efd63ee6c34ef02eef8d3e1eeec5809fe529aa8c4d68e7");
const w=await import(pathToFileURL(join(dir,"index.js")));
const {readHydroReach}=await loadForge("/.studio-build/v01g/c/hydro-preview.ts");
const {ruralSection,ruralW11Channel}=await loadForge("/studio/forge/rural-section.ts");
function read(name,key){
  const bytes=raw(join(cache,"batches",name,key+".json"));assert.equal(digest(bytes),key);
  const b=JSON.parse(bytes);assert.equal(b.state,"HOLD");
  const inst=b.instances.find(i=>i.instanceId==="creekwind/lab-trough");
  const m=b.models[inst.modelId];
  for(const {sha256:h} of Object.values(m.lods))assert.equal(digest(raw(join(cache,"objects",h+".glb"))),h);
  return [m,inst];
}
const keys=["5039b37ef23de32e004dff745b95c94b02ef7c1e402bcfec520b20cc2cbd9f7e",
   "a8f2c91cf841c609cb91155381b9e9b001c3afaf6073e6b1b4c8e1fd6b84de1c"];
const [oldModel,oldInst]=read("mechanics",keys[0]),[model,inst]=read("channel",keys[1]);
assert.deepEqual(model,oldModel);assert.equal(inst.instanceId,oldInst.instanceId);
const flat=ruralSection(oldModel,oldInst);
assert.equal(flat.status,"HOLD_FLAT");
const run=ruralSection(model,inst);
assert.equal(run.status,"SHADOW_ONLY");
assert(Math.abs(run.grade-.005)<1e-8 && Math.abs(run.section.bottomWidth_m-.33)<1e-8);
const n=w.PARAMS.manningN.value, cells=4, sourceFlow_m3s=.004;
const {crossSections,channel}=ruralW11Channel(run,n,cells);
const doc={
  sources:[{id:channel.from,elevation_m:channel.bedUp_m}],
  flows:{[channel.from]:sourceFlow_m3s},
  points:[{kind:"outfall",id:channel.to,elevation_m:channel.bedDown_m}],
  crossSections,lakes:[],structures:[],channels:[channel]
};
const {network,issues}=w.compileWorkshop(doc);
assert(network,JSON.stringify(issues));
const negatives=[];
function reject(label,fn,re){
  assert.throws(fn,re);negatives.push(label);
}
reject("G2 flat",()=>ruralW11Channel(flat,n,cells),/slope/);
reject("excess roughness",()=>ruralW11Channel(run,1,cells),/bounds/);
reject("non-integral cells",()=>ruralW11Channel(run,n,.5),/bounds/);
const clone=structuredClone;
function mutate(label,fn,re){
  const m=clone(model),i=clone(inst);
  fn(m.local.collision_boxes,i,i.anchors[channel.from]);
  reject(label,()=>ruralSection(m,i),re);
}
mutate("stale attitude",(_,i)=>i.yawDeg+=15,/port/);
mutate("missing support",b=>b.pop(),/count/);
mutate("raised support",b=>b[5].min[1]=.08,/support/);
mutate("detached support",b=>b[4].max[1]-=.02,/support/);
mutate("support duplicated",b=>b[3].min=b[4].min,/member|support/);
mutate("wall gap",b=>b[2].min[1]+=.005,/seam/);
mutate("wall truncated",b=>b[1].max[2]-=.02,/seam/);
mutate("full plank",b=>b[1].max[0]=.19,/throat/);
mutate("port reversed",(_,i,p)=>p.axis=p.axis.map(x=>-x),/port/);
mutate("port stolen",(_,i)=>i.instanceId="creekwind/neighbour",/port/);
mutate("port height",(_,i,p)=>p.at[1]+=.02,/port/);
mutate("reverse grade",(_,i)=>i.fallPct=-1,/pitch/);
mutate("NaN grade",(_,i)=>i.fallPct=NaN,/pitch/);
for(const delta of [0,.01]){
  const bad=clone(doc);
  bad.channels[0].bedDown_m=channel.bedUp_m+delta;
  const q=w.compileWorkshop(bad);
  assert(!q.network && q.issues.some(item=>item.code==="E_SLOPE"));
  negatives.push(delta?"W11 uphill":"W11 flat");
}
const dt=.025,options={fixedStep_s:dt,maxSubsteps:4},steps=2400;
const sim=new w.HydroSim(network,options);
const readReach=t=>readHydroReach({area:w.area,linkState:sim.linkState.bind(sim),
   sampleReach:sim.sampleReach.bind(sim)},channel.id,t);
let residual_m3=0,out_m3=0,mid;
for(let i=1;i<=steps;i++){
  const status=sim.advance(dt);
  assert.equal(status.steps,1);assert.equal(status.dropped_s,0);
  if(i===steps/2)mid=clone(sim.snapshot());
  const ledger=sim.ledger(),flux=sim.linkState(channel.id).flow_m3s;
  assert(Number.isFinite(flux)&&flux>=0);out_m3+=flux*dt;
  assert(Math.abs(ledger.externalOut_m3-out_m3)<1e-9 && ledger.overtop_m3===0);
  residual_m3=Math.max(residual_m3,Math.abs(ledger.residual_m3));
}
const before=JSON.stringify(sim.snapshot()), readings=[0,.5,1].map(readReach);
assert(readings.every(r=>r.mode==="w11-shadow" && r.depth_m>0 && r.meanVelocity_ms>0 &&
    r.depth_m<run.section.bankfullDepth_m && Math.abs(r.area_m2-r.depth_m*.33)<1e-9));
assert(Math.abs(readings[2].outletFlow_m3s-sourceFlow_m3s)<1e-6 && residual_m3<1e-9);
assert(Math.abs(sim.ledger().externalIn_m3-steps*dt*sourceFlow_m3s)<1e-9);
assert.equal(JSON.stringify(sim.snapshot()),before,"reader changed persistent snapshot");
const restored=new w.HydroSim(network,options);restored.restore(mid);
for(let j=steps/2;j<steps;j++)restored.advance(dt);
assert.deepEqual(restored.snapshot(),sim.snapshot());
const changed=clone(network);changed.links[0].section.bottomWidth_m+=.003;
const wrong=new w.HydroSim(changed,options),start=JSON.stringify(wrong.snapshot());
reject("changed geometry",()=>wrong.restore(mid),/配置/);
assert.equal(JSON.stringify(wrong.snapshot()),start);
console.log(JSON.stringify({schema:"ws.v01g.w11-specimen.1",sources:{
   stage:keys,w11,c,cRef:"e25bf424de745ed3ab112674885b9fca43a530a7",
   files:Object.fromEntries(["studio/forge/rural-section.ts","studio/forge/rural-frame.ts",
     "tests/v01g-channel.mjs"].map(path=>[path,digest(raw(path))]))},
   physicalSpec:run,flat:flat.status,negatives,fixture:"synthetic inflow -> actual inclined mesh section -> isolated outlet",
   manningN:n,calibrated:false,cells,sourceFlow_m3s,steps,dt,issues,readings,ledger:sim.ledger(),residual_m3,
   replay:"snapshot V2, second half identical",S4:"NOT RUN",Android:"NOT RUN",admission:"HOLD"},null,2));
