import assert from "node:assert/strict";
import {readFileSync,writeFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {withBrowser,manual,ready} from "./browser.mjs";
const skin=JSON.parse(readFileSync("studio/examples/p1-ore-sample.json","utf8"));
const run=async(label,space)=>await withBrowser(async page=>{
 const districts=JSON.parse(readFileSync(".studio-build/p1-"+space+"/districts.json","utf8"));
 await manual(page);
 await page.addInitScript(({districts,id})=>{
  sessionStorage.setItem("windstars.studio.trial.2",JSON.stringify({
    districts,id,start:[-123.15,-9.7,-108.3,"L-1"],hour:14,weather:0
  }));
  localStorage.setItem("windstars.save.2","p1-older-save-sentinel");
 },{districts,id:skin.region});
 await page.goto("/?studio=2"); await ready(page);
 const result=await page.evaluate(async (skin)=>{
  const {camera,p,renderer,scene,world,phys,waters}=debug,V=p.constructor;
  const {cellAt}=await import("/src/cartography/cells.ts");
  const marker=scene.getObjectByName("network/approved-nook/"+skin.nook.id);
  const q=new V(...skin.nook.at.slice(0,3)), shelf=[], floor=[], wet=[];
  for(const x of [-.18952,0,.18952])for(const z of [-.17577,0,.17577]){
    const a=q.clone().add(new V(x,.48,z)), hit=phys.ray(a,new V(0,-1,0),.65);
    shelf.push([a.y-hit,phys.canStand(q.clone().add(new V(x,0,z)))]);
  }
  const detect=(pt,swimming=false)=>{
    phys.stream(pt); const loc=world.locate(pt,.22), back=world.restore(loc);
    return [phys.canStand(pt,swimming),back?.toArray(),loc];
  };
  for(let x=-125;x<=-119;x+=.37)for(let z=-110;z<=-102;z+=.42){
    const c=cellAt(x,z);
    if(c?.id!=="miners-loop"||c.layer!=="L-1")continue;
    floor.push(detect(new V(x,c.floor(x,z),z)));
  }
  for(const a of [[-84,-26,-163],[-84,-27,-168],[-84,-30,-178],[-75,-30,-175]]){
    const w=new V(...a);wet.push([waters.sample(w,1),detect(w,true)]);
  }
  phys.stream(p);tick(performance.now()+42);
  camera.position.set(-122.15,-7.15,-108.5);camera.lookAt(-123.45,-6.2,-104.75);camera.updateMatrixWorld();
  world.cavern(14,p,camera); renderer.render(scene,camera);
  const v=marker?.getWorldPosition(new V()).project(camera);
  const rock=scene.getObjectByName("network/rock");
  const hashing=async(a)=>[...new Uint8Array(await crypto.subtle.digest("SHA-256",a.buffer.slice(a.byteOffset,a.byteOffset+a.byteLength)))].map(x=>x.toString(16).padStart(2,"0")).join("");
  return {shelf,floor,wet,observed:marker?.userData.approved??null,projected:v?.toArray(),visible:marker?.visible,
    terrain:[await hashing(rock.geometry.attributes.position.array),await hashing(rock.geometry.index.array)],
    tracks:phys.carriers.filter(c=>c.line).map(c=>[c.line.id,c.line.points]),
    maps:world.markers.map(m=>[m.id,m.layer,m.at.toArray()]),
    water:waters.plan,
    fixedNav:scene.getObjectByName("wayfinding/boards")?.children.map(o=>[o.name,o.rotation.y,o.position.toArray()]),
    oldSave:localStorage.getItem("windstars.save.2"),draws:renderer.info.render.calls,triangles:renderer.info.render.triangles,
    lights:scene.children.filter(x=>x.isPointLight).length,colliders:phys.world.colliders.len()};
 },skin);
 const file=".studio-build/p1/"+label+"-ore.png"; await page.screenshot({path:file,timeout:90000});
 result.sha256=createHash("sha256").update(readFileSync(file)).digest("hex");return result;
},{viewport:{width:1024,height:512},deviceScaleFactor:1});
const [a,b]=await Promise.all([run("G05","base"),run("P1","candidate")]);
assert(a&&!a.observed&&b?.observed?.collision===false&&b.visible&&b.projected.slice(0,2).every(x=>Math.abs(x)<1));
for(const key of ["shelf","floor","wet","water","terrain","tracks","maps","fixedNav","oldSave","lights","colliders"])
 assert.deepEqual(a[key],b[key],key);
assert.equal(a.oldSave,"p1-older-save-sentinel");
assert(a.shelf.every(x=>Math.abs(x[0]+6.255)<.019&&!x[1]));
assert(b.draws-a.draws<=2&&b.triangles-a.triangles<=950);
const actual={G05:{sha256:a.sha256,draws:a.draws,triangles:a.triangles},P1:{sha256:b.sha256,draws:b.draws,triangles:b.triangles,model:b.observed},
 floorSamples:a.floor.length,legalFloor:a.floor.filter(p=>p[0]&&p[1]).length,shelfSamples:a.shelf.length,wetSamples:a.wet.length,
 markers:a.maps.length,carriers:a.tracks.length,terrain:a.terrain,oldSaveUntouched:true};
writeFileSync(".studio-build/p1/live.json",JSON.stringify(actual,null,2)+"\n"); console.log(actual);
