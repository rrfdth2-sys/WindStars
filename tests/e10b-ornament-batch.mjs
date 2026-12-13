import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync,writeFileSync,mkdirSync } from "node:fs";
import { join } from "node:path";
import { performance } from "node:perf_hooks";
import { withBrowser, manual, ready } from "./browser.mjs";
import { loadForge } from "../tools/forge-loader.mjs";
import { planApproved,fromStage } from "../tools/e10b-build.mjs";

const t0=performance.now();
const [spec,base,cache,out]=process.argv.slice(2);
assert(spec&&base&&cache&&out,"Spec, base fixture, staged CAS, fresh output folder");
mkdirSync(out,{recursive:true});
const requested=JSON.parse(readFileSync(spec)).rows;
assert(requested.length>=2&&requested.length<=16);
const held=[];
const sha=b=>createHash("sha256").update(b).digest("hex");
const api=await loadForge(), doc=JSON.parse(readFileSync(base,"utf8"));
doc.areas=doc.areas.slice(0,1);
const root=doc.areas[0];
const config=requested.filter((row)=>{
 try {
  const match=api.queryAssets({text:row.id,approvedOnly:true}).find(r=>r.id===row.id), r=match?.art;
  assert(r&&r.role==="floor-decor"&&r.colliders.length===0&&r.lod.mode==="cull"
    &&r.layers.includes("L-1")&&r.triangles<=600&&r.primitiveDraws===1&&r.source.license==="CC0-1.0",
    "not a declared CC0 low-risk ornament");
  for(const a of r.dependencies) {
    assert(/^[0-9a-f]{64}\.(gltf|png|jpg|bin)$/.test(a.path),"bad dependency name");
    const b=readFileSync(join(cache,"objects",a.path));
    assert.equal(b.length,a.bytes,"wrong dependency length");
    assert.equal(sha(b),a.path.split(".")[0],"wrong dependency digest");
  }
  return true;
 }catch(e){held.push({id:row.id,phase:"source",reason:String(e.message)});return false;}
});
assert(config.length>=2,"fewer than 2 eligible fixture items; structural assets are not accepted here");
root.objects=config.map((r,i)=>({id:"e10b-ornament-"+(i+1),title:r.title,model:r.id,at:[r.px,-6,r.z,"L-1"],
  scale:1,yaw:0,solid:false}));
const districts=api.assertReady(api.compile(doc)),plan=planApproved(districts);
assert.equal(plan.rows.length,config.length);
const reference=plan.rows.map(r=>{
 assert(r.colliders.length===0&&r.role==="floor-decor"&&r.lod.mode==="cull"
   &&r.triangles<=600&&r.primitiveDraws===1&&r.layers.join()==="L-1",r.id);
 const q=config.find(x=>x.id===r.id);
 return {id:r.id,title:q.title,purpose:q.purpose,modelSha256:r.model.path.split(".")[0],
  sourceSetSha256:r.source.sourceSetSha256,sourceArchiveSha256:r.source.archiveSha256,sourceLicense:r.source.license,
  sourceGeometry:r.normalizedGeometrySha256,dimensions:r.dimensions.size,triangles:r.triangles,
  lod:r.lod,closedBytes:r.dependencies.reduce((n,d)=>n+d.bytes,0)};
});
const repoTime=performance.now()-t0;
const fileMap=fromStage(plan,cache,join(out,"subset"));
assert.equal(Object.keys(fileMap).length,plan.objects.length);
const studio={}, runtime={}, net=[];
let startStudio,studioMs,startRuntime,runtimeMs;
await withBrowser(async page=>{
 startStudio=performance.now();
 await page.goto("/studio.html?v2=1");
 await page.waitForFunction(()=>document.body.dataset.ready==="1",null,{timeout:100000});
 for(const r of config){
  const then=performance.now();
  try {
   await page.locator("#mode-assets").click({timeout:15000});
   await page.getByLabel("素材搜索",{exact:true}).fill(r.title);
   await page.getByRole("button",{name:"加载核准三维",exact:true}).click({timeout:15000});
   await page.locator("#assetLibrary .e09-image canvas").waitFor({state:"visible",timeout:15000});
   await page.locator("#assetLibrary .e09-choose").click({timeout:15000});
   assert((await page.locator("#hint").textContent()).includes(r.id));
   studio[r.id]={loaded:true,seconds:+((performance.now()-then)/1000).toFixed(3)};
  }catch(e){held.push({id:r.id,phase:"studio",reason:String(e.message).slice(0,200)});}

 }
 studioMs=performance.now()-startStudio;
},{isMobile:false,hasTouch:false,viewport:{width:900,height:640}});
await withBrowser(async page=>{
 startRuntime=performance.now();
 await manual(page);
 const [d]=districts, start=d.start;
 await page.addInitScript(data=>sessionStorage.setItem("windstars.studio.trial.2",JSON.stringify(data)),{
    id:d.id,districts,start,hour:10.5,weather:0
 });
 page.on("request",r=>{const p=new URL(r.url()).pathname;if(p.startsWith("/e10b-assets/objects/"))net.push(p.split("/").at(-1));});
 await page.goto("/?studio=2");await ready(page);
 assert.deepEqual(net.sort(),plan.objects.map(r=>r.path).sort());
 const readyArt=await page.evaluate(()=>({stats:debug.e10b.stats()[0],memory:debug.e10b.memory()}));
 assert(readyArt.stats.fixed===0&&readyArt.stats.draws===config.length);
 for(const r of reference){
  const then=performance.now(),p=config.find(x=>x.id===r.id),[w,h,d]=r.dimensions;
  try {
  runtime[r.id]=await page.evaluate(async args=>{
    const { artwork }=await import("/tests/e10b-ornament-metrics.ts");
    const {phys,p,renderer,camera,scene,game}=debug, [x,y,z]=args.center;
    const group=scene.getObjectByName("approved-area/e10b-twilight-hall");
    game.warp(x,y,160,0);tick(performance.now()+125);
    const stand=phys.canStand(p.clone().set(x,y,z));
    const measured=artwork(group,camera,renderer,scene,args);
    const body=group.children.find(o=>o.name.includes(args.id+"/"));
    const origin=camera.position.clone();
    camera.position.set(x,y+args.lod+7,z);debug.e10b.update(p,camera);
    const farCulled=!body.visible;
    camera.position.copy(origin);debug.e10b.update(p,camera);
    return {...measured,stand,farCulled,nearRecovered:body.visible,
      noActiveLight:!group.children.some(o=>o.isLight)};
  },{id:r.id,center:[p.px,-6,p.z],height:h,width:w,depth:d,lod:r.lod.near});
  const view=runtime[r.id];
  view.seconds=+((performance.now()-then)/1000).toFixed(3);
  console.log(r.id,"runtime sample",JSON.stringify(view));
  assert(view.opaque&&view.pigment&&view.stand&&view.draws===1&&view.triangles===r.triangles&&Math.abs(view.bottom+6)<.002,r.id);
  assert(view.dimensions.every((v,i)=>Math.abs(v-r.dimensions[i])<.002));
  assert(view.sides.every(a=>a.hits>=2&&a.valid)&&view.farCulled&&view.nearRecovered&&view.noActiveLight,r.id);
  }catch(e){delete runtime[r.id];held.push({id:r.id,phase:"runtime",reason:String(e.message).slice(0,200)});}
 }
 await page.evaluate(()=>{
  const {camera,renderer,scene,game}=debug;
  game.warp(184.0,-6,160.0,0);tick(performance.now()+120);
  camera.position.set(184,-4.1,158.3);
  camera.lookAt(184,-5.9,155.02);
  renderer.render(scene,camera);renderer.getContext().finish();
 });
 await page.screenshot({path:join(out,"small-props-one-live-scene.png"),timeout:90000});
 runtimeMs=performance.now()-startRuntime;
 writeFileSync(join(out,"batch-evidence.json"),JSON.stringify({
   schema:"windstars.e10b.low-risk-fixture-evidence.1",approval:false,
   templateHash:createHash("sha256").update(JSON.stringify(districts)).digest("hex"),oneStudioBoot:1,oneRuntimeBoot:1,
   stageSeconds:{compile:+(repoTime/1000).toFixed(3),studio:+(studioMs/1000).toFixed(3),runtime:+(runtimeMs/1000).toFixed(3),
     endToEnd:+((performance.now()-t0)/1000).toFixed(3)},
   closure:{objects:plan.objects.length,bytes:plan.releaseBytes,declared:plan.objects,unreferenced:plan.excludedApproved},
   actualTextures:readyArt.memory.gpuTextureObjects,held, requested:requested.length,checked:reference.map(r=>({...r,studio:studio[r.id],runtime:runtime[r.id],technicalPass:!!studio[r.id]&&!!runtime[r.id]}))
 },null,2)+"\n");
},{isMobile:false,hasTouch:false,viewport:{width:1100,height:650}});
console.log("PASS two controlled real browser boots, all metrics per asset; aesthetics/approval remain explicitly separate");
