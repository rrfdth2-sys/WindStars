import assert from "node:assert/strict";
import { readFileSync,writeFileSync,mkdirSync } from "node:fs";
import { join } from "node:path";
import { withBrowser,manual,ready } from "./browser.mjs";
const [cooked,out]=process.argv.slice(2);
assert(cooked&&out,"node tests/river-balcony-watercourse.mjs <cooked-districts.json> <fresh-out>");
mkdirSync(out,{recursive:false});
const districts=JSON.parse(readFileSync(cooked,"utf8"));
const d=districts.find(d=>d.caveStudy?.galleryFall==="cliff-seep-v1");
assert(d,"use exact B23 cooked districts with seep flag");
await withBrowser(async page=>{
 await manual(page);
 await page.addInitScript(({districts,id})=>{
    sessionStorage.setItem("windstars.studio.trial.2",JSON.stringify({id,districts,start:[-91,-26,-160,"L-2"],hour:10.5,weather:0}));
    localStorage.setItem("windstars.save.2","untouched-old-save-seep");
 },{districts,id:d.id});
 await page.goto("/?studio=2");await ready(page);
 const metrics=await page.evaluate(async()=>{
   const {galleryChuteRows}=await import('/src/water/gallery-watercourse.ts');
   const {cascades,phys,scene,p,waters,world,renderer,camera}=debug;
   const course=scene.getObjectByName("s4/gallery-watercourse");
   if(!course||course.children.length!==3)throw Error("production flag did not mount all three meshes");
   const rows=galleryChuteRows();
   const V=(x,y,z)=>p.clone().set(x,y,z);
   const probe=()=>{
    phys.world.updateSceneQueries();
    const stands=[-98,-96,-94,-92,-90,-88,-86,-84,-82.4].map(x=>phys.canStand(V(x,-26,-160)));
    const old=world.restore(world.locate(p,.618));
    const floor=rows.map(r=>({z:r.z,depth:phys.ray(V(r.x,r.y+.16,r.z),V(0,-1,0),1.4)}));
    const sample=[[-80.69,-25.93,-159.94],[-81,-27.03,-166.42],[-81.03,-27.03,-166.68],[-84,-29,-176],[-68,-30,-175],[26,-1,8.5]].map(([x,y,z])=>{
      const a=waters.sample({x,y,z},2);return a&&{id:a.body.id,surface:a.surfaceY,depth:a.depth};
    });
    return {cols:phys.world.colliders.len(),stands,save:old?.toArray(),marker:localStorage.getItem("windstars.save.2"),
      registered:waters.falls.map(x=>x.id),floor,sample,start:phys.canStand(p)};
   };
   course.visible=false;const before=probe();course.visible=true;const after=probe();
   const near=renderer.info.render;
   const count=m=>(m.geometry.index?.count??m.geometry.attributes.position.count)/3;
   // Watch-camera uses close unoccluded eye angles without warping player.
   window.riverCamera=(key,on)=>{
     const angles={
      eye:[[-88.4,-24.32,-159.85],[-80.65,-23.78,-159.98]],
      source:[[-85.25,-23.04,-159.03],[-80.30,-20.56,-160.04]],
      drain:[[-84.9,-23.95,-161.5],[-80.80,-26.51,-163.65]],
     };
     const [a,b]=angles[key];camera.position.set(...a);camera.lookAt(...b);camera.updateMatrixWorld(true);
     cascades.update(camera,p,2,18.0);course.visible=on;renderer.render(scene,camera);renderer.getContext().finish();
     const ray=new camera.position.constructor().subVectors(V(...b),camera.position).normalize();
     return {eye:a,target:b,range:camera.position.distanceTo(V(...b)),cameraRay:phys.ray(camera.position,ray,30),visible:course.parent.visible};
   };
   return {before,after,rows,triangles:course.children.map(count),children:course.children.map(c=>c.name)};
 });
 assert.deepEqual(metrics.before,metrics.after);
 assert.equal(metrics.after.marker,"untouched-old-save-seep");
 assert.equal(metrics.after.start,true);
 assert.deepEqual(metrics.after.registered,["star-fall"]);
 assert.equal(metrics.after.sample[0],null);
 assert.deepEqual(metrics.after.sample.slice(1,3).map(x=>x.id),["drowned-river","drowned-river"]);
 assert.equal(metrics.rows.length,12);assert.deepEqual(metrics.triangles.slice(0,2),[4,22]);assert(metrics.triangles[2]>=24&&metrics.triangles[2]<=522);
 const cameras=[];
 for(const key of ["eye","source","drain"])for(const on of [false,true]){
   const report=await page.evaluate(([key,on])=>window.riverCamera(key,on),[key,on]);
   assert(report.visible,"the original waterfall culling must include the review camera");
   await page.screenshot({path:join(out,(on?"after-":"before-")+key+".png")});
   cameras.push({key,on,...report});
 }
 writeFileSync(join(out,"river-balcony-watercourse.json"),JSON.stringify({metrics,cameras},null,2));
 console.log("PASS localized watercourse; authored wet path terminates in existing river; floor, water registry and save markers unchanged");
},{viewport:{width:1012,height:582},deviceScaleFactor:1,isMobile:false,hasTouch:false});
