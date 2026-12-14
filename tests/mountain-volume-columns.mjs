import assert from "node:assert/strict";
import {readFileSync,writeFileSync} from "node:fs";
import {loadForge} from "../tools/forge-loader.mjs";
import {withBrowser,manual,ready} from "./browser.mjs";
const read=p=>JSON.parse(readFileSync(p,"utf8"));
const fixture=read("studio/examples/mountain-volume-columns-lab.json");
const entry="/studio/forge/volume-columns.ts";
const {compileVolumeColumns:compile,volumeColumnMesh:mesh}=await loadForge(entry);
const [upper,lower]=fixture.cells[0].intervals;
const column=(...intervals)=>({...fixture,cells:[{x:112,z:153,intervals}]});
assert.deepEqual(compile(column(upper)).lookup(112.5,-4,153.5),upper);
assert.equal(compile(column(upper)).faces.length,6);
assert.equal(compile(column(upper)).lookup(112.5,0,153.5),null);
assert.deepEqual(compile(column({...upper,ceiling:-2},{...upper,floor:-2})).columns,compile(column(upper)).columns);
assert.deepEqual(compile(column(upper,{...upper,floor:-4})).columns,compile(column(upper)).columns);
assert.throws(()=>compile(column(lower,{...upper,floor:-5.501})),/INSUFFICIENT_COLUMN_ROCK/);
assert.doesNotThrow(()=>compile(column(lower,{...upper,floor:-5.5})));
assert.throws(()=>compile(column(lower,{...upper,floor:-12})),/AMBIGUOUS_COLUMN_INTERVAL/);
assert.throws(()=>compile({...fixture,purpose:"production"}),/ISOLATED_COLUMN_CONTRACT_REQUIRED/);
const cooked=compile(fixture),geom=mesh(cooked.faces);
const reversed=structuredClone(fixture);reversed.cells.reverse().forEach(c=>c.intervals.reverse());
assert.deepEqual(cooked.columns,compile(reversed).columns);
assert.deepEqual(geom,mesh(compile(reversed).faces));
assert.equal(cooked.lookup(117.5,-8,154.5),null);
const solids=cooked.faces.filter(f=>f.kind==="wall"&&f.x===117&&f.z===154&&f.side==="east");
assert.deepEqual(solids.map(f=>[f.a,f.b]),[[-17,-16.5],[-12.5,-12]]);
assert(cooked.faces.some(f=>f.kind==="wall"&&f.x===117&&f.z===155&&f.side==="east"&&f.a===-17&&f.b===-12));
assert(!cooked.faces.some(f=>f.kind==="wall"&&f.x===116&&f.z===154&&f.side==="east"));
const pure={oneIntervalFaces:6,adjacentMerge:true,overlapMerge:true,ambiguousRejected:true,minGapAccepted:6.5,undersizeGapRejected:6.499,productionPurposeRejected:true,deterministic:true,
 columns:cooked.columns.length,compiledFaces:cooked.faces.length,triangles:geom.indices.length/3,eastInterface:solids.map(f=>[f.a,f.b])};
const {compiler,assertReady}=await loadForge();
const districts=assertReady(compiler()(read("studio/examples/mountain-volume-lab.json")));
await withBrowser(async page=>{
 await manual(page);
 await page.addInitScript(d=>{
  localStorage.setItem("windstars.save.2","p3-native-lab-old-slot-guard");
  sessionStorage.setItem("windstars.studio.trial.2",JSON.stringify({districts:d,id:d[0].id,start:d[0].start,hour:12,weather:0}));
 },districts);
 await page.goto("/?studio=2");await ready(page);
 const receipt=await page.evaluate(async ({fixture,entry,legacyPoint})=>{
  const {compileVolumeColumns,volumeColumnMesh}=await import(/* @vite-ignore */ entry);
  const {mesh,V}=await import("/src/art.ts");
  const {BufferGeometry,Float32BufferAttribute}=await import("/node_modules/.vite/deps/three.js");
  const {scene,phys,world}=debug;
  const cooked=compileVolumeColumns(fixture),{vertices,indices}=volumeColumnMesh(cooked.faces);
  const legacyLocation=world.locate(new V(...legacyPoint.slice(0,3)),0);
  const priorRestore=world.restore(legacyLocation)?.toArray()??null;
  const geometry=new BufferGeometry();
  geometry.setAttribute("position",new Float32BufferAttribute(vertices,3));geometry.setIndex(indices);geometry.computeVertexNormals();
  const visual=mesh(scene,geometry,0x6d6260);
  visual.name="test/isolated-volume-columns";visual.updateMatrixWorld(true);
  phys.shell(vertices,indices,0);phys.world.updateSceneQueries();
  const stations=[];
  for(const y of [-5,-17])for(const x of [113.5,115.5,117.5])for(const z of [154.5,155.5]){
   const here=new V(x,y+.02,z);
   stations.push({x,z,y,support:phys.surface(x,y,z),head:phys.ray(new V(x,y+.1,z),new V(0,1,0),8)+.1,
     stand:phys.canStand(here),labLayer:cooked.lookup(x,y+.02,z)?.layer??null,nativeLayer:world.layer(here)});
  }
  const across=(z,y)=>phys.ray(new V(117.5,y,z),new V(1,0,0),3);
  const sep=[];
  for(const x of [113.5,115.5,117.5]){
   const z=154.5,above=phys.ray(new V(x,-5+.4,z),new V(0,-1,0),20);
   const below=phys.ray(new V(x,-12-.4,z),new V(0,1,0),20);
   sep.push({x,above,below,resolverInRock:cooked.lookup(x,-8.5,z)});
  }
  const routes=[];
  for(const y of [-5,-17]){
   const p=new V(113.2,y+.02,155);phys.warp(p);
   let frames=0,maxVertical=0,stopped=true;
   for(;frames<135;frames++){
    phys.move(p,new V(2.35,-.2,0),frames/60);
    maxVertical=Math.max(maxVertical,Math.abs(p.y-y));
    if(p.y<y-.06)stopped=false;
    if(p.x>=117)break;
   }
   routes.push({y,frames,at:p.toArray(),maxVertical,stayedInLayer:stopped&&cooked.lookup(p.x,p.y,p.z)?.floor===y,grounded:phys.grounded});
  }
  return {stations,sep,physicalEast:{open:across(154.5,-15.8),lipLow:across(154.5,-16.8),lipHigh:across(154.5,-12.2),sealed:across(155.5,-15.8)},
    routes,legacyLocation,priorRestore,afterRestore:world.restore(legacyLocation)?.toArray()??null,
    oldSlotPreserved:localStorage.getItem("windstars.save.2")==="p3-native-lab-old-slot-guard",actualShellTriangles:indices.length/3};
 },{fixture,entry,legacyPoint:districts[0].start});
 const near=(a,b)=>Math.abs(a-b)<.02;
 assert(receipt.stations.length===12&&receipt.stations.every(p=>p.stand&&near(p.y,p.support)&&near(p.head,5)&&p.labLayer===(p.y===-5?"L-1":"L-2")),JSON.stringify(receipt.stations));
 assert(receipt.sep.every(p=>near(p.above,.4)&&near(p.below,.4)&&p.resolverInRock===null));
 for(const key of ["lipLow","lipHigh","sealed"])assert(near(receipt.physicalEast[key],.5));
 assert(near(receipt.physicalEast.open,1.5));
 assert(receipt.routes.every(r=>r.frames<135&&r.stayedInLayer&&r.grounded&&r.maxVertical<.04),JSON.stringify(receipt.routes));
 assert(receipt.oldSlotPreserved&&receipt.actualShellTriangles===pure.triangles);
 assert(Array.isArray(receipt.priorRestore)&&Array.isArray(receipt.afterRestore)&&receipt.priorRestore.every((x,i)=>Math.abs(x-receipt.afterRestore[i])<.0005),JSON.stringify({before:receipt.priorRestore,after:receipt.afterRestore}));
 const evidence={scope:"isolated closed dry lab; exact generated shell mounted by normal Rapier API; native game layer/save contract untouched; no network interception",pure,...receipt};
 console.log(JSON.stringify(evidence,null,2));
 if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(evidence,null,2)+"\n");
},{viewport:{width:760,height:420},isMobile:false,hasTouch:false});
