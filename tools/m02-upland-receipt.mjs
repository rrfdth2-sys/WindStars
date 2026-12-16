// Bind both production dispositions to the exact bytes. The legacy builder
// and touch runner happen to serialize the same file rows in different key orders.
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync as read,writeFileSync as write,readdirSync,lstatSync} from "node:fs";
import {join} from "node:path";
const [web,out,...witnesses]=process.argv.slice(2);
const json=p=>JSON.parse(read(p)),sha=x=>createHash("sha256").update(x).digest("hex");
const file="studio/examples/m02/ridge-tide.manifest.json",manifest=json(file),build=json(web+".receipt.json");
const rows=readdirSync(web,{recursive:true}).sort().flatMap(name=>{
 const path=join(web,name),s=lstatSync(path);assert(!s.isSymbolicLink());
 return s.isFile()?[{name,bytes:s.size,sha256:sha(read(path))}]:[];
});
const renderHash=sha(JSON.stringify(rows.map(({name,bytes,sha256})=>({name,sha256,bytes}))));
assert.deepEqual(build.result,{files:rows.length,bytes:rows.reduce((n,q)=>n+q.bytes,0),sha256:sha(JSON.stringify(rows))});
assert.equal(build.source.world,manifest.terrain);
const host=rows.filter(r=>r.name.startsWith("assets/m02-dual-entry-"));assert.equal(host.length,1);
const compiled=read(join(web,host[0].name),"utf8");
const seen=new Set(),contexts=[],held=[];
for(const dir of witnesses){
 const raw=join(dir,"receipt.json"),touch=json(raw),branch=manifest.regions.find(r=>r.routeSha256===touch.source.localRoute);
 assert(branch&&touch.source.localWorks===branch.worksSha256&&touch.source.localAtlas===sha(read(file)));
 assert.equal(touch.source.web,renderHash);assert.equal(touch.source.terrain,manifest.terrain);
 assert.equal(touch.source.bytes,build.result.bytes);assert.equal(touch.source.files,rows.length);
 const stem="studio/examples/m02/"+branch.id.slice(4);
 assert.equal(sha(read(stem+".route.json")),branch.routeSha256);
 assert.equal(sha(read(stem+".earthwork.json")),branch.worksSha256);
 assert([branch.id,branch.routeSha256,...branch.stops.map(s=>s.id)].every(t=>compiled.includes(t)));
 for(const [name,h] of Object.entries(touch.snapshots)){
  assert(/^[a-zA-Z0-9-]+$/.test(name));assert.equal(sha(read(join(dir,name+".png"))),h);
 }
 const events=touch.events,arrivals=events.filter(e=>e.name.startsWith("final at "));
 if(touch.result==="HOLD"){
  assert(touch.error,"running evidence must not be frozen as a failure");
  held.push({id:branch.id,sha256:sha(read(raw)),status:touch.result,error:touch.error.split("\n")[0],
   arrived:arrivals.map(e=>[e.station,e.s,e.v]),snapshots:touch.snapshots});
  continue;
 }
 assert(touch.result.startsWith("PASS")&&touch.saveIsolation.startsWith("PASS")&&touch.faults.length===0);
 assert(!seen.has(branch.id));seen.add(branch.id);
 assert.equal(arrivals.length,2);
 for(const [j,q] of arrivals.entries()){
  const stop=branch.stops[1-j];
  assert.equal(q.active,branch.id);assert.equal(q.station,stop.id);
  assert(Math.abs(q.s-stop.sM)<=.04&&q.v===0&&!q.blocker&&q.queries>0&&q.actualFixedMotion[1]<=.052);
  assert(Math.hypot(...q.cart.map((v,k)=>v-stop.position[k]))<=.04);
 }
 const chart=events.find(e=>e.name.startsWith("world chart selected"));
 assert.deepEqual(chart.owners,[branch.id]);
 assert.equal(chart.actual,branch.layer==="L0"?"7/14/3":"2/1/1");
 const reload=events.find(e=>e.name.startsWith("reopened same"));
 assert(reload&&reload.reloadErrorM<.05);
 assert(events.filter(e=>e.name.startsWith("walkable exit")).length===2);
 assert.equal(events.at(-1).name,"walked back to first old entrance");
 contexts.push({id:branch.id,layer:branch.layer,raw:"checks/m02/"+branch.id.slice(4)+"-touch.json",
  sha256:sha(read(raw)),result:touch.result,localRoute:touch.source.localRoute,localWorks:touch.source.localWorks,
  localAtlas:touch.source.localAtlas,chart:chart.actual,stopPair:arrivals.map(q=>({station:q.station,sM:q.s,v:q.v})),
  motion:arrivals[1].actualFixedMotion,queries:events.filter(e=>e.name.startsWith("walkable exit")).at(-1).queries,
  reloadErrorM:reload.reloadErrorM,saveIsolation:touch.saveIsolation});
}
const complete=manifest.regions.every(r=>seen.has(r.id));
const previous=json("checks/m02/dual-world-production-touch.json").build.result;
const receipt={schema:"windstars.m02.upland-host.L2.v1",result:complete?"PASS separate native touch round trips, no loop or through service between branches":"HOLD partial evidence",
 build,host:host[0],inventory:{builderOrder:"name,bytes,sha256",touchOrder:"name,sha256,bytes",touchHash:renderHash,
  priorDual:previous,deltaBytes:build.result.bytes-previous.bytes},
 manifest:sha(read(file)),contexts,held,signing:"NOT RUN",android:"NOT RUN",crossLayerLink:"HOLD",release:"HOLD"};
write(out,JSON.stringify(receipt,null,2)+"\n");
console.log(receipt.result,seen,held.length,receipt.inventory);
if(!complete)process.exitCode=1;
