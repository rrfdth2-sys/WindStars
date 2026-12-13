import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync,readFileSync,writeFileSync } from "node:fs";
import { join } from "node:path";
import { performance } from "node:perf_hooks";
import { withBrowser } from "./browser.mjs";
import { pilot } from "./network-controls.mjs";
import { loadForge } from "../tools/forge-loader.mjs";
import { planApproved,fromStage } from "../tools/e10b-build.mjs";

const [fixture,base,cache,out]=process.argv.slice(2),start=performance.now();
const recipe=JSON.parse(readFileSync(fixture));
assert.equal(recipe.schema,"windstars.e10b.rail-fixture.1");
const api=await loadForge(),project=JSON.parse(readFileSync(base));
project.areas=[project.areas[1]];
const area=project.areas[0];area.objects=[];area.templates=[];
const cases=[],hold=[];
for(const q of recipe.rows){
 try{
  const art=api.queryAssets({text:q.id,approvedOnly:true}).find(r=>r.id===q.id)?.art;
  assert(art&&art.source.license==="CC0-1.0"&&art.anchor==="ground"&&art.layers.join()==="L0");
  assert(art.role==="solid-offpath"&&art.colliders.length===q.expected&&art.colliders.every(c=>c.shape==="box")
    &&[2,4].includes(q.expected)&&q.expected===q.axes.length*2&&art.lod.mode==="full-mesh"
    &&art.placementScale.join()==="1,1");
  const id="rail-"+art.model.path.slice(0,12);
  area.objects.push({id,title:q.title,model:q.id,at:[q.x,8,q.z,"L0"],scale:1,yaw:0,solid:true});
  try{planApproved(api.assertReady(api.compile(project)));cases.push({q,art,id});}
  catch(e){area.objects.pop();throw e;}
 }catch(e){hold.push({id:q.id,phase:"compile",reason:String(e.message).slice(0,220)});}
}
assert(cases.length);
const districts=api.assertReady(api.compile(project)),[district]=districts,pack=planApproved(districts);
assert.equal(pack.areas[0].colliders,cases.reduce((n,{q})=>n+q.expected,0));
for(const {q,id} of cases){
 const invalid=structuredClone(project);
 invalid.areas[0].ways.push({id:"keep-existing-lane-by-rail",title:"已有道路边距负测",kind:"stone",
  width:3,nodes:[[q.x,8,q.z-4,"L0"],[q.x,8,q.z+4,"L0"]]});
 assert(api.compile(invalid).findings.some(f=>f.item===id&&f.code==="CLEARANCE"&&f.level==="error"),q.id);
}
mkdirSync(out,{recursive:true});fromStage(pack,cache,join(out,"subset"));
const compileMs=performance.now()-start;
const studio=new Map(),runtime=new Map(),requests=[];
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
  assert((await page.locator("#hint").textContent()).includes(q.id));
  studio.set(q.id,{rendered:true});
 }catch(e){hold.push({id:q.id,phase:"studio",reason:String(e.message).slice(0,220)});}
 studioMs=performance.now()-t;
},{isMobile:false,hasTouch:false,viewport:{width:870,height:620}});
await withBrowser(async(page)=>{
 const t=performance.now();
 page.on("request",r=>{const p=new URL(r.url()).pathname;if(p.startsWith("/e10b-assets/objects/"))requests.push(p.split("/").at(-1));});
 await page.addInitScript(data=>sessionStorage.setItem("windstars.studio.trial.2",JSON.stringify(data)),{
  id:district.id,start:district.start,districts,hour:10.3,weather:0});
 const controls=await pilot(page,{url:"/?studio=2",start:[district.start[0],district.start[2]]});
 await page.waitForFunction(n=>debug.e10b.stats().some(s=>s.status==="active"&&s.fixed===n),pack.areas[0].colliders,{timeout:20000});
 for(const {q,art} of cases)try{
  await controls.go(q.x,q.z+3.3,"L0");
  const evidence=await page.evaluate(async({q,region})=>{
   const {probe}=await import("/tests/e10b-art-geometry.ts");
   const {surfaceAppearance}=await import("/tests/e10b-environment-metrics.ts");
   const {game,phys,scene,camera,renderer,p,world}=debug;
   const at=[q.x,8,q.z],group=scene.getObjectByName("approved-area/"+region);
   const ray=(axis,h,o,side)=>probe(group,phys,q.id,at,axis==="x"?90:0,{
    lift:h,offset:axis==="x"?-o:o,side});
   const faces=[],preservedCutouts=[],blocks=[],openPaths=[];
   for(const [axis,line] of q.axes){
    for(const o of [-.60,0,.60])for(const y of [.085,.17,1.194,1.213])for(const side of [-1,1])
     faces.push({axis,y,o,side,...ray(axis,y,o,side)});
    // The cross rails in the source are decorative. Neither box fills
    // the mid-height gaps between the actual handrail and sill.
    for(const o of [-.62,.21,.62])for(const side of [-1,1])
     preservedCutouts.push({axis,o,side,...ray(axis,.73,o,side)});
    for(const o of [-.52,.34])for(const side of [-1,1]){
     const initial=line+side*1.65,fromX=q.x+(axis==="x"?initial:o),fromZ=q.z+(axis==="z"?initial:o);
     game.warp(fromX,8,fromZ,0);tick(performance.now()+120);
     const btn=axis==="z"?(side>0?"KeyW":"KeyS"):(side>0?"KeyA":"KeyD");
     let contact=null,crossed=false,climbed=false,maxY=0;
     for(let i=0;i<105;i++){
      pilot.drive(1,[btn]);climbed=climbed||!!game.climb||game.fly;maxY=Math.max(maxY,p.y-8);
      const coord=axis==="x"?p.x-q.x:p.z-q.z;crossed=crossed||(coord-line)*side<-.025;
      for(let j=0;j<phys.controller.numComputedCollisions();j++){
       const c=phys.controller.computedCollision(j);
       if(c?.collider&&phys.noAutoClimb.has(c.collider.handle))contact={x:p.x,z:p.z};
      }
     }
     pilot.drive(3);blocks.push({axis,line,side,o,contact,crossed,climbed,maxY});
    }
   }
   const follow=(button,goal,axis)=>{
    let ok=false,maxRise=0,frames=0;
    const initial=p[axis],sgn=Math.sign(goal-initial);
    for(;frames<130;frames++){
     pilot.drive(1,[button]);maxRise=Math.max(maxRise,p.y-8);
     if((p[axis]-goal)*sgn>=0){ok=true;break;}
    }
    pilot.drive(14);
    return {axis,button,ok,frames,maxRise,layer:world.layer(p),dry:!game.swim&&!game.fly,xyz:p.toArray()};
   };
   if(q.axes.length===2){
    game.warp(q.x-2.0,8,q.z+.34,0);tick(performance.now()+110);
    openPaths.push(follow("KeyD",q.x+.18,"x"),follow("KeyS",q.z+1.9,"z"));
   }else{
    game.warp(q.x-1.74,8,q.z+1.7,0);tick(performance.now()+110);
    openPaths.push(follow("KeyW",q.z-1.5,"z"),follow("KeyD",q.x+.25,"x"));
   }
   game.warp(q.x-.7,8,q.z+3.3,0);tick(performance.now()+140);
   const art=surfaceAppearance(scene,camera,renderer,group,q.id,at,q.size,true);
   camera.position.set(q.x-1.95,9.5,q.z+3.38);camera.lookAt(q.x,8.64,q.z-.17);
   renderer.render(scene,camera);renderer.getContext().finish();
   return {faces,preservedCutouts,blocks,openPaths,art};
  },{q:{...q,size:art.dimensions.size},region:district.id});
  assert(evidence.faces.every(a=>a.visual<3.69&&a.physics<3.69&&Math.abs(a.error)<.022),
   "rail proxy must align with real continuous beams: "+JSON.stringify(evidence.faces.filter(v=>v.visual>=3.69||v.physics>=3.69||Math.abs(v.error)>=.022)));
  assert(evidence.preservedCutouts.every(x=>x.physics>=3.69),"central cutout was sealed by invisible collider");
  assert(evidence.blocks.length===q.axes.length*4&&evidence.blocks.every(x=>x.contact&&!x.crossed&&!x.climbed),
     "walking capsule escaped a fitted static guard: "+JSON.stringify(evidence.blocks));
  assert(evidence.openPaths.every(x=>x.ok&&x.dry&&x.layer==="L0"),"an intended open side or corner is filled");
  assert(evidence.art.pbrMaps&&evidence.art.worldPigment&&evidence.art.triangles===art.triangles
   &&evidence.art.size.every((n,i)=>Math.abs(n-art.dimensions.size[i])<.003)&&evidence.art.pixels.every(x=>x.graphicsOK&&x.live.changed>=8));
  const image=Buffer.from(evidence.art.actualSample.split(",").at(-1),"base64");
  delete evidence.art.actualSample;evidence.art.actualSampleSha256=createHash("sha256").update(image).digest("hex");
  writeFileSync(join(out,q.id.split(":").at(-1)+"-close.png"),image,{flag:"wx"});
  await page.screenshot({path:join(out,q.id.split(":").at(-1)+"-game.png"),timeout:90000});
  runtime.set(q.id,{...evidence,negativeRoadClearance:true,colliderCount:q.expected});
  console.log("PASS",q.id,evidence.faces.length,"face probes",evidence.blocks.length,"blocked walks",evidence.openPaths.length,"open walks");
 }catch(e){hold.push({id:q.id,phase:"runtime",reason:String(e.message).slice(0,1300)});console.log("Hold",q.id,e.message);}
 assert.deepEqual(requests.sort(),pack.objects.map(d=>d.path).sort());
 runtimeMs=performance.now()-t;
},{isMobile:false,hasTouch:false,viewport:{width:900,height:540}});
const result={schema:"windstars.e10b.rail-runtime.1",label:recipe.label,reviewOnly:true,oneStudioBoot:1,oneRuntimeBoot:1,
 modelOfPhysics:"real existing Rapier capsule and manifest-specified fixed beams only; no test-only colliders or bridge payload",
 hold,pack:{objects:pack.objects,areas:pack.areas,bytes:pack.releaseBytes},
 seconds:{compile:+(compileMs/1000).toFixed(3),studio:+(studioMs/1000).toFixed(3),runtime:+(runtimeMs/1000).toFixed(3),
 total:+((performance.now()-start)/1000).toFixed(3)},
 checks:cases.map(({q,art,id})=>({id:q.id,fixtureId:id,source:art.source,artifact:art.model.path,studio:studio.get(q.id),
 physics:runtime.get(q.id),technicalPass:studio.has(q.id)&&runtime.has(q.id)}))};
writeFileSync(join(out,"rail-proof.json"),JSON.stringify(result,null,2)+"\n");
writeFileSync(join(out,"rail-project.json"),JSON.stringify(project,null,2)+"\n");
console.log("RESULT",result.checks.filter(q=>q.technicalPass).length,"/",cases.length,result.seconds);
