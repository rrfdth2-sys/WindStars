import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {withBrowser} from "./browser.mjs";
import {loadForge} from "../tools/forge-loader.mjs";
const base="studio/examples/s6b-continuous-b16-project.json";
const read=p=>JSON.parse(readFileSync(p,"utf8"));
const {compiler,assertReady,parseProject}=await loadForge();
const {applyContinuous}=await loadForge("/studio/forge/continuous.ts");
const recipe=read("studio/examples/s6b-continuous-lookout.json");
const expected=applyContinuous(parseProject(read(base)),recipe).project;
const compiled=assertReady(compiler()(expected));
await withBrowser(async (page,ctx)=>{
 await page.goto("/studio.html?v2=1");
 await page.waitForFunction(()=>document.body.dataset.ready==="1",null,{timeout:120000});
 await page.locator("#file").setInputFiles(base);
 await page.locator("#mode-scatter").click();
 await page.locator("#compose-load-continuous").click();
 assert.deepEqual(JSON.parse(await page.locator("#compose-recipe").inputValue()),recipe);
 await page.locator("#compose-continuous").click();
 await page.locator("#save").click();
 const readLocal=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("windstars.studio.project.2")));
 assert.deepEqual(await readLocal(),expected);
 await page.locator("#mode-scatter").click();
 await page.locator("#compose-load-continuous").click();
 await page.locator("#compose-continuous").click();
 await page.locator("#save").click();
 assert.deepEqual(await readLocal(),expected);
 const tab=ctx.waitForEvent("page");
 await page.locator("#test").click();
 const play=await tab;
 await play.waitForFunction(()=>document.body.dataset.ready==="1",null,{timeout:120000});
 const loaded=await play.evaluate(()=>({
  picture:!debug.renderer.getContext().isContextLost(),
  preview:JSON.parse(sessionStorage.getItem("windstars.studio.trial.2")),
  normal:localStorage.getItem("windstars.save.2")
 }));
 assert.equal(loaded.preview.id,"windstars-underground-review");
 // Only the selected prototype is loaded from the exact common compiler.
 assert.deepEqual(loaded.preview.districts,compiled);
 assert.equal(loaded.normal,null);
 assert(loaded.picture);
 console.log("PASS real Studio import/buttons/no-op/isolated game use the same B16-derived project and JSON as CLI");
},{viewport:{width:1440,height:900},isMobile:false,hasTouch:false});
