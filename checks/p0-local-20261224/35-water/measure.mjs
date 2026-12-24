// One headless Edge, isolated contexts. Real appassets index.html, trusted
// keys and touches. No change to clocks, game state, controls or route rights.
import {run} from "./driver.mjs";
import fs from "node:fs";
import os from "node:os";
import assert from "node:assert/strict";
import {resolve,join} from "node:path";
const root=resolve("checks/p0/work/35-water"),lock=resolve("checks/p0/work/p0-browser.lock");
const other=["../M02-Train-UX/evidence/map-p021/m02-browser.lock","../M03-Exploration-Art/checks/m03-frame-matrices/private/host/checks/p0/work/p0-browser.lock"];
const plan=[["query","meadow"],["opt","meadow"],["opt","tide"]];
const [tag="pair",...keys]=process.argv.slice(2);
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
  const photo=await page.evaluate(()=>window.mapShot);
  assert(photo.nonempty&&photo.error===0);mark("first-frame",photo);
  const under=site==="tide";
  const position=async()=>page.evaluate(()=>{
   const c=document.querySelector("#world"),d=c.dataset,y=JSON.parse(d.m02UnifiedYard).dock;
   return {xyz:y.player,ground:y.grounded,capsule:d.m02AvatarCollider,phase:d.m02RidePhase,station:d.m02Station,
    board:d.m02CanBoard,serial:d.m02RideRevision,speed:d.m02Speed,steps:c.__p0SealedRead().steps};
  });
  const p=await position();mark("position",p);
  if(under)assert(Math.hypot(p.xyz[0]+90.02,p.xyz[1]+25.586,p.xyz[2]+198.24)<.25,"Tide Hall did not restore");
  else assert(Math.hypot(p.xyz[0],p.xyz[2]-115)<.5&&p.xyz[1]>0,"meadow did not restore");
  row.preIdle=await state();
  if(!under){
  await page.locator("#ws-full-perf-run").tap({timeout:40000});
  await page.waitForFunction(()=>!!document.querySelector("#ws-full-perf-raw").value,null,{timeout:40000});
  row.idle=await page.evaluate(()=>JSON.parse(document.querySelector("#ws-full-perf-raw").value));
  row.afterIdle=await state();flush();verify(row.afterIdle);check();
  assert.equal(row.idle.status,"complete");assert.equal(row.idle.captureMs,10000);
  assert.deepEqual(row.idle.resolution,[1280,720]);assert.equal(row.idle.renderScale,1);
  assert(row.idle.frames.length>2&&row.idle.frames.every(f=>f.steps===f.fixed&&f.fixed===f.solverCalls&&f.draw>0));
  mark("idle",{fps:row.idle.stats.fps,p95:row.idle.stats.raf.p95,frames:row.idle.frames.length});
  }
  // Three traversals and return in the original low walking gear. Include
  // reversals and key dispatch waits within the travel window.
  await page.evaluate(()=>{
   const c=document.querySelector("#world"),a=window.trip={rows:[],keys:[],held:""};
   const evt=e=>{
    if(!e.isTrusted||!["KeyD","KeyA"].includes(e.code))return;
    a.held=e.type==="keydown"?e.code:"";a.keys.push([e.type,e.code,a.rows.length]);
   };
   addEventListener("keydown",evt,true);addEventListener("keyup",evt,true);
   const sample=t=>{
    const y=JSON.parse(c.dataset.m02UnifiedYard),q=c.__p0SealedRead();
    const v={...c.__p32(),draw:c.__p34.last[0],tri:c.__p34.last[1]};a.fields??=Object.keys(v);a.rows.push([t,q.steps,...y.dock.player,y.dock.grounded,q.active,+y.routeGrant,+y.occupiedAvatar,+y.receiver.bufferSolid,a.held,...Object.values(v)]);
    if(!a.done&&a.rows.length<320)requestAnimationFrame(sample);
   };requestAnimationFrame(sample);
  });
  const origin=p.xyz[0],width=under ? .55 : 1.15;
  await page.keyboard.down("ControlLeft");
  try{
   for(const [code,target]of [["KeyA",-width],["KeyD",width],["KeyA",-width],["KeyD",0]]){
    await page.keyboard.down(code);
    try{await page.waitForFunction(([origin,target,code])=>{
     const r=window.trip.rows.at(-1);if(!r||r[10]!==code)return false;
     return (code==="KeyA"?r[2]-origin<=target:r[2]-origin>=target)||window.trip.rows.length>=160;
    },[origin,target,code],{timeout:14000})}finally{await page.keyboard.up(code)}
   }
  }finally{await page.keyboard.up("ControlLeft")}
  await page.evaluate(()=>{window.trip.end=window.trip.rows.length});
  await page.waitForFunction(()=>window.trip.rows.length>=window.trip.end+14,null,{timeout:20000});
  row.travel=await page.evaluate(()=>{window.trip.done=true;return window.trip});
  row.afterWalk=await state();flush();verify(row.afterWalk);check();
  const stop=await position();mark("walking-end",stop);
  assert(row.travel.keys.length===8&&row.travel.rows.every(r=>!r[7]&&!r[8]&&r[9]));
  assert(Math.abs(stop.xyz[1]-p.xyz[1])<.38&&Math.abs(stop.xyz[2]-p.xyz[2])<.5);
  if(under){
   const control=k=>page.locator('#m02-rail-controls [data-m02="'+k+'"]:visible');
   if(stop.board==="true"&&await control("board").count()===1){
    await control("board").tap({timeout:18000});
    await page.waitForFunction(()=>document.querySelector("#world").dataset.m02RidePhase==="ride",null,{timeout:18000});
    const seated=await position();mark("board",seated);
    assert(seated.capsule==="false"&&+seated.speed===0);
    await control("exit").tap({timeout:18000});
    await page.waitForFunction(()=>{const d=document.querySelector("#world").dataset;return d.m02RidePhase==="walk"&&d.m02Feet==="true"&&d.m02AvatarCollider==="true"},null,{timeout:20000});
    mark("exit",await position());verify(await state());
   }else mark("board-not-offered",stop);
  }
  if(!under&&mode==="query") {
   await page.evaluate(pair=>{const q=document.querySelector("#world").__p34;q.out=null;q.pair=pair;q.want=true},mode==="opt");
   await page.waitForFunction(()=>!!document.querySelector("#world").__p34.out,null,{timeout:18000});
   row.profile=await page.evaluate(()=>document.querySelector("#world").__p34.out);
   mark("profile",{all:(row.profile.single??row.profile.replay).draw,diff:row.profile.diff});
   await page.evaluate(()=>new Promise(resolve=>{let k=0;function go(){if(++k>=10)resolve();else requestAnimationFrame(go)}requestAnimationFrame(go)}));
  }
  if(!under&&mode==="opt"){
    for(const bank of [false,true]){
      await page.evaluate(bank=>{const q=document.querySelector("#world").__p34;q.out=null;q.bank=bank;q.want=true},bank);
      await page.waitForFunction(()=>!!document.querySelector("#world").__p34.out,null,{timeout:20000});
      await page.evaluate(()=>new Promise(resolve=>{let k=0;function go(){if(++k>=5)resolve();else requestAnimationFrame(go)}requestAnimationFrame(go)}));
      const pair=await page.evaluate(()=>document.querySelector("#world").__p34.out);
      row[bank?"shore":"profile"]=pair;mark(bank?"shore":"profile",{all:pair.replay.draw,frame:pair.diff.changed,water:pair.texture.changed});
    }
  }
  await verifySave();check();
  row.triggered=await page.evaluate(()=>document.querySelector("#world").__p32(true));flush();
  assert(!other.some(x=>fs.existsSync(x)));
 });
}finally{
 if(fs.existsSync(lock)&&fs.readFileSync(lock,"utf8")===stamp)fs.renameSync(lock,join(work,"released.lock"));
}
