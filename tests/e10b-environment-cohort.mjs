import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync,readFileSync,writeFileSync } from "node:fs";
import { join } from "node:path";
import { performance } from "node:perf_hooks";
import { withBrowser, manual, ready } from "./browser.mjs";
import { loadForge } from "../tools/forge-loader.mjs";
import { planApproved,fromStage } from "../tools/e10b-build.mjs";
const [fixture,base,cache,out]=process.argv.slice(2);
const started=performance.now();
const {rows,label="environment",captureIdSamples=false,gameViewport=[1110,650],joints=[]}=JSON.parse(readFileSync(fixture));
assert(gameViewport.length===2&&gameViewport.every((v,i)=>Number.isSafeInteger(v)&&v>=(i?450:760)&&v<=1400));
assert(rows.every(q=>typeof q.id==="string"&&q.layers.every(l=>["L0","L-1"].includes(l))));
assert(rows.length>2&&rows.length<=12);
const project=JSON.parse(readFileSync(base));
const api=await loadForge(), hold=[];
const sha=b=>createHash("sha256").update(b).digest("hex");
const options=[];
for(const q of rows){
 try {
  const item=api.queryAssets({text:q.id,approvedOnly:true}).find(r=>r.id===q.id)?.art;
  assert(item&&item.model.path.endsWith(".gltf")&&item.colliders.length===0&&item.source.license==="CC0-1.0"
    &&item.lod.mode==="cull"&&item.triangles<=1200&&item.primitiveDraws<=2
    &&item.layers.every(l=>q.layers.includes(l))&&q.layers.every(l=>item.layers.includes(l)));
  for(const d of item.dependencies){
   assert(/^[a-f0-9]{64}\.(png|jpg|bin|gltf)$/.test(d.path));
   const b=readFileSync(join(cache,"objects",d.path));
   assert(b.length===d.bytes&&sha(b)===d.path.split(".")[0]);
  }
  options.push({spec:q,art:item});
 }catch (e){hold.push({id:q.id,phase:"source",reason:String(e.message).slice(0,180)});}
}
for(const a of project.areas){a.objects=[];a.templates=[];}
const active=[];
for(const [i,{spec:q,art}] of options.entries()){
 const before=project.areas.map(a=>a.objects.length);
 if(q.layers.includes("L0"))project.areas[1].objects.push({
  id:"environment-top-"+i,title:q.title,at:[q.x,8,q.z,"L0"],model:q.id,scale:1,yaw:0,solid:false});
 if(q.layers.includes("L-1"))project.areas[0].objects.push({
  id:"environment-dry-"+i,title:q.title,at:[q.lowX,-6,q.lowZ,"L-1"],model:q.id,scale:1,yaw:0,solid:false});
 try {
  planApproved(api.assertReady(api.compile(project))); active.push({spec:q,art});
 } catch(e) {
  hold.push({id:q.id,phase:"placement-or-packing",reason:String(e.message).slice(0,230)});
  for(const [n,a] of project.areas.entries()) a.objects.length=before[n];
 }
}
const data=api.assertReady(api.compile(project)),[dry,upper]=data,pack=planApproved(data);
assert(active.length>=2&&pack.rows.length===active.length);
const groups=[upper,dry].filter(d=>d.features.some(f=>f.kind==="model"));
assert(groups.length&&groups[0]);
mkdirSync(out,{recursive:true});
fromStage(pack,cache,join(out,"subset"));
const compileMs=performance.now()-started;
const studio={}, runtime={}, memory={}, network=[];
let studioMs,runtimeMs;
await withBrowser(async(page)=>{
 const t=performance.now();
 await page.goto("/studio.html?v2=1");
 await page.waitForFunction(()=>document.body.dataset.ready==="1",null,{timeout:100000});
 for(const {spec:q} of active){
  const s=performance.now();
  try{
   await page.locator("#mode-assets").click({timeout:15000});
   await page.getByLabel("素材搜索",{exact:true}).fill(q.title);
   await page.getByRole("button",{name:"加载核准三维",exact:true}).click({timeout:15000});
   await page.locator("#assetLibrary .e09-image canvas").waitFor({state:"visible",timeout:15000});
   await page.locator("#assetLibrary .e09-choose").click({timeout:15000});
   assert((await page.locator("#hint").textContent()).includes(q.id));
   studio[q.id]={rendered:true,seconds:+((performance.now()-s)/1000).toFixed(3)};
  }catch(e){hold.push({id:q.id,phase:"studio",reason:String(e.message).slice(0,180)});}
 }
 studioMs=performance.now()-t;
},{isMobile:false,hasTouch:false,viewport:{width:900,height:650}});
await withBrowser(async(page)=>{
 const t=performance.now();
 await manual(page);
 page.on("request",r=>{const p=new URL(r.url()).pathname;if(p.startsWith("/e10b-assets/objects/"))network.push(p.split("/").at(-1));});
 await page.addInitScript(data=>sessionStorage.setItem("windstars.studio.trial.2",JSON.stringify(data)),{
  id:groups[0].id,districts:data,start:groups[0].start,hour:10.3,weather:0});
 await page.goto("/?studio=2"); await ready(page);
 for(const region of groups){
  if(region!==groups[0]){
   await page.evaluate(p0=>{
    const {game}=debug;game.warp(...p0.slice(0,3),0);tick(performance.now()+100);
   },dry.start);
   await page.waitForFunction(id=>debug.e10b.stats().some(s=>s.id===id&&s.status==="active"),dry.id,{timeout:15000});
  }
  memory[region.id]=await page.evaluate(id=>({state:debug.e10b.stats().find(s=>s.id===id),pool:debug.e10b.memory()}),region.id);
  assert.equal(memory[region.id].state.fixed,0);
  for(const f of region.features.filter(f=>f.kind==="model")){
   const id=f.model, q=active.find(r=>r.spec.id===id),at=f.points[0],sample0=performance.now();
   try{
    const res=await page.evaluate(async joint=>{
     const {surfaceAppearance}=await import("/tests/e10b-environment-metrics.ts");
     const {phys,p,camera,renderer,scene,game}=debug;
     const root=scene.getObjectByName("approved-area/"+joint.region);
     const [x,y,z]=joint.at;
     game.warp(x,y,z+3.0,0);tick(performance.now()+100);
     const surface=phys.surface(x,y,z);
     const stand=phys.canStand(p.clone().set(x,surface,z));
     const actual=surfaceAppearance(scene,camera,renderer,root,joint.id,joint.at.slice(0,3),joint.size,joint.captureIdSamples);
     const visible=root.children.find(o=>o.name.includes(joint.id+"/")), c=camera.position.clone();
     camera.position.set(x,y+joint.near+9,z);debug.e10b.update(p,camera);
     const cull=!visible.visible;camera.position.copy(c);debug.e10b.update(p,camera);
     return {...actual,stand,surface,layer:debug.world.layer(p),wet:game.swim,farCulled:cull,returns:visible.visible};
    },{id,at,region:region.id,size:q.art.dimensions.size,near:q.art.lod.near,captureIdSamples});
    assert(res.layer===at[3]&&!res.wet&&res.stand&&Math.abs(res.surface-at[1])<.12,id);
    assert(res.draws===q.art.primitiveDraws&&res.triangles===q.art.triangles&&res.worldPigment&&res.simpleMaterial&&res.farCulled&&res.returns,id);
    assert(res.size.every((u,i)=>Math.abs(u-q.art.dimensions.size[i])<.003),
      "true vertex bounds vs staged "+JSON.stringify([res.size,q.art.dimensions.size]));
    if(q.spec.requirePbr)assert(res.pbrMaps,"the game did not retain decoded normal + packed metal/rough maps");
    assert(res.pixels.every(x=>x.graphicsOK&&x.live.changed>=8),"actual pixels not visible");
    if(res.kind==="cutout") {
      const varying=res.pixels.some(v=>v.disabledMask.changed>v.live.changed*1.03&&v.disabledMask.changed-v.live.changed>12);
      assert(varying,"no runtime evidence of a real cutout (keep this candidate out)");
    }
    if(res.actualSample){
     const path=join(out,id.replace(/[^A-Za-z0-9_.-]/g,"_")+"-"+at[3]+".png");
     const png=Buffer.from(res.actualSample.split(",").at(-1),"base64");
     writeFileSync(path,png,{flag:"wx"});res.actualSampleSha256=sha(png); delete res.actualSample;
    }
    runtime[id]??={};
    runtime[id][at[3]]={...res,seconds:+((performance.now()-sample0)/1000).toFixed(3)};
    console.log("Runtime",id,at[3],res.kind,res.pixels.map(z=>[z.live.changed,z.disabledMask?.changed??0]));
   }catch(e){hold.push({id,layer:at[3],phase:"runtime",reason:String(e.message).slice(0,230)});console.log("Hold",id,at[3],e.message);}
  }
  await page.evaluate(({layer})=>{
   const {game,camera,renderer,scene}=debug;
   if(layer==="L0") {
    game.warp(46.0,8,190.0,0);tick(performance.now()+100);
    camera.position.set(46,10.27,190.1);camera.lookAt(46,8.2,184.9);
   } else {
    game.warp(179,-6,160,0);tick(performance.now()+100);
    camera.position.set(179,-4.35,158.05);camera.lookAt(179,-5.94,155.5);
   }
   renderer.render(scene,camera);renderer.getContext().finish();
  },{layer:region.start[3]});
  await page.screenshot({path:join(out,region===upper?"environment-real-l0.png":"niche-real-l1.png"),timeout:90000});
 }
 assert.deepEqual([...new Set(network)].sort(),planApproved(data).objects.map(r=>r.path).sort());
 assert(network.length===pack.objects.length,"duplicate source binaries requested on area transfer");
 runtimeMs=performance.now()-t;
},{isMobile:false,hasTouch:false,viewport:{width:gameViewport[0],height:gameViewport[1]}});
const jointsResult=joints.map(({layer,left,right})=>{
 const a=runtime[left]?.[layer]?.bounds,b=runtime[right]?.[layer]?.bounds;
 assert(a&&b,"the two actual game instances did not independently pass");
 const gap=b.min[0]-a.max[0],spanY=Math.max(Math.abs(b.max[1]-a.max[1]),Math.abs(b.min[1]-a.min[1])),
    spanZ=Math.max(Math.abs(b.max[2]-a.max[2]),Math.abs(b.min[2]-a.min[2]));
 assert(Math.abs(gap)<.003&&spanY<.003&&spanZ<.003,
        "decor trims are not physically aligned in the rendered world");
 return {left,right,layer,gap,spanY,spanZ,collider:false,proves:"visual-only measured seam, never load-bearing or navigable"};
});
const report={schema:"windstars.e10b.environment-fixture.1",reviewOnly:true,label,territory:"level dry example regions; no aquatic or official map",
oneStudioBoot:1,oneRuntimeBoot:1,projectSha256:sha(JSON.stringify(data)),hold,
seconds:{compile:+(compileMs/1000).toFixed(3),studio:+(studioMs/1000).toFixed(3),runtime:+(runtimeMs/1000).toFixed(3),
  total:+((performance.now()-started)/1000).toFixed(3)},
memory,joints:jointsResult,pack:{areas:pack.areas,objects:pack.objects.length,bytes:pack.releaseBytes},
checks:active.map(({spec:q,art:r})=>({id:q.id,source:r.source,artifact:r.model.path,triangles:r.triangles,nominalSize:r.dimensions.size,
 placementLayers:q.layers,studio:studio[q.id],runtime:runtime[q.id],technicalPass:!!studio[q.id]&&q.layers.every(l=>runtime[q.id]?.[l])}))};
writeFileSync(join(out,"environment-fixture-proof.json"),JSON.stringify(report,null,2)+"\n");
writeFileSync(join(out,"environment-fixture-project.json"),JSON.stringify(project,null,2)+"\n");
console.log("Result",report.checks.filter(q=>q.technicalPass).length,"/",rows.length,"technical pass with individual holds",JSON.stringify(hold),report.seconds);
