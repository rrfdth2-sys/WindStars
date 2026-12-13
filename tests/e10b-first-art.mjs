import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { withBrowser, manual, ready } from "./browser.mjs";
import { loadForge } from "../tools/forge-loader.mjs";
import { planApproved } from "../tools/e10b-build.mjs";

const [file,out]=process.argv.slice(2), id="kaykit:dungeon:torch_mounted";
mkdirSync(out,{recursive:true});
const api=await loadForge(), row=api.queryAssets({text:"岩壁铁制灯托",approvedOnly:true})[0];
assert.equal(row.id,id);
assert.equal(row.art.anchor,"rear");
assert.equal(row.triangles,278);
assert.equal(row.materialCount,1);
assert.equal(row.art.colliders.length,0);
const doc=JSON.parse(readFileSync(file)), districtDocs=structuredClone(doc);
districtDocs.areas=districtDocs.areas.slice(0,1);
for(const a of districtDocs.areas)a.objects=[];
const core=api.assertReady(api.compile(districtDocs));
const base={id:core[0].id,districts:core,start:core[0].start,hour:10.5,weather:0};
const result={id,artSha256:row.art.model.path.split(".")[0],provenance:row.art.source.sourceSetSha256,
  faces:row.triangles,reviewScope:"fixed iron wall mount, nonblocking, no light or behaviour, dry L-1"};
let cleaned;
await withBrowser(async (page) => {
  await page.goto("/studio.html?v2=1");
  await page.waitForFunction(()=>document.body.dataset.ready==="1",null,{timeout:100000});
  await page.locator("#layer").selectOption("L-1");
  await page.locator("#mode-assets").click();
  await page.getByLabel("素材搜索",{exact:true}).fill("岩壁铁制灯托");
  await page.getByRole("button",{name:"加载核准三维",exact:true}).click();
  await page.locator("#assetLibrary .e09-image canvas").waitFor({state:"visible"});
  await page.locator("#assetLibrary .e09-choose").scrollIntoViewIfNeeded();
  await page.screenshot({path:join(out,"torch-studio.png")});
  await page.locator("#assetLibrary .e09-choose").click();
  assert((await page.locator("#hint").textContent()).includes(id));
  const view=await page.locator("#view").boundingBox();
  await page.mouse.click(view.x+view.width*.44,view.y+view.height*.49);
  await page.locator("#save").click();
  const placed=await page.evaluate(()=>JSON.parse(localStorage.getItem("windstars.studio.project.2")).areas[0].objects.at(-1));
  assert.equal(placed.model,id);
  assert.equal(placed.solid,false);
  assert.equal(placed.at[3],"L-1");
  result.gui=placed;
  console.log("PASS real Studio V2 selects exact verified bytes, renders and stores the non-solid stable ID");
},{isMobile:false,hasTouch:false,viewport:{width:1140,height:690}});
await withBrowser(async(page)=>{
  await manual(page);
  await page.addInitScript(data=>{
    if(!sessionStorage.getItem("e10b.restart"))
      sessionStorage.setItem("windstars.studio.trial.2",JSON.stringify(data));
  },base);
  await page.goto("/?studio=2");
  await ready(page);
  const raw=await page.evaluate(()=>{
    const {p,phys,game}=debug;
    game.warp(170,-6,156,0);
    const a=p.clone().set(170,-3.65,155), toward=p.clone().set(0,0,-1);
    const gap=phys.ray(a,toward,8);
    return {gap, z:a.z-gap, floor:phys.canStand(p.clone().set(170,-6,154))};
  });
  assert(raw.floor && raw.gap>=2 && raw.gap<6,JSON.stringify(raw));
  const model={id:"e10b-proof-wall-torch",title:"岩壁铁制灯托",at:[170,-3.65,raw.z+.012,"L-1"],
    scale:1,yaw:0,model:id,solid:false};
  districtDocs.areas[0].objects=[model];
  const compiled=api.assertReady(api.compile(districtDocs));
  const plan=planApproved(compiled);
  assert.equal(plan.rows.length,1); assert.equal(plan.releaseBytes,32791);
  const stage={...base,districts:compiled};
  writeFileSync(join(out,"torch.project.json"),JSON.stringify(districtDocs,null,2)+"\n");
  writeFileSync(join(out,"torch.districts.json"),JSON.stringify(compiled)+"\n");
  const requests=[],unexpected=[];
  page.on("request",r=>{const u=new URL(r.url());if(u.pathname.startsWith("/e10b-assets/objects/"))requests.push(u.pathname.split("/").at(-1));});
  await page.evaluate(data=>{
    sessionStorage.setItem("e10b.restart","1");
    sessionStorage.removeItem("windstars.save.2");
    sessionStorage.setItem("windstars.studio.trial.2",JSON.stringify(data));
  },stage);
  await page.reload();
  await ready(page);
  const scene=await page.evaluate(({id,x,y,z})=>{
    const {game,scene,p,phys,camera,renderer}=debug;
    game.warp(x+1.3,-6,z+3.1,0);
    tick(performance.now()+110);
    const group=scene.getObjectByName("approved-area/e10b-twilight-hall");
    const mesh=group.children.find(o=>o.name.includes(id));
    const v=p.clone().set(x,y+.13,z+2.7);
    const target=p.clone().set(x,y+.13,z-.45);
    const wall=phys.ray(v,p.clone().set(0,0,-1),8);
    camera.position.set(x+1.04,y+.21,z+2.3);
    camera.lookAt(target);
    renderer.render(scene,camera);
    renderer.getContext().finish();
    return {
      mountedMesh:!!mesh, triangles:mesh.geometry.index?.count/3 || mesh.geometry.attributes.position.count/3,
      stand:phys.canStand(p.clone().set(x,-6,z+1.7)),
      backdropDistance:wall, roomGap:Math.abs(wall-2.712),
      under:debug.e10b.stats(),memory:debug.e10b.memory(),
      context:!renderer.getContext().isContextLost(),pigment:mesh.material.customProgramCacheKey().includes("pigment"),
    };
  },{id,x:model.at[0],y:model.at[1],z:model.at[2]});
  assert(scene.roomGap<.05&&scene.mountedMesh&&scene.triangles===278&&scene.context&&scene.pigment&&scene.stand&&scene.under[0].fixed===0,JSON.stringify(scene));
  assert.deepEqual(requests.sort(),plan.objects.map(r=>r.path).sort());
  assert(scene.memory.gpuTextureObjects===1);
  await page.screenshot({path:join(out,"torch-game.png"),timeout:90000});
  result.scene=scene;result.objects=plan.objects;result.fitCentimetres=1.2;
  result.movementProbe="standing clearance with existing game capsule; no new Rapier collider";
  result.projectSha256=createHash("sha256").update(JSON.stringify(districtDocs)).digest("hex");
  cleaned=compiled;
  console.log("PASS exact one-object WebGL review, source paint and wall mounted, 0 colliders, 3 verified files");
},{isMobile:false,hasTouch:false,viewport:{width:1140,height:690}});
writeFileSync(join(out,"torch-proof.json"),JSON.stringify(result,null,2)+"\n");
console.log(JSON.stringify(result));
