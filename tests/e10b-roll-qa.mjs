import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { withBrowser, manual, ready } from "./browser.mjs";
import { loadForge } from "../tools/forge-loader.mjs";
import { fromStage, planApproved } from "../tools/e10b-build.mjs";

const [file,cache,out]=process.argv.slice(2);
assert(file&&cache&&out);
mkdirSync(out,{recursive:true});
const names=[
 ["qtn:nature:Pebble_Round_1","洞底圆砾","pebble"],
 ["kaykit:resource-bits:Stone_Chunks_Small","矿床碎石团","fragments"],
];
const sha=v=>createHash("sha256").update(v).digest("hex");
const api=await loadForge(), input=JSON.parse(readFileSync(file));
input.areas=input.areas.slice(0,1);
const a=input.areas[0];
a.objects=a.objects.filter(o=>names.find(([id])=>id===o.model));
assert.equal(a.objects.length,2);
const districts=api.assertReady(api.compile(input)), [one]=districts,
 plan=planApproved(districts);
const payload=fromStage(plan,cache,join(out,"subset"));
assert.deepEqual(Object.keys(payload).length,6);
assert.equal(plan.rows.length,2);
assert.equal(plan.releaseBytes,351265);
assert(plan.excludedApproved.includes("kaykit:dungeon:torch_mounted"));
const checked=[];
await withBrowser(async (page)=>{
 await page.goto("/studio.html?v2=1");
 await page.waitForFunction(()=>document.body.dataset.ready==="1",null,{timeout:100000});
 for(const [id,title,label] of names) {
  await page.locator("#mode-assets").click();
  await page.getByLabel("素材搜索",{exact:true}).fill(title);
  await page.getByRole("button",{name:"加载核准三维",exact:true}).click();
  await page.locator("#assetLibrary .e09-image canvas").waitFor({state:"visible"});
  await page.locator("#assetLibrary .e09-choose").scrollIntoViewIfNeeded();
  await page.screenshot({path:join(out,label+"-studio.png")});
  await page.locator("#assetLibrary .e09-choose").click();
  assert((await page.locator("#hint").textContent()).includes(id));
 }
},{isMobile:false,hasTouch:false,viewport:{width:840,height:620}});
await withBrowser(async(page)=>{
 await manual(page);
 const requested=[];
 await page.addInitScript(data=>sessionStorage.setItem("windstars.studio.trial.2",JSON.stringify(data)),{
   id:one.id,start:one.start,districts,hour:10.5,weather:0});
 page.on("request",r=>{const p=new URL(r.url()).pathname;if(p.startsWith("/e10b-assets/objects/"))requested.push(p.split("/").at(-1));});
 await page.goto("/?studio=2");await ready(page);
 for(const [id,title,label] of names) {
  const author=plan.rows.find(o=>o.id===id), f=one.features.find(o=>o.model===id);
  const result=await page.evaluate(({id,at,size})=>{
   const {game,p,phys,renderer,camera,scene}=debug,[x,y,z]=at;
   game.warp(x+1.6,y,z+1.9,0);
   tick(performance.now()+100);
   const g=scene.getObjectByName("approved-area/e10b-twilight-hall");
   const m=g.children.find(o=>o.name.includes(id));
   camera.position.set(x+.68,y+.7,z+.76);
   camera.lookAt(x,y+size[1]*.43,z);
   renderer.render(scene,camera);
   renderer.getContext().finish();
   return {triangles:m.geometry.index?.count/3 || m.geometry.attributes.position.count/3,
     solid:!phys.canStand(p.clone().set(x,y,z)),contactHeight:phys.surface(x,y,z)-y,
     terrainShader:m.material.customProgramCacheKey().includes("pigment"),
     context:!renderer.getContext().isContextLost(),clip:m.visible,draws:debug.e10b.stats()[0].draws,
     memory:debug.e10b.memory()};
  },{id,at:f.points[0],size:author.dimensions.size});
  assert.equal(result.triangles,author.triangles);
  assert(result.clip&&result.context&&result.terrainShader&&!result.solid&&Math.abs(result.contactHeight)<.05,JSON.stringify(result));
  await page.screenshot({path:join(out,label+"-game.png")});
  checked.push({id,title,nominalSize:author.dimensions.size,closureBytes:author.dependencies.reduce((a,b)=>a+b.bytes,0),
    modelSha256:author.model.path.split(".")[0],sourceSetSha256:author.source.sourceSetSha256,
    reviewScope:"dry L-1, side ornament only, no collision, no harvesting or gameplay",result});
 }
 assert.deepEqual(requested.sort(),plan.objects.map(o=>o.path).sort());
 assert.equal(await page.evaluate(()=>debug.e10b.stats()[0].fixed),0);
},{isMobile:false,hasTouch:false,viewport:{width:920,height:630}});
writeFileSync(join(out,"rolling-proof.json"),JSON.stringify({checked, compiledSha256:sha(JSON.stringify(districts)),stage:"isolated authored test only",bytes:plan.releaseBytes,exactObjects:Object.keys(payload).sort(),unreferencedExcluded:plan.excludedApproved},null,2)+"\n");
writeFileSync(join(out,"rolling-project.json"),JSON.stringify(input,null,2)+"\n");
console.log("PASS each candidate by exact SHA in real Studio, world shader and contact probes; unreferenced torch absent from 6-object subset");
