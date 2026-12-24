// Read-only, one reverse-order run of the exact two M02 payloads.
// Capture the existing meter during the original crossing, not before it.
import fs from "node:fs";
import assert from "node:assert/strict";
import os from "node:os";
import {createHash} from "node:crypto";
import {resolve,join} from "node:path";
import {pathToFileURL} from "node:url";
const sha=b=>createHash("sha256").update(b).digest("hex");
const core="../M02-Train-UX/",p=core+"checks/m02/local-m02-train-ux-20261224/";
const pin=(name,digest)=>{
  const b=fs.readFileSync(name);assert.equal(sha(b),digest,name);return b.toString();
};
const base=pin(p+"34-pair.mjs","c34df5d41f26a73c454e1812b259fbc1264227cd52ed57500255392528c3c37e");
const route=pin(p+"40-route.mjs","1b9f253ce135f49085f84653017652530292c188220972fc340c5efc8b898dc2");
pin(core+"Unified-Map-7ee4e10-M02/tests/m02-r20-summon-build.local.mjs","d9da2679a27d32e0b16b26c6144dd6eebdc59043a2c34eab7e0cc795298731d5");
const before=JSON.parse(pin(p+"40-edge.json","30464f58635ba29dec51f194ad5627566f76d290f31812b54c25ed7538e2666b"));
const dir=resolve("checks/p0/work/20-motion"),lock=resolve("checks/p0/work/p0-browser.lock");
assert(!fs.existsSync(dir)&&!fs.existsSync(lock));
assert(os.freemem()>=3*2**30);
const edit=(s,a,b)=>{assert.equal(s.split(a).length,2,a);return s.replace(a,()=>b);};
let driver=base.split("async function paired(")[0];
for(const [from,to] of [
 ['d="checks/m02/','d="../M02-Train-UX/checks/m02/'],
 ['next="Unified-Map-','next="../M02-Train-UX/Unified-Map-'],
 ['fs.mkdtempSync(resolve("evidence/map-p014/edge-"))','resolve("checks/p0/work/20-motion")'],
 ['["ordered-abd","joint"]','["memo","d19"]'],
 ['mode==="joint"?"Map-AB-16-R20":next','mode==="memo"?"../M02-Train-UX/Map-Clear-18-R20":"../M02-Train-UX/Map-D19-R20"'],
 ['mode==="joint"?"33-joint":"29-ordered-abd"','mode==="memo"?"36-memo":"39-d19"'],
 ['feet:d.m02Feet','solver:c.__p0SolverRead?.()??null,feet:d.m02Feet']
])driver=edit(driver,from,to);
assert.equal(driver.split("!fs.existsSync(p0Lock)").length,3);
driver=driver.replaceAll("!fs.existsSync(p0Lock)",'read(p0Lock,"utf8")===String(process.pid)');
const guard=route.slice(route.indexOf(" const guard=v=>"),route.indexOf(' if(site==="yard"){'));
const legs=route.slice(route.indexOf("  const leg=async"),route.indexOf("  const {rows,events}=await"));
const summary=route.slice(route.indexOf('  mark("cross-and-return"'),route.indexOf("\n }\n\n});"));
assert(guard.includes("guard(start)")&&legs.includes("leg(\"KeyA\"")&&summary.includes("route-intervals"));
const routeProbe=async({page,row,mode,mark,state,start})=>{
  /*GUARD*/
  await page.waitForFunction(()=>!!window.mapShot,null,{timeout:50000});
  const frame=await page.evaluate(()=>window.mapShot);
  assert(frame.error===0&&frame.nonempty);mark("visible-frame",frame);
  const position=async()=>page.evaluate(()=>{
    const d=JSON.parse(document.querySelector("#world").dataset.m02UnifiedYard);
    return {xyz:d.dock.player,grounded:d.dock.grounded,authorized:d.routeGrant,occupied:d.occupiedAvatar,receiver:d.receiver,mine:d.mine.xyz};
  });
  // Match the measured post-meter start by physics step. Do not run an idle meter.
  await page.waitForFunction(()=>document.querySelector("#world").__p0SealedRead().steps>=540,null,{timeout:48000});
  const a=await position();assert(Math.abs(a.xyz[0])<.35&&a.grounded);
  row.pre=await state();guard(row.pre);
  await page.evaluate(()=>{
    const c=document.querySelector("#world"),raw=document.querySelector("#ws-full-perf-raw");
    const rows=[],events=[],counts=[];
    const key=e=>{if(e.isTrusted&&["KeyD","KeyA"].includes(e.code))events.push([e.type,e.code,rows.length]);};
    const sample=t=>{
      const y=JSON.parse(c.dataset.m02UnifiedYard),s=c.__p0SealedRead(),j=c.__p0LocalRead(),k=c.__p0SolverRead?.();
      rows.push([t,s.steps,...y.dock.player,y.dock.grounded,y.routeGrant,y.occupiedAvatar,y.receiver.bufferSolid,k?.steps,k?.restored,k?.bypass]);
      counts.push([s.fullIndexes,j.demand,j.why.castRay??0,j.why.castRayAndGetNormal??0,j.stepBuilds,s.changes,s.updates,s.active,
        k?.activated,k?.invalidated,k?.visits,k?.masked,s.scans,s.queries,j.reads,j.explicit,j.age,j.deferred,k?.remaining]);
      if(!raw.value&&rows.length<400)requestAnimationFrame(sample);
      else window.motionDone=true;
    };
    document.addEventListener("click",e=>{
      if(e.isTrusted&&e.target.id==="ws-full-perf-run"){
        addEventListener("keydown",key,true);addEventListener("keyup",key,true);
        window.motionData={rows,events,counts};requestAnimationFrame(sample);
      }
    },true);
  });
  await page.locator("#ws-full-perf-run").tap({timeout:65000});
  await page.waitForFunction(()=>window.motionData?.rows.length>=3,null,{timeout:12000});
  /*LEGS*/
  await page.waitForFunction(()=>window.motionDone,null,{timeout:32000});
  const data=await page.evaluate(()=>({trace:window.motionData,perf:JSON.parse(document.querySelector("#ws-full-perf-raw").value)}));
  row.perf=data.perf;row.trace=data.trace;
  const {rows,events}=row.trace;
  assert.equal(row.perf.status,"complete");assert.equal(row.perf.captureMs,10000);
  assert.deepEqual(row.perf.resolution,[1280,720]);assert.equal(row.perf.renderScale,1);
  assert(row.perf.frames.every(f=>f.fixed===6&&f.solverCalls===6&&f.steps===6&&f.colliders===66225));
  /*SUMMARY*/
};
const probe=edit(edit(edit(routeProbe.toString(),"/*GUARD*/",guard),"/*LEGS*/",legs),"/*SUMMARY*/",summary);
const body=driver+"\nexport const measure="+probe+";\n";
fs.writeFileSync(lock,String(process.pid),{flag:"wx"});
try{
  fs.mkdirSync(dir);const target=join(dir,"pinned.mjs");
  fs.writeFileSync(target,body,{flag:"wx"});
  const {run,measure}=await import(pathToFileURL(target));
  const result=await run("motion-reverse",[["d19","meadow"],["memo","meadow"]],measure);
  for(const c of result.cases){
    const old=before.cases.find(t=>t.mode===c.mode&&t.site==="meadow");
    assert.equal(c.seed,old.seed);assert.deepEqual(c.source,old.source);
    assert.deepEqual(c.events.find(e=>e.stage==="visible-frame").data,old.events.find(e=>e.stage==="visible-frame").data);
    console.log(c.mode,c.status,c.trace.events,c.perf.frames.length,c.trace.rows.length);
  }
}finally{
  if(fs.readFileSync(lock,"utf8")===String(process.pid))fs.unlinkSync(lock);
}
