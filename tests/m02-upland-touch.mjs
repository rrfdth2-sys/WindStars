// Extends the existing production mobile runner; no in-page overrides, pose
// injection or motion helpers. Real joystick and touch controls in both modes.
import assert from "node:assert/strict";
export async function exerciseBranch({state,waitState,walk,page,capture,by,log,hold,report,flush,route,earth,
  vWest,vEast,outboundRamp,west,east,dist,pos,candidateSlot,saveKey,fixture,boot,walkHistory,choice}){
 page.setDefaultTimeout(110000);
 const id=route.map.id,layer=route.map.runs[0].layer,mine=layer==="L-2";
 const first=await state();log("ordinary v2 old-world foot origin",first);
 assert(first.ground&&first.collider&&!first.board&&first.active==="");
 assert(dist(pos(first.p),pos(earth.dryGroundLinks[0].endXYZ))<.20);
 assert(first.sceneOwners.length===4&&first.sceneOwners.every(([,,v,selected])=>v===0&&selected===0));
 const survey=JSON.parse(await page.locator("#world").getAttribute("data-m02-branches"));
 log("per-branch field contact and pre-existing collider signatures",survey);
 assert(survey[id].layer===layer&&survey[id].oldCollidersUnchanged>100&&survey[id].newFloorAndSupportBodies===10);
 const out=(a,i)=>[...outboundRamp(a),...earth.dryGroundLinks[i].walk.map(pos).reverse(),pos(earth.dryGroundLinks[i].endXYZ)];
 const path=async goals=>{for(const g of goals)await walk(g,.31,100000);};
 const enter=async s=>{
   await walk(pos(s.platform.center),.32,100000);
   const near=await waitState(q=>q.board&&q.active,35000,"reachable on matched physical platform");
   assert(near.station===s.id&&near.ground&&near.collider);
   log("approach "+s.title,near);
   await by("board").tap();
   const seat=await waitState(q=>q.phase==="ride"&&q.active===near.active,55000,"deferred boarding");
   assert(!seat.collider);
   return near.active;
 };
 const leave=async s=>{
  await by("exit").tap();
  const foot=await waitState(q=>q.phase==="walk"&&q.collider&&q.ground,55000,"land on "+s.title);
  assert(dist(pos(foot.p),pos(s.platform.center))<.13);
  log("walkable exit "+s.title,foot);
  return foot;
 };
 await path(out(west,0).reverse().slice(1));
 const owner=await enter(vWest),others=rows=>rows.filter(r=>r[0]!==owner);
 const idle=others(first.sceneOwners);assert.equal(idle.length,3);
 const samples=[[],[]];
 const drive=async(s,d)=>{
  const a=samples[d],dir=d?-1:1;
  assert((await by("auto").textContent()).includes(s.title));
  await by("auto").tap();
  const moving=await waitState(q=>dir*q.v>.3&&q.target===s.id,75000,"automatic movement towards "+s.title,a);
  log("active selected route to "+s.title,moving);
  if(!d){
    await page.locator("#map").tap();
    await page.locator("#chartIndex").tap();
    const scope=page.locator(mine?"#chartBase":"#chartAll");await scope.waitFor({state:"visible",timeout:55000});
    await scope.tap();
    await page.waitForFunction(selector=>document.querySelector(selector)?.getAttribute("aria-pressed")==="true",mine?"#chartBase":"#chartAll",{timeout:55000});
    const atlas=page.locator("canvas[data-m02-rail]");await atlas.waitFor({state:"visible",timeout:55000});
    const actual=await atlas.getAttribute("data-m02-rail");
    const owners=JSON.parse(await atlas.getAttribute("data-m02-selected-atlases"));
    log("world chart selected by current service and layer",{actual,owners,layer});
    await capture(choice+"-atlas");
    assert.deepEqual(owners,[owner]);
    const counts=actual.split("/").map(Number);
    assert.equal(counts[0],mine?2:7);assert.equal(counts[2],mine?1:3);
    assert.equal(counts[1],mine?1:14);
    const paused=await state();await hold(320);assert.equal((await state()).s,paused.s);
    await page.locator("#close").tap();
  }else await capture(choice+"-return");
  const stop=await waitState(q=>(q.v===0&&q.station===s.id)||q.blocker,460000,"physical arrival "+s.title,a);
  log("final at "+s.title,stop);
  assert(!stop.blocker&&Math.abs(stop.s-s.sM)<=.04&&stop.queries>moving.queries);
  assert(stop.actualFixedMotion[0]>0&&stop.actualFixedMotion[1]<=.052);
  for(const q of a){
    assert(!q.blocker&&q.active===owner&&q.phase==="ride"&&q.v>=-1.251);
    assert.deepEqual(others(q.sceneOwners),idle);
  }
 };
 await drive(vEast,0);
 await capture(choice+"-berth");
 await leave(vEast);
 await path(out(east,1));
 const far=await state();assert(!far.board&&far.ground&&far.collider);
 log("far old walking point",far);await capture(choice+"-landing");
 await path(out(east,1).reverse().slice(1));
 assert.equal(await enter(vEast),owner);
 await drive(vWest,1);
 const home=await leave(vWest);
 const saved=await page.evaluate(({candidateSlot,saveKey})=>({
   official:localStorage.getItem(saveKey),first:sessionStorage.getItem(saveKey),
   originalThrough:sessionStorage.getItem("windstars.m02-through."+saveKey),
   originalJade:sessionStorage.getItem("windstars.m02-jade."+saveKey),
   own:JSON.parse(sessionStorage.getItem(candidateSlot)),hook:typeof window.debug,
 }),{candidateSlot,saveKey});
 for(const [k,value] of [["official","unmodified"],["first","frozen-preview"],["originalThrough","prior-through"],["originalJade","prior-jade"]])
  assert.equal(saved[k],JSON.stringify({...fixture,visits:["windstars.test."+value]}));
 assert.equal(saved.hook,"undefined");
 log("kept native v2 identity",saved.own.position);
 assert.equal(saved.own.position.layer,layer);
 assert.equal(saved.own.position.region,route.construction.paths[0].anchorId);
 await boot();
 const after=await waitState(q=>q.phase==="walk"&&q.ground&&q.collider,60000,"native saved stop reload");
 const reloadErrorM=Math.hypot(...after.p.map((v,i)=>v-home.p[i]));
 log("reopened same v2 stop",{after,reloadErrorM});assert(reloadErrorM<.05);
 await path(out(west,0));
 const back=await state();assert(back.ground&&!back.board&&back.collider);
 log("walked back to first old entrance",back);
 assert.deepEqual(report.faults,[]);
 report.walkTouchSamples=walkHistory.length;report.forwardSamples=samples[0].length;report.reverseSamples=samples[1].length;
 report.saveIsolation="PASS dedicated Web session old v2 position survives reload, official and previous slots unchanged";
 report.result="PASS production Web branch touch out and back: "+id+"; no cross-branch operating grant";
 flush();
}
