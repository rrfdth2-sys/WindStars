import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { withBrowser } from "./browser.mjs";
import { digest } from "../tools/forge.mjs";
import {loadForge} from "../tools/forge-loader.mjs";
const project=JSON.parse(readFileSync(process.argv[2]));
const api=await loadForge(),expected=api.assertReady(api.compile(project));
await withBrowser(async(page,ctx)=>{
  await page.goto("/studio.html?v2=1");
  await page.waitForFunction(()=>document.body.dataset.ready==="1");
  const q=id=>page.locator("#"+id),click=id=>q(id).click();
  const rim=!!project.areas.at(-1).caveStudy.westRim;
  const long=!!project.areas.at(-1).caveStudy.westBands;
  await click(long?"open-west-continuation":rim?"open-west-rim":"open-west-dry");
  const save=async()=>{
    await click("save");
    return page.evaluate(()=>JSON.parse(localStorage.getItem("windstars.studio.project.2")));
  };
  assert.deepEqual(await save(),project);
  assert.equal(await q("layer").inputValue(),"L-1");
  if(long){
    await q("west-long-relief-0").fill("0.65");
    await click("apply-west-continuation");
    assert.equal((await save()).areas.at(-1).caveStudy.westBands[0].relief,.65);
    await click("undo");
    assert.deepEqual(await save(),project);
    await q("layer").selectOption("L-2");
    await q("layer").selectOption("L-1");
  }
  if(rim){
    await click("west-rim-style");
    assert.equal((await save()).areas.at(-1).caveStudy.westRim,undefined);
    await click("undo");
    assert.deepEqual(await save(),project);
  }
  await q("west-profile-0").selectOption("stope");
  await click("apply-west-dry");
  assert.equal((await save()).areas.at(-1).caveStudy.west[0].profile,"stope");
  await click("undo");
  assert.deepEqual(await save(),project);
  await click("redo");
  assert.equal((await save()).areas.at(-1).caveStudy.west[0].profile,"stope");
  await click("undo");
  await click("plan");
  await q("apply-west-dry").scrollIntoViewIfNeeded();
  await page.screenshot({path:long?"v03-shots/s6/west-long-studio.png":rim?"v03-shots/s6/rim-review/studio.png":"v03-shots/s6/west-v1/studio.png"});
  const born=ctx.waitForEvent("page");
  await click("test");
  const popup=await born;
  await popup.waitForFunction(()=>document.body.dataset.ready==="1",null,{timeout:120000});
  const live=await popup.evaluate(()=>({
    value:JSON.parse(sessionStorage.getItem("windstars.studio.trial.2")),
    mesh:!!debug.scene.getObjectByName("network/west-study"),
    long:debug.scene.children.some(g=>g.children.some(m=>m.userData.westSweep?.ranges.length===4)),
    roofClip:!!debug.scene.getObjectByName("s4/lake-and-river").material.userData.westRoofClip,
    region:debug.world.identify(debug.p),
    layer:debug.world.layer(debug.p),
  }));
  assert(live.mesh);
  assert.equal(live.long,long);
  assert.equal(live.roofClip,rim);
  assert.equal(live.region,"windstars.base.selenite");
  assert.equal(live.layer,"L-1");
  assert.equal(digest(live.value.districts),digest(expected));
  console.log("PASS same build data for actual Studio adjust/undo/redo and west game scene",digest(expected));
},{viewport:{width:1440,height:880},isMobile:false,hasTouch:false});
