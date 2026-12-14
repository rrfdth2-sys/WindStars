import assert from "node:assert/strict";
import {readFileSync,writeFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {withBrowser,manual,ready} from "./browser.mjs";
const run=async(label,space)=>await withBrowser(async page=>{
 const districts=JSON.parse(readFileSync(".studio-build/g05-"+space+"/districts.json","utf8"));
 await manual(page);
 await page.addInitScript(d=>sessionStorage.setItem("windstars.studio.trial.2",JSON.stringify({
  districts:d,id:"windstars-underground-review",start:[-122.1,-9.7,-108.1,"L-1"],hour:14,weather:0
 })),districts);
 await page.goto("/?studio=2"); await ready(page);
 const result=await page.evaluate(()=>{
  const {camera,p,renderer,scene,world,phys}=debug,V=p.constructor;
  const marker=scene.getObjectByName("network/approved-nook/g05-repair-copper-stock");
  const q=new V(-121.47,-6.255,-104.70), shelf=[], floor=[];
  for(const x of [-.408,0,.408])for(const z of [-.208,0,.208]){
    const a=q.clone().add(new V(x,.48,z));
    const hit=phys.ray(a,new V(0,-1,0),.65);
    shelf.push([a.y-hit,phys.canStand(q.clone().add(new V(x,0,z)))]);
  }
  for(let x=-124;x<=-119;x+=.5)for(let z=-108;z<=-103;z+=.5){
    const pt=new V(x,phys.surface(x,-9.7,z),z), loc=world.locate(pt,.22), back=world.restore(loc);
    floor.push([phys.canStand(pt),back?.toArray()]);
  }
  tick(performance.now()+42);
  camera.position.set(-121.37,-7.45,-108.25);camera.lookAt(-121.15,-6.6,-104.66);camera.updateMatrixWorld();
  world.cavern(14,p,camera); renderer.render(scene,camera);
  const v=marker?.getWorldPosition(new V()).project(camera);
  return {shelf,floor,observed:marker?.userData.approved??null,projected:v?.toArray(),visible:marker?.visible,
    draws:renderer.info.render.calls,triangles:renderer.info.render.triangles,
    lights:scene.children.filter(x=>x.isPointLight).length,colliders:phys.world.colliders.len()};
 });
 const file=".studio-build/"+label+"-maintenance.png";
 await page.screenshot({path:file,timeout:90000});
 result.sha256=createHash("sha256").update(readFileSync(file)).digest("hex");
 return result;
},{viewport:{width:1024,height:512},deviceScaleFactor:1});
const [a,b]=await Promise.all([run("B17-forge","baseline"),run("G05","candidate")]);
assert(a&&!a.observed&&b?.observed?.collision===false&&b.visible&&b.projected.slice(0,2).every(x=>Math.abs(x)<1));
for(const key of ["shelf","floor","lights","colliders"])assert.deepEqual(a[key],b[key]);
assert(a.shelf.every(x=>Math.abs(x[0]+6.255)<.019&&!x[1]));
const actual={B17:{sha256:a.sha256,draws:a.draws,triangles:a.triangles},G05:{sha256:b.sha256,draws:b.draws,triangles:b.triangles,model:b.observed},floorSamples:a.floor.length,shelfSamples:a.shelf.length};
writeFileSync(".studio-build/g05-maintenance-fast.json",JSON.stringify(actual,null,2)+"\n");
console.log(actual);
