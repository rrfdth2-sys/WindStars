import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync,writeFileSync,mkdirSync } from "node:fs";
import { join } from "node:path";
import { withBrowser, manual, ready } from "./browser.mjs";
import { loadForge } from "../tools/forge-loader.mjs";
import { planApproved,fromStage } from "../tools/e10b-build.mjs";

const [file, cache, out]=process.argv.slice(2);
assert(file&&cache&&out);
const names=[
 ["kaykit:dungeon:wall_scaffold","矿道木撑衬墙","scaffold",.90],
 ["kaykit:dungeon:pillar","遗迹浅槽石柱","pillar",1.15],
];
mkdirSync(out,{recursive:true});
const api=await loadForge(), doc=JSON.parse(readFileSync(file,"utf8"));
doc.areas=doc.areas.slice(0,1);
doc.areas[0].objects=doc.areas[0].objects.filter(o=>names.some(([id])=>id===o.model));
assert.equal(doc.areas[0].objects.length,2);
// Keep both probe origins inside the cavern. A rock-backed installation
// otherwise returns the existing bedrock hit before the back of the prefab.
doc.areas[0].objects.find(o=>o.model==="kaykit:dungeon:wall_scaffold").at=[170,-6,154,"L-1"];
const districts=api.assertReady(api.compile(doc)),[district]=districts, pack=planApproved(districts);
assert.equal(pack.rows.length,2);
assert.equal(pack.objects.length,5,"same CC0 atlas should only appear once");
const refs=fromStage(pack,cache,join(out,"subset"));
assert.equal(Object.keys(refs).length,5);
for(const [id] of names){
 const changed=structuredClone(doc);
 const o=changed.areas[0].objects.find(o=>o.model===id);
 o.at=[185,-6,160,"L-1"];
 assert(api.compile(changed).findings.some(q=>q.item===o.id&&q.code==="CLEARANCE"&&q.level==="error"),id);
}
const results=[];
await withBrowser(async page=>{
 await page.goto("/studio.html?v2=1");
 await page.waitForFunction(()=>document.body.dataset.ready==="1",null,{timeout:100000});
 for(const [id,title,key] of names){
  await page.locator("#mode-assets").click();
  await page.getByLabel("素材搜索",{exact:true}).fill(title);
  await page.getByRole("button",{name:"加载核准三维",exact:true}).click();
  await page.locator("#assetLibrary .e09-image canvas").waitFor({state:"visible"});
  await page.locator("#assetLibrary .e09-choose").scrollIntoViewIfNeeded();
  await page.screenshot({path:join(out,key+"-studio.png")});
  await page.locator("#assetLibrary .e09-choose").click();
  assert((await page.locator("#hint").textContent()).includes(id));
 }
},{isMobile:false,hasTouch:false,viewport:{width:920,height:660}});
await withBrowser(async page=>{
 await manual(page);
 await page.addInitScript(data=>sessionStorage.setItem("windstars.studio.trial.2",JSON.stringify(data)),{
   id:district.id,districts,start:district.start,hour:10.5,weather:0});
 const requests=[];
 page.on("request",r=>{const p=new URL(r.url()).pathname;if(p.startsWith("/e10b-assets/objects/"))requests.push(p.split("/").at(-1));});
 await page.goto("/?studio=2");
 await ready(page);
 for(const [id,title,key,lift] of names){
  const f=district.features.find(x=>x.model===id), art=pack.rows.find(x=>x.id===id);
  const result=await page.evaluate(async({id,position,yaw,lift,key})=>{
    const {probe}=await import("/tests/e10b-art-geometry.ts");
    const {phys,game,p,renderer,camera,scene}=debug;
    const [x,y,z]=position;
    const group=scene.getObjectByName("approved-area/e10b-twilight-hall");
    const front=probe(group,phys,id,position,yaw,{lift,side:1});
    const back=probe(group,phys,id,position,yaw,{lift,side:-1});
    const p2=p.clone().set(x,y,z);
    const blocked=!phys.canStand(p2);
    // Sample a passable shoulder on the actual undisturbed utility corridor.
    const clear=phys.canStand(p2.set(x,y,160));
    const visible=group.children.find(o=>o.name.includes(id+"/"));
    game.warp(x,y,160,0);tick(performance.now()+150);
    camera.position.set(x+(key==="scaffold"?3.15:-3.0),y+2.01,z+(key==="scaffold"?3.65:2.75));
    camera.lookAt(x,y+1.40,z);
    renderer.render(scene,camera);renderer.getContext().finish();
    return {front,back,blocked,clear,context:!renderer.getContext().isContextLost(),
      shader:visible.material.customProgramCacheKey().includes("pigment"),
      loaded:debug.e10b.stats()[0],memory:debug.e10b.memory()};
  },{id,position:f.points[0].slice(0,3),yaw:f.yaw,lift,key});
  assert(result.blocked&&result.clear&&result.context&&result.shader);
  for(const side of ["front","back"]){
   const p=result[side];
   assert(p.meshes>0&&p.physics<3.68&&p.visual<3.68&&p.error>=-.055&&p.error<=.215,
     "Proxy is not visibly snug: "+id+" "+side+" "+JSON.stringify(p));
  }
  await page.screenshot({path:join(out,key+"-game.png"),timeout:90000});
  results.push({id,title,modelSha256:art.model.path.split(".")[0],sourceSetSha256:art.source.sourceSetSha256,
    dimensions:art.dimensions.size,triangles:art.triangles,decision:"solid static trim outside existing travel, not a passage",
    generatedId:f.id,result});
 }
 assert.deepEqual(requests.sort(),pack.objects.map(o=>o.path).sort());
 assert.equal(await page.evaluate(()=>debug.e10b.memory().gpuTextureObjects),1);
},{isMobile:false,hasTouch:false,viewport:{width:980,height:650}});
writeFileSync(join(out,"architecture-receipt.json"),JSON.stringify({
  owner:"independent dry L-1 asset fixture; no real-world map mutation",
  projectSha256:createHash("sha256").update(JSON.stringify(doc)).digest("hex"),
  checked:results,closure:{bytes:pack.releaseBytes,paths:pack.objects}, negativeTransportClearance:2,
},null,2)+"\n");
writeFileSync(join(out,"architecture-project.json"),JSON.stringify(doc,null,2)+"\n");
console.log("PASS two independent dry solid pieces, through-ray aligned within envelope, no route block, one shared atlas");
