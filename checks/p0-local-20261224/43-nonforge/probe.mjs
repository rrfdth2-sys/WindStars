// One headless Edge, isolated contexts. Real appassets index.html, trusted
// keys and touches. No change to clocks, game state, controls or route rights.
import {run} from "./driver.mjs";
import fs from "node:fs";
import os from "node:os";
import assert from "node:assert/strict";
import {resolve,join} from "node:path";
const root=resolve("checks/p0/work/43-nonforge"),lock=resolve("checks/p0/work/p0-browser.lock");
const other=["../M02-Train-UX/evidence/map-p021/m02-browser.lock","../M03-Exploration-Art/checks/m03-frame-matrices/private/host/checks/p0/work/p0-browser.lock"];
const plan=[["opt","meadow"],["opt","tide"]];
const [tag="read",...keys]=process.argv.slice(2);
assert(/^[a-z0-9-]+$/.test(tag));
const cases=keys.length?keys.map(k=>plan.find(([m,p])=>m+"-"+p===k)):plan;
assert(cases.length&&cases.every(Boolean)&&new Set(cases).size===cases.length);
const work=join(root,tag);assert(!fs.existsSync(work));
assert(os.freemem()>3*2**30&&!other.some(x=>fs.existsSync(x)),"busy");
const stamp=String(process.pid);fs.mkdirSync(work);fs.writeFileSync(lock,stamp,{flag:"wx"});
try{
 await run(tag,cases,async({mode,site,page,row,mark,state,start,check,verifySave,flush})=>{
  const verify=v=>{
   const c=v.cells;
   assert(c&&c.total===14467&&!c.fallback&&c.buffers.length===2&&c.buffers.every(Boolean));
   assert(v.local&&v.solver&&v.solver.restored+v.solver.bypass===v.solver.steps);
   assert(!v.yard.grant&&v.yard.receiver.bufferEnabled&&v.yard.receiver.bufferSolid&&!v.yard.receiver.authority);
   assert(!v.sealed.routable&&v.shaft.noPublicRouting&&v.shaft.hit>0&&v.shaft.hit<1);
   assert(/RX\s*7700S/i.test(v.gpu)&&!/swiftshader|software|llvmpipe/i.test(v.gpu),v.gpu);
  };
  verify(start);
  await page.waitForFunction(()=>!!window.mapShot&&document.getElementById("world").__p0SealedRead().steps>=96,null,{timeout:45000});
  row.pre=await state();verify(row.pre);assert(site==="tide"?Math.abs(row.pre.yard.player[1]+25.574)<.25:Math.abs(row.pre.yard.player[2]-115)<.5);
  const origin=row.pre.yard.player[0];
  await page.keyboard.down("ControlLeft");
  try{
   await page.keyboard.down("KeyA");
   try{await page.waitForFunction(x=>JSON.parse(document.querySelector("#world").dataset.m02UnifiedYard).dock.player[0]<x-.63,origin,{timeout:15000})}
   finally{await page.keyboard.up("KeyA")}
   row.left=await state();verify(row.left);
   await page.keyboard.down("KeyD");
   try{await page.waitForFunction(x=>JSON.parse(document.querySelector("#world").dataset.m02UnifiedYard).dock.player[0]>x+.22,origin,{timeout:15000})}
   finally{await page.keyboard.up("KeyD")}
  }finally{await page.keyboard.up("ControlLeft")}
  row.walk=await state();verify(row.walk);flush();
  await page.waitForFunction(n=>document.querySelector("#world").__p0SealedRead().steps>=n+16,row.walk.cells.steps,{timeout:15000});
  await page.evaluate(()=>{document.querySelector("#world").__p30Census(true)});
  await page.waitForFunction(()=>!!document.querySelector("#world").__p30Census(),null,{timeout:20000});
  row.census=await page.evaluate(()=>document.querySelector("#world").__p30Census());flush();
  await page.waitForFunction(n=>document.querySelector("#world").__p0SealedRead().steps>=n,row.census.step+12,{timeout:20000});
  const post=row.post=await state();verify(post);check();
  const f=row.census.buckets.forge;
  assert.equal(f.enabled,row.walk.cells.active);assert.equal(f.enabled,post.cells.active);assert.equal(f.all,post.cells.total);
  assert.equal(row.census.masked,post.solver.masked);
  mark("cold-set-preserved",{step:row.census.step,forge:f.enabled,others:row.census.buckets.outsideForge.enabled});
  await verifySave();
 });
}finally{
 if(fs.existsSync(lock)&&fs.readFileSync(lock,"utf8")===stamp)fs.renameSync(lock,join(work,"released.lock"));
}
