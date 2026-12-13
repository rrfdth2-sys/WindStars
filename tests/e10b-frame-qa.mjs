import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync,readFileSync,writeFileSync } from "node:fs";
import { join } from "node:path";
import { performance } from "node:perf_hooks";
import { withBrowser } from "./browser.mjs";
import { pilot } from "./network-controls.mjs";
import { loadForge } from "../tools/forge-loader.mjs";
import { planApproved,fromStage } from "../tools/e10b-build.mjs";

// Real off-path frame proof via the existing approved asset loader and real
// keyboard/capsule gameplay. This test never adds replacement physics.
const [fixture,base,cache,out]=process.argv.slice(2);
const begin=performance.now(),recipe=JSON.parse(readFileSync(fixture));
assert.equal(recipe.schema,"windstars.e10b.frame-fixture.1");
const api=await loadForge(),project=JSON.parse(readFileSync(base));
project.areas=[project.areas[1]];
const area=project.areas[0];area.objects=[];area.templates=[];
const hold=[],cases=[];
for(const q of recipe.rows){
 try{
  const art=api.queryAssets({text:q.id,approvedOnly:true}).find(r=>r.id===q.id)?.art;
  assert(art&&art.source.license==="CC0-1.0"&&art.anchor==="ground"&&art.layers.join()==="L0");
  assert(art.role==="solid-offpath"&&art.colliders.length===4&&art.colliders.every(z=>z.shape==="box")
    &&art.lod.mode==="full-mesh"&&art.placementScale.join()==="1,1");
  const id="frame-"+art.model.path.slice(0,12);
  area.objects.push({id,title:q.title,model:q.id,at:[q.x,8,q.z,q.layer],scale:1,yaw:q.yaw,solid:true});
  try{
   planApproved(api.assertReady(api.compile(project)));cases.push({q,art,id});
  }catch(e){area.objects.pop();throw e;}
 }catch(e){hold.push({id:q.id,phase:"compile",reason:String(e.message).slice(0,220)});}
}
assert(cases.length>=1,"no valid candidate");
const districts=api.assertReady(api.compile(project)),[district]=districts,pack=planApproved(districts);
assert.equal(pack.rows.length,cases.length);assert.equal(pack.areas[0].colliders,cases.length*4);
// The approved asset is for a separate doorway, never an automatic insertion
// over a path/portal/station. The existing Forge clearance validator stays in charge.
for(const {q,id} of cases){
 const invalid=structuredClone(project);
 invalid.areas[0].ways.push({id:"frame-obstructs-protected-road",title:"原路保护负测",kind:"stone",
    width:3,nodes:[[q.x,8,q.z-3.3,"L0"],[q.x,8,q.z+3.3,"L0"]]});
 assert(api.compile(invalid).findings.some(f=>f.item===id&&f.code==="CLEARANCE"&&f.level==="error"),q.id);
}
mkdirSync(out,{recursive:true});fromStage(pack,cache,join(out,"subset"));
const compileMs=performance.now()-begin;
const studio=new Map(),byRuntime=new Map(),requests=[];
let studioMs,runtimeMs;
await withBrowser(async(page)=>{
 const t=performance.now();
 await page.goto("/studio.html?v2=1");
 await page.waitForFunction(()=>document.body.dataset.ready==="1",null,{timeout:100000});
 for(const {q} of cases){
  try{
   await page.locator("#mode-assets").click();
   await page.getByLabel("素材搜索",{exact:true}).fill(q.title);
   await page.getByRole("button",{name:"加载核准三维",exact:true}).click({timeout:14000});
   await page.locator("#assetLibrary .e09-image canvas").waitFor({state:"visible",timeout:14000});
   await page.locator("#assetLibrary .e09-choose").click();
   assert((await page.locator("#hint").textContent()).includes(q.id));
   studio.set(q.id,{rendered:true});
  }catch(e){hold.push({id:q.id,phase:"studio",reason:String(e.message).slice(0,220)});}
 }
 studioMs=performance.now()-t;
},{isMobile:false,hasTouch:false,viewport:{width:870,height:620}});
await withBrowser(async(page)=>{
 const t=performance.now();
 page.on("request",r=>{const p=new URL(r.url()).pathname;if(p.startsWith("/e10b-assets/objects/"))requests.push(p.split("/").at(-1));});
 await page.addInitScript(data=>sessionStorage.setItem("windstars.studio.trial.2",JSON.stringify(data)),{
   id:district.id,start:district.start,districts,hour:10.3,weather:0});
 const run=await pilot(page,{url:"/?studio=2",start:[district.start[0],district.start[2]]});
 await page.waitForFunction(n=>debug.e10b.stats().some(s=>s.status==="active"&&s.fixed===n),cases.length*4,{timeout:20000});
 for(const {q,art,id} of cases){
  try{
   // Walk to the trial location normally; setup warps position the avatar on
   // the outside of a lane only, never through a gate or a collision.
   await run.go(q.x,q.z+3.0,"L0");
   const data=await page.evaluate(async({q,region})=>{
    const {probe}=await import("/tests/e10b-art-geometry.ts");
    const {surfaceAppearance}=await import("/tests/e10b-environment-metrics.ts");
    const {game,phys,scene,camera,renderer,p,world}=debug;
    const at=[q.x,8,q.z],group=scene.getObjectByName("approved-area/"+region);
    const near=(y,offset,sign)=>probe(group,phys,q.id,at,q.yaw,{lift:y,offset,side:sign});
    game.warp(q.x,8,q.z+2.8,0);tick(performance.now()+100);
    const opening=[.16,.5,1.0,1.55,1.9].flatMap(y=>[-1,1].map(d=>near(y,0,d)));
    const jamb=[.36,1.05,1.67].flatMap(y=>q.jambs.flatMap(offset=>[-1,1].map(d=>near(y,offset,d))));
    const lintel=[-1,1].map(d=>near(2.23,0,d));
    const floor=phys.surface(q.x,8,q.z);
    const paths=[],collisions=[];
    for(const x of [q.x,q.x-.105,q.x+.105]){
     // Starts at z+2.8 twice per lane, then takes both crossings without warp.
     game.warp(x,8,q.z+2.8,0);tick(performance.now()+120);
     for(const sign of [-1,1]){
      let crossed=false,dry=true,maxSide=0,maxUp=0,climbed=false;
      let frames=0;
      for(;frames<250;frames++){
       pilot.drive(1,[sign<0?"KeyW":"KeyS"]);
       dry=dry&&!game.swim&&!game.fly&&world.layer(p)==="L0";
       climbed=climbed||!!game.climb;
       maxSide=Math.max(maxSide,Math.abs(p.x-x));maxUp=Math.max(maxUp,p.y-8);
       if((p.z-q.z)*sign>1.6){crossed=true;break;}
      }
      pilot.drive(15);
      paths.push({sign,offset:x-q.x,crossed,dry,climbed,maxSide,maxUp,frames});
     }
    }
    for(const x of q.jambs)for(const sign of [-1,1]){
     game.warp(q.x+x,8,q.z-sign*1.9,0);tick(performance.now()+120);
     let contact=null,climbed=false,penetrated=false;
     for(let i=0;i<85;i++){
      pilot.drive(1,[sign<0?"KeyW":"KeyS"]);
      climbed=climbed||!!game.climb;penetrated=penetrated||(p.z-q.z)*sign>0;
      for(let n=0;n<phys.controller.numComputedCollisions();n++){
       const c=phys.controller.computedCollision(n);
       if(c?.collider&&phys.noAutoClimb.has(c.collider.handle))contact={x:p.x,z:p.z,normal:c.normal1};
      }
     }
     pilot.drive(6);collisions.push({x,sign,contact,climbed,penetrated});
    }
    game.warp(q.x,8,q.z+3.4,0);tick(performance.now()+120);
    const art=surfaceAppearance(scene,camera,renderer,group,q.id,at,q.size,true);
    camera.position.set(q.x+1.4,9.65,q.z+3.45);camera.lookAt(q.x,9.08,q.z);
    renderer.render(scene,camera);renderer.getContext().finish();
    return {opening,jamb,lintel,paths,collisions,floor,art};
   },{q:{...q,size:art.dimensions.size},region:district.id});
   const {opening,jamb,lintel,paths,collisions,floor,art:look}=data;
   assert(opening.every(x=>x.meshes===1&&x.visual>=3.69&&x.physics>=3.69),"opening not a true clear aperture");
   assert(jamb.every(x=>x.visual<3.66&&x.physics<3.66&&Math.abs(x.error)<=q.allowedFaceDelta),
     "jamb geometry/physical mismatch: "+JSON.stringify(jamb.filter(x=>Math.abs(x.error)>q.allowedFaceDelta)));
   assert(lintel.every(x=>x.visual<3.66&&x.physics<3.66&&Math.abs(x.error)<=q.allowedFaceDelta+.02),"lintel not in place");
   assert(floor>8.022&&floor<8.074,"threshold should be a small real floor lip: "+floor);
   assert(paths.length===6&&paths.every(x=>x.crossed&&x.dry&&!x.climbed&&x.maxSide<.17&&x.maxUp<.14),
    "native keyboard capsule couldn't walk through without detour: "+JSON.stringify(paths));
   assert(collisions.length===4&&collisions.every(x=>x.contact&&!x.climbed&&!x.penetrated),
    "should hit both solid sides; no false climbing: "+JSON.stringify(collisions));
   assert(look.pbrMaps&&look.worldPigment&&look.triangles===art.triangles&&look.size.every((n,i)=>Math.abs(n-art.dimensions.size[i])<.003)
          &&look.pixels.every(x=>x.graphicsOK&&x.live.changed>=8));
   const image=Buffer.from(look.actualSample.split(",").at(-1),"base64");
   delete look.actualSample;look.actualSampleSha256=createHash("sha256").update(image).digest("hex");
   writeFileSync(join(out,q.id.split(":").at(-1)+"-close.png"),image,{flag:"wx"});
   await page.screenshot({path:join(out,q.id.split(":").at(-1)+"-game.png"),timeout:90000});
   byRuntime.set(q.id,{...data,negativeRoadClearance:true,colliderCount:4});
   console.log("PASS frame",q.id,"crossings",paths.length,"blocked lane contacts",collisions.length);
  }catch(e){hold.push({id:q.id,phase:"runtime",reason:String(e.message).slice(0,1000)});console.log("Hold",q.id,String(e.message));}
 }
 assert.deepEqual(requests.sort(),pack.objects.map(d=>d.path).sort(),"runtime must fetch exact local closure only");
 runtimeMs=performance.now()-t;
},{isMobile:false,hasTouch:false,viewport:{width:900,height:520}});
const result={schema:"windstars.e10b.frame-runtime.1",label:recipe.label,reviewOnly:true,oneStudioBoot:1,oneRuntimeBoot:1,
  modelOfPhysics:"real existing Rapier capsule and four manifest-specified static cuboids per frame, no test-only colliders",
  pack:{objects:pack.objects,areas:pack.areas,bytes:pack.releaseBytes},hold,
  seconds:{compile:+(compileMs/1000).toFixed(3),studio:+(studioMs/1000).toFixed(3),
     runtime:+(runtimeMs/1000).toFixed(3),total:+((performance.now()-begin)/1000).toFixed(3)},
  checks:cases.map(({q,art,id})=>({id:q.id,fixtureId:id,source:art.source,artifact:art.model.path,
   studio:studio.get(q.id),physics:byRuntime.get(q.id),technicalPass:studio.has(q.id)&&byRuntime.has(q.id)}))};
writeFileSync(join(out,"frame-proof.json"),JSON.stringify(result,null,2)+"\n");
writeFileSync(join(out,"frame-project.json"),JSON.stringify(project,null,2)+"\n");
console.log("RESULT",result.checks.filter(q=>q.technicalPass).length,"/",cases.length,"review only",result.seconds);
