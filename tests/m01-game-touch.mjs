import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { manual, ready, withBrowser } from "./browser.mjs";

const entry="/?lab=m01-transit-v1", out=process.env.M01_GAME_RESULTS;
const legacy='{"open":[0,2,4],"found":[0,3,10]}';
const save='{"worldId":"windstars","saveSchemaVersion":2,"unlocked":[],"stars":[],"quests":[],"visits":[],"items":[],"enabled":[],"position":null,"clock":{"hour":9.1,"elapsed":0,"seed":73491,"mode":0,"wet":0,"snow":0,"flow":true},"prefs":{"quality":0,"adaptive":false,"volume":0,"fps":0,"shake":false,"blur":false,"flash":false}}';
const hash=bytes=>createHash("sha256").update(bytes).digest("hex");
await withBrowser(async(page,ctx,baseURL,browser)=>{
  await page.addInitScript(({legacy,save})=>{
    localStorage.setItem("wind-stars-v1",legacy);
    localStorage.setItem("windstars.save.2",save);
    localStorage.setItem("windstars.backup.pre2","sentinel-pre2");
    sessionStorage.setItem("windstars.rollback","sentinel-rollback");
  },{legacy,save});
  await manual(page);
  await page.goto(entry,{waitUntil:"domcontentloaded"});await ready(page);
  const storage=()=>page.evaluate(()=>({
    local:Object.fromEntries(Object.entries(localStorage).sort()),
    rollback:sessionStorage.getItem("windstars.rollback"),
  }));
  const before=await storage();
  const inspect=()=>page.evaluate(()=>debug.riderLab.inspect());
  const draw=async(name)=>{
    // A large fixed-step batch intentionally skips intermediate frames. Give
    // the production camera real frames to settle before evidence screenshots.
    const n=name?7:1;
    for(let i=0;i<n;i++){if(name)await page.waitForTimeout(66);await page.evaluate(()=>tick(performance.now()));}
    if(out&&name)await page.screenshot({path:join(out,name+".png")});
  };
  const click=(action)=>page.locator('button[data-rail="'+action+'"]');
  const tap=async action=>{await click(action).tap();return inspect();};
  const timed=async(mode, budget, samples=true)=>page.evaluate(([mode,budget,samples])=>{
    const l=debug.riderLab;
    let last=l.inspect(),r=last;
    const edges=[r.edge],max={jumpM:0,y:r.position[1],speed:0},old=r.tick;
    for(let i=0;i<budget;i++){
      debug.simulate(1/60);r=l.inspect();
      if(samples){max.jumpM=Math.max(max.jumpM,Math.hypot(...r.position.map((x,j)=>x-last.position[j])));
        max.y=Math.max(max.y,r.position[1]);max.speed=Math.max(max.speed,Math.abs(r.v));
        if(edges.at(-1)!==r.edge)edges.push(r.edge);}
      last=r;
      if(mode==="switch"&&r.occupied||mode==="moving"&&r.v>1.25||
         mode==="far"&&r.station==="main"&&r.v===0||mode==="home"&&r.station==="home"&&r.v===0||
         mode==="obstacle"&&r.reason==="OBSTACLE"&&r.v===0||
         mode==="siding"&&r.station==="siding"&&r.v===0||mode==="rest"&&r.v===0)break;
    }
    return {r,edges,max,ticks:r.tick-old};
  },[mode,budget,samples]);
  assert.equal((await inspect()).mounted,false);
  await tap("board");assert.equal((await inspect()).mounted,false);
  const cdp=await ctx.newCDPSession(page), go=await click("right").boundingBox();
  await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:go.x+go.width/2,y:go.y+go.height/2}]});
  const walk=await timed("",37,false);
  await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
  assert(Math.abs(walk.r.offset)<.38,JSON.stringify(walk.r));
  await draw();
  assert((await tap("board")).mounted);
  await draw("01-seated");
  assert((await inspect()).draw.seatError<.0001);
  await tap("power");
  assert((await timed("moving",200)).r.v>1.25);
  const inf=await tap("reverse");assert.equal(inf.why,"BRAKE_BEFORE_REVERSE");
  assert.equal((await tap("exit")).mounted,true);
  await tap("brake");
  const stop=await timed("rest",280);
  assert.equal(stop.r.v,0);assert.equal(stop.r.arm,"brake");
  await tap("power");
  const approach=await timed("switch",900);
  assert(approach.r.occupied,JSON.stringify(approach));
  assert(approach.edges.includes("copper.turn")&&approach.edges.includes("copper.junction"));
  const locked=await tap("switch");assert.equal(locked.why,"SWITCH_OCCUPIED");assert.equal(locked.branch,"main");
  await draw("02-turnout-lock");
  assert.equal((await inspect()).draw.signal,0xf7bd55);
  const far=await timed("far",1600);
  assert.equal(far.r.station,"main",JSON.stringify(far));
  assert.equal(far.r.v,0);
  assert.deepEqual(far.edges,["copper.junction","copper.uphill","copper.downhill","copper.lower-stop"]);
  assert(far.max.y>143.29);
  await tap("brake");await draw("03-main-stop");
  assert.equal((await tap("exit")).mounted,false);
  await draw();
  assert((await tap("board")).mounted);
  await draw();
  assert.equal((await tap("reverse")).direction,-1);
  await tap("power");
  const home=await timed("home",2100);
  assert.equal(home.r.station,"home",JSON.stringify(home));
  assert.equal(home.r.v,0);
  assert.deepEqual(home.edges,[...far.edges].reverse().concat("copper.turn","copper.entry"));
  assert(Math.max(approach.max.jumpM,far.max.jumpM,home.max.jumpM)<.055);

  await tap("brake");await tap("reverse");
  assert.equal((await tap("switch")).branch,"siding");
  await page.evaluate(()=>debug.riderLab.testBlocker("siding"));
  await tap("power");
  const block=await timed("obstacle",1900);
  assert.equal(block.r.reason,"OBSTACLE",JSON.stringify(block));assert.equal(block.r.v,0);
  assert.equal(block.r.blockedBy,"trial.rail.fallen-timber");assert(block.r.hits>0&&block.r.casts>0);
  assert.equal(block.r.safetyInterventions,0,"the candidate supposed to brake early, not wait for hard sweep");
  await draw("04-obstacle");
  await page.evaluate(()=>debug.riderLab.testBlocker(null));
  const still=await timed("",28);
  assert.equal(still.r.s,block.r.s,"removing hazard must not auto-resume");
  await tap("power");
  let lastFrame = null, maxCameraJump=0, maxSeatError=0;
  for(let i=0;i<12;i++){
    await timed("",2,false);await draw();
    const f=(await inspect()).draw;
    if(lastFrame)maxCameraJump=Math.max(maxCameraJump,Math.hypot(...f.camera.map((x,j)=>x-lastFrame.camera[j])));
    maxSeatError=Math.max(maxSeatError,f.seatError);lastFrame=f;
  }
  assert(maxCameraJump<.5&&maxSeatError<.0001,{maxCameraJump,maxSeatError});
  const side=await timed("siding",1200);
  assert.equal(side.r.station,"siding",JSON.stringify(side));assert.equal(side.r.v,0);
  assert(side.edges.includes("copper.siding-stop"));
  await tap("brake");await draw("05-siding-stop");await tap("exit");await draw();
  assert.equal((await inspect()).mounted,false);
  assert.deepEqual(await storage(),before);
  const final=await inspect();
  const report={
    schema:"windstars.rail.touch-candidate.v1", entry, browser:browser.version(), node:process.version,
    mode:"mobile Chromium pointer/touch, actual WindStars Character, Vite DEV, software WebGL, Rapier cast/overlap only",
    rapier:JSON.parse(readFileSync("node_modules/@dimforge/rapier3d-compat/package.json")).version,
    renderChecks:{maxCameraJumpM:maxCameraJump,maxSeatErrorM:maxSeatError,last:final.draw},
    route:final.meta, boardings:final.boardCount,dismounts:final.exitCount,stepSeconds:final.stepDt,
    stopsM:{service:stop.r.s,main:far.r.s,home:home.r.s,siding:side.r.s},
    maxPerTickPositionDeltaM:Math.max(approach.max.jumpM,far.max.jumpM,home.max.jumpM,side.max.jumpM),
    traversed:{forward:[...new Set([...approach.edges,...far.edges])],reverse:home.edges,siding:[...new Set([...block.edges,...side.edges])]},
    switch:{wrongDirection:inf.why,occupiedReject:locked.why,change:"main -> siding before split"},
    obstacle:{id:block.r.blockedBy,s:block.r.s,hits:block.r.hits,casts:block.r.casts,noAutoResume:still.r.s===block.r.s},
    noSaveMutation:{unchanged:true,syntheticThisRun:true,beforeSHA256:hash(JSON.stringify(before))},
    checks:"PASS: geometry, touch boarding/driving, stop/reverse, occupancy and camera. Android and release not run.",
    inputs:Object.fromEntries(["src/cartography/rail-line.ts","src/cartography/rail-cart.ts","src/main.ts","tests/m01-game-host.ts","studio/examples/m01-gameplay-line.json","package-lock.json"].map(p=>[p,hash(readFileSync(p))])),
  };
  if(out)writeFileSync(join(out,"receipt.json"),JSON.stringify(report,null,2)+"\n",{flag:"wx"});
  console.log(JSON.stringify(report));
});
