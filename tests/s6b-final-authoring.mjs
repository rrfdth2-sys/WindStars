import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { withBrowser } from "./browser.mjs";
import { loadForge } from "../tools/forge-loader.mjs";
import { digest } from "../tools/forge.mjs";
const api=await loadForge();
const read=p=>JSON.parse(readFileSync(p,"utf8"));
const project=read(process.argv[2]);
const result=api.compiler(),first=api.assertReady(result(project)), next=api.assertReady(result(project));
assert.equal(first.at(-1),next.at(-1),"cache unaffected project");
assert.equal(digest(first),digest(api.assertReady(api.compiler()(project))),"fresh deterministic compile");
const area=project.areas.at(-1),parts=area.caveStudy.production;
const run=x=>api.assertReady(api.compiler()(x));
const transform=g=>{const target=structuredClone(project);g(target.areas.at(-1));return target;};
const compiledParts=parts.map(a=>run({schema:2,world:"windstars",prefabs:[],areas:[a]})[0]);
const d=first.at(-1), current=d.caveStudy, old=compiledParts.find(x=>x.caveStudy.beds.length).caveStudy;
const west=compiledParts.find(x=>x.caveStudy.westBands).caveStudy;
assert.equal(current.seed,old.seed);
assert.deepEqual(current.beds,old.beds);
assert.deepEqual(current.fittings,old.fittings);
assert.equal(current.westSeed,west.seed);
assert.deepEqual(current.west,west.west);
assert.deepEqual(current.westBands,west.westBands);
assert.deepEqual(current.westDress,west.westDress);
for(const child of compiledParts.filter(x=>x.caveStudy.regional))
 for(const cut of child.caveStudy.regional.cuts){
   const value=current.regional.cuts.find(c=>c.target===cut.target);
   assert.deepEqual(value,{...cut,seed:cut.seed??child.caveStudy.seed,localKeep:child.caveStudy.regional.keep});
 }
assert.equal(current.galleryFall,"cliff-seep-v1");
assert(!d.field.heights.some(v=>v!==null));
assert(!d.ways.length&&!d.structures.length);
const duplicate=transform(a=>a.caveStudy.production[1]=a.caveStudy.production[0]);
assert.throws(()=>run(duplicate),/重复子洞穴/);
const nested=transform(a=>a.caveStudy.production[1]=structuredClone(a));
assert.throws(()=>run(nested),/五个独立/);
const wet=transform(a=>a.caveStudy.production[1].caveStudy.regional.cuts[0].profile="erosion");
assert.throws(()=>run(wet),/水蚀只作用/);
const bad=transform(a=>a.caveStudy.production.find(x=>x.caveStudy.galleryFall).caveStudy.regional.cuts[0].profile="vault");
assert.throws(()=>run(bad),/瀑布只允许/);
const edit=transform(a=>a.caveStudy.production.find(x=>x.caveStudy.galleryFall).caveStudy.regional.cuts[0].relief=.44);
const after=api.assertReady(result(edit));
assert.deepEqual(after[0],first[0],"jade is not regenerated");
assert.notEqual(digest(after),digest(first),"local parameter changed data");
assert.deepEqual(after.at(-1).caveStudy.regional.cuts.filter(c=>c.target!=="river-balcony"),current.regional.cuts.filter(c=>c.target!=="river-balcony"));
assert.equal(digest(api.assertReady(result(project))),digest(first),"reverting local parameter restores exact data");
console.log("PASS five independent recipes, child seeds and reserves exact, wet ownership, no topology, incremental rerun/revert; ordinary Jade untouched",digest(first));
if(process.env.STUDIO==="1") await withBrowser(async(page,ctx)=>{
 const btn=id=>page.locator("#"+id);
 await page.goto("/studio.html?v2=1");
 await page.waitForFunction(()=>document.body.dataset.ready==="1");
 await btn("open-complete-underground").click();
 await btn("save").click();
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem("windstars.studio.project.2")));
 assert.deepEqual(saved,project);
 const opened=ctx.waitForEvent("page");
 await btn("test").click();
 const game=await opened;
 await game.waitForFunction(()=>document.body.dataset.ready==="1",null,{timeout:120000});
 const found=await game.evaluate(()=>({
  districts:JSON.parse(sessionStorage.getItem("windstars.studio.trial.2")).districts,
  hasWest:!!debug.scene.getObjectByName("network/west-study"),
  hasRock:!!debug.scene.getObjectByName("network/rock")?.userData.regionalShell,
  gallery:debug.cascades.gallery.enabled, name:debug.world.label(debug.p),layer:debug.world.layer(debug.p),
 }));
 assert.equal(digest(found.districts),digest(first));
 assert(found.hasWest&&found.hasRock&&found.gallery);
 assert.equal(found.layer,"L-1");
 assert.equal(found.name,"月脉矿道");
 console.log("PASS real Studio button opens the same CLI projection in an isolated game tab",digest(found.districts));
},{viewport:{width:1440,height:880},deviceScaleFactor:1,isMobile:false,hasTouch:false});
