import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {withBrowser} from "./browser.mjs";
import {loadForge} from "../tools/forge-loader.mjs";
import {digest} from "../tools/forge.mjs";
const file=process.argv[2];
const project=JSON.parse(readFileSync(file)),api=await loadForge(),expected=api.assertReady(api.compile(project));
const test=raw=>api.assertReady(api.compile(raw));
const invalid=(fn,message)=>{
  const fixture=structuredClone(project);
  fn(fixture.areas.at(-1).caveStudy.regional);
  assert.throws(()=>test(fixture),message);
};
invalid(d=>d.cuts[0].profile="alien",/轮廓/);
invalid(d=>d.cuts[0].box=[-239,-229,-140,-136],/越界/);
invalid(d=>d.cuts[0].target="jade-lift",/既有隧道/);
assert.equal(digest(api.assertReady(api.compiler()(project))),digest(expected));
await withBrowser(async(page,ctx)=>{
  await page.goto("/studio.html?v2=1");
  await page.waitForFunction(()=>document.body.dataset.ready==="1");
  const q=id=>page.locator("#"+id),click=id=>q(id).click();
  const id=project.areas.at(-1).id;
  await click(id==="underground-erosion-survey"?"open-water-erosion":id==="underground-karst-survey"?"open-natural-karst":"open-east-dry");
  const save=async()=>{
    await click("save");
    return page.evaluate(()=>JSON.parse(localStorage.getItem("windstars.studio.project.2")));
  };
  assert.deepEqual(await save(),project);
  await q("regional-relief-0").fill("0.54");
  await click("apply-regional");
  assert.equal((await save()).areas.at(-1).caveStudy.regional.cuts[0].relief,.54);
  await click("undo");
  assert.deepEqual(await save(),project);
  await click("redo");
  assert.equal((await save()).areas.at(-1).caveStudy.regional.cuts[0].relief,.54);
  await click("undo");
  const alt=project.areas.at(-1).start[3]==="L-2"?"L-1":"L-2";
  await q("layer").selectOption(alt);
  assert.equal(await q("layer").inputValue(),alt);
  await q("layer").selectOption(project.areas.at(-1).start[3]);
  const opened=ctx.waitForEvent("page");
  await click("test");
  const trial=await opened;
  await trial.waitForFunction(()=>document.body.dataset.ready==="1",null,{timeout:120000});
  const actual=await trial.evaluate(()=>({
    test:JSON.parse(sessionStorage.getItem("windstars.studio.trial.2")),
    mesh:debug.scene.getObjectByName("network/rock").userData.regionalShell,
    region:debug.world.identify(debug.p),layer:debug.world.layer(debug.p),
  }));
  assert.equal(digest(actual.test.districts),digest(expected));
  assert.equal(actual.region,"windstars.base.network."+(id==="underground-erosion-survey"?"drowned-river":id==="underground-karst-survey"?"river-balcony":"dry-descent"));
  assert.equal(actual.layer,project.areas.at(-1).start[3]);
  assert(actual.mesh.cells>=100);
  console.log("PASS current Studio uses shared builder in L-1 and L-2; undo, redo, invalid payloads and actual Rapier trial",digest(expected),JSON.stringify(actual.mesh));
},{viewport:{width:1440,height:880},deviceScaleFactor:1,isMobile:false,hasTouch:false});
