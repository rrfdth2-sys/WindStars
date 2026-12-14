import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync,readFileSync,writeFileSync } from "node:fs";
import { join } from "node:path";
import { performance } from "node:perf_hooks";
import { withBrowser } from "./browser.mjs";
import { pilot } from "./network-controls.mjs";
import { loadForge } from "../tools/forge-loader.mjs";
import { planApproved,fromStage } from "../tools/e10b-build.mjs";

const [fixture,base,cache,out]=process.argv.slice(2),begin=performance.now();
const recipe=JSON.parse(readFileSync(fixture));
assert.equal(recipe.schema,"windstars.e10b.facade-fixture.1");
const api=await loadForge(),p=JSON.parse(readFileSync(base));
p.areas=[p.areas[1]];
const area=p.areas[0];area.objects=[];area.templates=[];
const house=recipe.house,houseId="facade-proof-existing-inn";
area.structures=[{id:houseId,title:"村屋饰件真实基底",kind:"inn",at:[house.x,house.y,house.z,"L0"],scale:1,yaw:0,color:0x256268}];
const cases=[],hold=[];
for(const q of recipe.rows)try{
 const art=api.queryAssets({text:q.id,approvedOnly:true}).find(r=>r.id===q.id)?.art;
 assert(art&&art.source.license==="CC0-1.0"&&art.layers.join()==="L0");
 assert(art.role==="mount-decor"&&art.anchor==="rear"&&!art.colliders.length&&art.lod.mode==="cull"&&art.placementScale.join()==="1,1");
 const id="facade-"+art.model.path.slice(0,12);
 area.objects.push({id,title:q.title,model:q.id,at:[q.x,q.y,q.z,"L0"],scale:1,yaw:q.yaw,solid:false});
 try{planApproved(api.assertReady(api.compile(p)));cases.push({q,art,id});}
 catch(e){area.objects.pop();throw e;}
}catch(e){hold.push({id:q.id,phase:"compile",reason:String(e.message).slice(0,220)});}
assert(cases.length);
const districts=api.assertReady(api.compile(p)),[district]=districts,pack=planApproved(districts);
assert.equal(pack.rows.length,cases.length);assert.equal(pack.areas[0].colliders,0);
for(const {q,id} of cases){
 const wrong=structuredClone(p);wrong.areas[0].objects=wrong.areas[0].objects.map(
  a=>a.id!==id?a:{...a,solid:true});
 assert.throws(()=>api.assertReady(api.compile(wrong)),q.id+" ought not register as a colliding role");
}
mkdirSync(out,{recursive:true});fromStage(pack,cache,join(out,"subset"));
const compileMs=performance.now()-begin;
const studio=new Map(),results=new Map(),requests=[];
let studioMs,runtimeMs;
await withBrowser(async(page)=>{
 const t=performance.now();
 await page.goto("/studio.html?v2=1");
 await page.waitForFunction(()=>document.body.dataset.ready==="1",null,{timeout:95000});
 for(const {q} of cases)try{
  await page.locator("#mode-assets").click();
  await page.getByLabel("素材搜索",{exact:true}).fill(q.title);
  await page.getByRole("button",{name:"加载核准三维",exact:true}).click({timeout:14000});
  await page.locator("#assetLibrary .e09-image canvas").waitFor({state:"visible",timeout:14000});
  await page.locator("#assetLibrary .e09-choose").click();
  assert((await page.locator("#hint").textContent()).includes(q.id));studio.set(q.id,{rendered:true});
 }catch(e){hold.push({id:q.id,phase:"studio",reason:String(e.message).slice(0,210)});}
 studioMs=performance.now()-t;
 await page.setViewportSize({width:920,height:560});
 const runtimeStart=performance.now();
 page.on("request",r=>{const x=new URL(r.url()).pathname;if(x.startsWith("/e10b-assets/objects/"))requests.push(x.split("/").at(-1));});
 await page.addInitScript(data=>sessionStorage.setItem("windstars.studio.trial.2",JSON.stringify(data)),{
   id:district.id,start:district.start,districts,hour:10.3,weather:0});
 await pilot(page,{url:"/?studio=2",start:[district.start[0],district.start[2]]});
 await page.waitForFunction(()=>debug.e10b.stats().some(s=>s.status==="active"&&s.fixed===0),null,{timeout:20000});
 for(const {q,art} of cases)try{
  const result=await page.evaluate(async({q,region,houseId,a})=>{
   const {facadeContact}=await import("/tests/e10b-facade-metrics.ts");
   const {surfaceAppearance}=await import("/tests/e10b-environment-metrics.ts");
   const {p,phys,game,scene,camera,renderer,world}=debug;
   const root=scene.getObjectByName("approved-area/"+region),house=scene.getObjectByName("windstars.base.network."+houseId);
   if(!root||!house)throw Error("existing timber inn or art was not loaded");
   game.warp(q.x+q.cameraOffset*2.2,8,q.z,0);tick(performance.now()+120);
   const rays=(origin,offsets)=>offsets.map(o=>facadeContact(scene,house,root,q.id,q.x,q.supportY,q.supportZ+origin+o,q.cameraOffset));
   const support=rays(0,[0,-.012,.012,-.06,.06,-.12,.12]),
     footprints=(q.mountSpans??[]).map(origin=>rays(origin,[0,-.012,.012]));
   const photos=surfaceAppearance(scene,camera,renderer,root,q.id,[q.x,q.y+a.min[1],q.z],[a.size[2],a.size[1],a.size[0]],true,q.cameraOffset);
   const mesh=root.children.find(o=>o.name.includes(q.id+"/"));
   const c=camera.position.clone();
   camera.position.set(q.x+q.cameraOffset*57,q.y,q.z);debug.e10b.update(p,camera);
   const far=!mesh.visible;
   camera.position.copy(c);debug.e10b.update(p,camera);
   const back=mesh.visible, centerY=q.y+(a.min[1]+a.max[1])/2;
   const ground=phys.canStand(p.clone().set(q.x+q.cameraOffset*2.2,phys.surface(q.x+q.cameraOffset*2.2,8,q.z),q.z));
   const place=world.layer(p),dry=!game.swim;
   game.warp(q.x+q.cameraOffset*5.6,8,q.z+3.4,0);tick(performance.now()+120);
   camera.position.set(q.x+q.cameraOffset*(q.kind==="brace"?2.9:2.7),centerY+.15,q.z+(q.kind==="base"?1.25:.85));
   camera.lookAt(q.x,centerY,q.z);renderer.render(scene,camera);renderer.getContext().finish();
   return {support,footprints,photos,far,back,layer:place,dry,ground,fixed:debug.e10b.stats().find(e=>e.id===region).fixed};
  },{q,region:district.id,houseId,a:art.dimensions});
  const seated=s=>s.opaqueSupport&&s.artistMesh>0&&typeof s.anchorGap==="number"&&typeof s.rearGap==="number"
   &&s.anchorGap>=q.gap[0]&&s.anchorGap<=q.gap[1]&&s.rearGap>=-.018&&s.rearGap<=.035;
  const valid=result.support.filter(seated);
  for(const foot of result.footprints)assert(foot.some(seated),"separated probe missed actual wood contact: "+JSON.stringify(foot));
  assert(valid.length,"not flush to opaque timber at its anchor: "+JSON.stringify(result.support));
  assert(valid.every(s=>s.anchorGap+.35>q.gap[1]),"stand-off beyond tolerance must be refused");
  const r=result.photos;
  const pbr=art.textures.some(t=>t.textureRole==="normal-linear");
  assert((pbr?r.pbrMaps:!r.pbrMaps)&&r.worldPigment&&r.simpleMaterial&&r.triangles===art.triangles);
  if(!pbr)assert(art.textures.length===1&&r.kind==="opaque","single-atlas wall dress must be opaque");
  assert(r.size.every((n,i)=>Math.abs(n-[art.dimensions.size[2],art.dimensions.size[1],art.dimensions.size[0]][i])<.003));
  assert(r.pixels.every(x=>x.graphicsOK&&x.live.changed>=8)&&result.far&&result.back,"real attached geometry and render culling required");
  assert(result.layer==="L0"&&result.dry&&result.ground&&result.fixed===0);
  const png=Buffer.from(r.actualSample.split(",").at(-1),"base64");delete r.actualSample;
  r.actualSampleSha256=createHash("sha256").update(png).digest("hex");
  writeFileSync(join(out,q.id.split(":").at(-1)+"-close.png"),png,{flag:"wx"});
  if(!recipe.compactEvidence)await page.screenshot({path:join(out,q.id.split(":").at(-1)+"-game.png"),timeout:90000});
  results.set(q.id,{...result,valid,standOffNegative:true,solidNegative:true,scope:"hand-placed outside the existing dry exterior at confirmed backing"});
  console.log("PASS",q.id,"back gaps",valid.map(s=>[s.anchorGap,s.rearGap]),"no new collider");
 }catch(e){console.log("Hold",q.id,e.message);hold.push({id:q.id,phase:"runtime",reason:String(e.message).slice(0,1800)});}
 assert.deepEqual(requests.sort(),pack.objects.map(o=>o.path).sort(),"only referenced exact media");
 runtimeMs=performance.now()-runtimeStart;
},{isMobile:false,hasTouch:false,viewport:{width:880,height:620}});
const result={schema:"windstars.e10b.facade-runtime.1",label:recipe.label,reviewOnly:true,oneStudioBoot:1,oneRuntimeBoot:1,oneBrowserBoot:1,
  support:"opaque outside of existing timber inn geometry; separate pass does not modify the surface or collider",
  seconds:{compile:+(compileMs/1000).toFixed(3),studio:+(studioMs/1000).toFixed(3),runtime:+(runtimeMs/1000).toFixed(3),total:+((performance.now()-begin)/1000).toFixed(3)},
  pack:{objects:pack.objects,areas:pack.areas,bytes:pack.releaseBytes},hold,
  checks:cases.map(({q,art,id})=>({id:q.id,fixtureId:id,source:art.source,artifact:art.model.path,
   studio:studio.get(q.id),attachment:results.get(q.id),technicalPass:studio.has(q.id)&&results.has(q.id)}))};
writeFileSync(join(out,"facade-proof.json"),JSON.stringify(result,null,2)+"\n");
writeFileSync(join(out,"facade-project.json"),JSON.stringify(p,null,2)+"\n");
console.log("RESULT",result.checks.filter(r=>r.technicalPass).length,"/",cases.length,result.seconds);
