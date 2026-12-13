import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync,writeFileSync,mkdirSync } from "node:fs";
import { join } from "node:path";
import { withBrowser } from "./browser.mjs";
import { pilot } from "./network-controls.mjs";
import { loadForge } from "../tools/forge-loader.mjs";
import { planApproved } from "../tools/e10b-build.mjs";

const [file,out]=process.argv.slice(2);
const id="kaykit:dungeon:wall_doorway_sides";
mkdirSync(out,{recursive:true});
const api=await loadForge(),doc=JSON.parse(readFileSync(file,"utf8"));
doc.areas=doc.areas.slice(0,1);
doc.areas[0].objects=[{
 id:"e10b-lab-aperture",title:"石拱门洞设计试件",model:id,
 at:[190,-6,160,"L-1"],scale:1,yaw:90,solid:false,
}];
const districts=api.assertReady(api.compile(doc)),[district]=districts, budget=planApproved(districts);
assert.equal(budget.rows.length,1);
assert.equal(budget.rows[0].triangles,1160);
const approvals=budget.rows[0];
const report={id,formalApproval:false,kind:"design prototype; explicit test-only static Rapier mesh, no content capability",
 source:approvals.source.sourceSetSha256,artifact:approvals.model.path,
 SHA:createHash("sha256").update(JSON.stringify(districts)).digest("hex")};
await withBrowser(async(page)=>{
 await page.addInitScript(data=>sessionStorage.setItem("windstars.studio.trial.2",JSON.stringify(data)),{
    id:district.id,start:district.start,districts,hour:10.5,weather:0});
 const run=await pilot(page,{url:"/?studio=2",start:[153,160]});
 await run.go(183,160,"L-1");
 const cover=await page.evaluate(async({id})=>{
  const {realTrianglePilot,probe}=await import("/tests/e10b-art-geometry.ts");
  const {phys,scene,p}=debug;
  const root=scene.getObjectByName("approved-area/e10b-twilight-hall");
  const layer=debug.world.layer(p);
  const stand=(x,y,z)=>phys.canStand(p.clone().set(x,y,z));
  const fake=phys.box(190,-4,160,5,4,4,Math.PI/2);
  phys.world.updateSceneQueries();
  const boxBlocks=!stand(190,-6,160);
  phys.world.removeCollider(fake,false);
  phys.world.updateSceneQueries();
  const arch=realTrianglePilot(root,phys,id);
  Object.assign(window,{archLab:arch});
  const center=[190,-6,160];
  const ray=(h,offset,side)=>probe(root,phys,id,center,90,{lift:h,offset,side});
  const axes=[.20,.70,1.35,1.71].flatMap(h=>[-1,1].map(side=>ray(h,0,side)));
  const jamb=[1.23,-1.23].flatMap(w=>[-1,1].map(side=>ray(1.0,w,side)));
  return {layer,boxBlocks,centerStand:stand(190,-6,160),jambsSolid:[!stand(190,-6,158.69),!stand(190,-6,161.31)],
    axes,jamb,triangles:arch.triangles, extent:arch.box.getSize(p.clone()).toArray()};
 },{id});
 assert(cover.boxBlocks&&cover.centerStand&&cover.jambsSolid.every(Boolean));
 assert(cover.triangles>1000&&cover.triangles<=1160);
 assert(cover.axes.every(a=>a.visual>3.69&&a.physics>3.69),JSON.stringify(cover.axes));
 assert(cover.jamb.every(a=>a.visual<3.5&&a.physics<3.5&&Math.abs(a.error)<.03),JSON.stringify(cover.jamb));
 const east=await run.go(197,160,"L-1"), west=await run.go(183,160,"L-1");
 assert(east.ground&&west.ground);
 const strike=await page.evaluate(()=>{
    const {game,phys}=debug;
    game.warp(194,-6,158.71,0);
    for(let i=0;i<140;i++){
      pilot.drive(1,["KeyA"]);
      for(let n=0;n<phys.controller.numComputedCollisions();n++){
       const c=phys.controller.computedCollision(n);
       if(c?.collider?.handle===archLab.collider.handle) {
        const r=pilot.state();pilot.drive(5);
        return {collided:true,climb:game.climb, position:r.xyz};
       }
      }
    }
    return {collided:false};
 });
 assert(strike.collided&&!strike.climb,JSON.stringify(strike));
 await page.evaluate(()=>{
   const {game,camera,renderer,scene}=debug;
   game.warp(183,-6,158.7,0);
   tick(performance.now()+120);
   camera.position.set(183.4,-3.58,159.0);
   camera.lookAt(190,-4.0,160);
   renderer.render(scene,camera);
   renderer.getContext().finish();
 });
 await page.screenshot({path:join(out,"coincident-open-arch.png"),timeout:90000});
 report.runtime={rayChecks:cover,east,west,realJambContact:strike,packBytes:budget.releaseBytes};
},{isMobile:false,hasTouch:false,viewport:{width:1040,height:650}});
writeFileSync(join(out,"aperture-receipt.json"),JSON.stringify(report,null,2)+"\n");
console.log("PASS actual open mesh, negative sealing box, both ends, visible-face collider alignment and a real blocked jamb; still design-only");
