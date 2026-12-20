import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {withBrowser} from "./browser.mjs";
import {digest} from "../tools/forge.mjs";
import {loadForge} from "../tools/forge-loader.mjs";
const read=p=>JSON.parse(readFileSync(p,"utf8"));
const api=await loadForge(), scenes=await loadForge("/studio/forge/scenes.ts");
const all=read("studio/examples/g04-host-recipes.json");
const ancient=all.find(d=>d.template==="ancient_ruins"), forest=all.find(d=>d.template==="forest_trail");
const demo=read("studio/examples/jade-valley.json"), batch=scenes.applySceneBatch(demo,[forest,ancient]);
const make=api.compiler(), previous=make(batch.project);
const changed={...forest,seed:forest.seed+23};
const next=scenes.applySceneBatch(batch.project,changed,batch.ownership);
const final=make(next.project);
assert.deepEqual(final.rebuilt,["g04-forest"]);
for(const id of ["jade-valley","g04-ruins"]) {
 assert.equal(digest(final.districts.find(d=>d.id===id)),digest(previous.districts.find(d=>d.id===id)));
 assert.equal(digest(final.project.areas.find(d=>d.id===id)),digest(previous.project.areas.find(d=>d.id===id)));
}
const manual=structuredClone(batch.project);manual.areas[1].title="人工微调";
assert.throws(()=>scenes.applySceneBatch(manual,changed,batch.ownership),/保留人工设计/);
const unsafe={...forest,assetMix:{canopy:["invalid_model_123"]}};
assert.throws(()=>scenes.applySceneBatch(demo,unsafe),/未登记模型/);
const auto=structuredClone(forest);
delete auto.assetMix;
const autoBuilt=api.assertReady(make(scenes.applySceneBatch(demo,auto).project)).at(-1);
assert(autoBuilt.features.length>=10,"native registry auto-selection produced no content");
const natural=scenes.applySceneBatch(demo,all.find(x=>x.template==="natural_cave"));
assert(natural.held.some(x=>x.asset==="qtn:nature:Mushroom_Common"&&x.reason.includes("批准层不符")));
assert(natural.held.some(x=>x.asset==="qtn:nature:Pebble_Round_1"&&x.reason.includes("挂点")));
const legacy=scenes.applySceneBatch(demo,read("studio/examples/g03-original-batch.json"));
const legacyDoc=make(legacy.project);
assert(legacyDoc.ok && legacyDoc.districts[1].features.length>=15);
assert.deepEqual(scenes.applySceneBatch(legacy.project,read("studio/examples/g03-original-batch.json")).unchanged,["g03-meadow-rock"]);
const bad=read("studio/examples/g03-original-batch.json");bad.tasks[0].params.allowUnverifiedFlatPreview=true;
assert.throws(()=>scenes.applySceneBatch(demo,bad),/未知场景输入字段/);
console.log("PASS actual project metadata no-op, one-region rebuild, untouched-area hashes, manual-lock and G03 original-plan safety");
if(process.env.STUDIO!=="1") process.exit(0);
await withBrowser(async(page,ctx)=>{
 await page.goto("/studio.html?v2=1");
 await page.waitForFunction(()=>document.body.dataset.ready==="1",null,{timeout:120000});
 await page.locator("#mode-scatter").click();
 await page.locator("#compose-load").click();
 assert.equal(JSON.parse(await page.locator("#compose-recipe").inputValue()).template,"forest_trail");
 await page.locator("#compose-preview").click();
 await page.locator("#save").click();
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem("windstars.studio.project.2")));
 const typed=scenes.applySceneBatch(demo,forest).project;
 assert.equal(digest(saved),digest(typed));
 const predicted=api.assertReady(api.compiler()(typed));
 const created=ctx.waitForEvent("page");
 await page.locator("#test").click();
 const current=await created;
 await current.waitForFunction(()=>document.body.dataset.ready==="1",null,{timeout:120000});
 const observed=await current.evaluate(()=>({
   preview:JSON.parse(sessionStorage.getItem("windstars.studio.trial.2")),
   name:debug.world.label(debug.p),
   layer:debug.world.layer(debug.p),
   original:localStorage.getItem("windstars.save.2"),
 }));
 assert.equal(digest(observed.preview.districts),digest(predicted));
 assert.equal(observed.name,"森林小径");
 assert.equal(observed.layer,"L0");
 assert.equal(observed.original,null);
 console.log("PASS actual Studio button → real WebGL/Physics, exact same typed district as CLI",digest(predicted));
},{viewport:{width:1440,height:900},isMobile:false,hasTouch:false});
