import assert from "node:assert/strict";
import { readFileSync,writeFileSync } from "node:fs";
import { withBrowser,manual,ready } from "./browser.mjs";
import { loadForge } from "../tools/forge-loader.mjs";
import { digest } from "../tools/forge.mjs";
const [oldFile,newFile,out]=process.argv.slice(2), read=p=>JSON.parse(readFileSync(p));
const rawA=read(oldFile),rawB=read(newFile),norm=structuredClone(rawB);
const id="windstars-underground-review";
delete norm.find(d=>d.id===id).caveStudy.tidalFinish;
assert.deepEqual(norm,rawA);
assert.equal(digest(rawA),"b4e220f71a96198847bc65f1c12e15695af24d393f420ec1dbd66537fce0ae76");
const {migrate}=await loadForge("/src/core/save.ts");
const base=migrate({open:[0],found:[]});
Object.assign(base.clock,{flow:false,hour:10.5,mode:0});Object.assign(base.prefs,{quality:0,adaptive:false,shake:false});
base.position={region:"windstars.base.network.dry-descent",layer:"L-2",xyz:[.05,-16.242,-85.85],yaw:1.69};
const notes=[];
for(const data of [rawA,rawB]){
 const start=data.find(d=>d.id===id).start;
 await withBrowser(async page=>{
  await manual(page);
  await page.addInitScript(({id,data,start,base})=>{
   sessionStorage.setItem("windstars.studio.trial.2",JSON.stringify({id,districts:data,start,hour:10.5,weather:0}));
   sessionStorage.setItem("windstars.save.2",JSON.stringify(base));
   localStorage.setItem("windstars.save.2","test-real-slot-left-untouched");
  },{id,data,start,base});
  await page.goto("/?studio=2"); await ready(page);
  const rec=await page.evaluate(async()=>{
   const T=await import("/node_modules/three/build/three.module.js");
   const {p,world,scene,phys,waters,camera,renderer}=debug;
   const stone=scene.getObjectByName("network/rock"), mesh=stone.geometry;
   const hash=async(v)=>[...new Uint8Array(await crypto.subtle.digest("SHA-256",v.buffer.slice(v.byteOffset,v.byteOffset+v.byteLength)))].map(n=>n.toString(16).padStart(2,"0")).join("");
   const array=mesh.attributes.position.array,indices=new Uint32Array(mesh.index.array),vertices=mesh.attributes.position.count;
   const geometry=[await hash(array),await hash(indices),await hash(mesh.attributes.normal.array),await hash(mesh.attributes.color.array),await hash(mesh.attributes.survey.array)];
   const match=shape=>shape.vertices?.length===array.length&&shape.indices?.length===indices.length&&
     shape.vertices.every((n,i)=>array[i]===n)&&shape.indices.every((n,i)=>indices[i]===n);
   let physMesh=false;
   phys.world.colliders.forEach(c=>{if(match(c.shape))physMesh=true;});
   // Fixed known view from the real B14 support ticket (not a position reset).
   for(let i=0;i<8;i++)tick(i*17);
   const mask=mesh.attributes.tidePatina;
   const pixels=[];
   for(const [u,v] of [[350,90],[498,90],[350,146],[498,146],[569,146],[498,198],[727,146]]){
    const r=new T.Raycaster();
    r.setFromCamera(new T.Vector2(2*u/1024-1,1-2*v/512),camera);
    const hit=r.intersectObject(stone)[0],f=hit?.face;
    pixels.push({pixel:[u,v],hit:hit?.point.toArray(),weight:f&&mask?(mask.getX(f.a)+mask.getX(f.b)+mask.getX(f.c))/3:0});
   }
   const stats={...renderer.info.render}, local=p.clone(), points=[];
   for(const x of [-111,-106,-104,-102,-99,-96,-92,-88,-84,-80,-77,-74])
    for(const z of [-207,-205,-202,-199,-196,-193,-191,-189])
     for(const [dx,dz] of [[0,0],[.24,-.24],[-.24,.24]]){
       const q=local.clone().set(x+dx,-26,z+dz);
       phys.stream(q);q.y=phys.surface(q.x,q.y,q.z);
       const loc=world.locate(q,.62),rest=world.restore(loc);
       points.push([q.toArray(),loc,!!rest,rest?.toArray(),phys.canStand(q)]);
     }
   const checks=[[-106,-26,-198.85],[-88,-27.2,-193],[-84,-27,-177],[-84,-30,-175],
    [-84,-30,-180],[-76,-29.4,-175],[-68,-29.3,-182],[-143,-31.3,-168]];
   const wet=checks.map(v=>{const q=local.clone().set(...v), loc=world.locate(q,.18);
    return {v,field:waters.sample(q,1.7),loc,rest:world.restore(loc)?.toArray(),free:phys.canStand(q,true)};});
   phys.stream(local);
   return {geometry,vertices,physMesh,points,wet,pixels,stats,
    mark:stone.userData.tidePatina??null,anchors:[...world.origins].map(([k,v])=>[k,v.toArray()]),
    targets:world.markers.map(m=>[m.id,m.layer,m.at.toArray()]),
    transit:phys.carriers.filter(c=>c.line).map(c=>[c.line.id,c.station,c.line.points]),
    liveBodies:waters.plan.bodies,oldEntry:localStorage.getItem("windstars.save.2")};
  });
  assert(rec.physMesh&&rec.oldEntry==="test-real-slot-left-untouched");
  assert(rec.points.filter(x=>x[2]).length>=170);
  notes.push(rec);
 },{viewport:{width:1024,height:512},isMobile:true,hasTouch:true,deviceScaleFactor:1});
}
const [old,next]=notes;
for(const k of ["geometry","vertices","points","wet","anchors","targets","transit","liveBodies","oldEntry"])
 assert.deepEqual(old[k],next[k],k);
assert.equal(old.pixels.find(x=>x.pixel[0]===498&&x.pixel[1]===146)?.weight,0);
assert(next.pixels.find(x=>x.pixel[0]===498&&x.pixel[1]===146)?.weight>.65,"user's far blue wall wasn't filled");
assert(next.mark?.faces>90&&next.mark?.faces<5800);
if(out)writeFileSync(out,JSON.stringify(notes.map(({points,wet,anchors,targets,transit,liveBodies,...x})=>({...x,
 points:points.length,oldLegal:points.filter(x=>x[2]).length,waterAndSupports:wet.length,anchors:anchors.length,targets:targets.length,transit:transit.length})),null,2)+"\n");
console.log("PASS exact B14 visible old faces now finished; same physical shell / mesh / floors / route / wet envelope / slots",JSON.stringify({
 vertices:next.vertices,legal:next.points.filter(x=>x[2]).length,probes:next.points.length,water:next.wet.length,
 draws:[old.stats.calls,next.stats.calls],painted:next.mark,pixels:next.pixels
}));
