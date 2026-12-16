import assert from "node:assert/strict";
import {readFileSync as read} from "node:fs";
import {createHash} from "node:crypto";
import {createServer} from "vite";
import {createRequire} from "node:module";
import {dirname,join} from "node:path";
import {Scene,Vector3} from "three";
const [input,field]=process.argv.slice(2).map(p=>read(p));
assert.equal(createHash("sha256").update(field).digest("hex"),"5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4");
const es=join(dirname(createRequire(import.meta.url).resolve("@dimforge/rapier3d-compat")),"rapier.es.js");
const districts=JSON.parse(field);
globalThis.location={search:"?studio=2"};
globalThis.sessionStorage={getItem:()=>JSON.stringify({districts,id:"creekwind",start:districts.find(p=>p.id==="creekwind").start})};
const vite=await createServer({configFile:false,logLevel:"error",resolve:{alias:{"@dimforge/rapier3d-compat":es}},
 server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]},
 define:{__WS_PRIVATE_CREEK__:"false",__WS_PRIVATE_FACADES__:"false"}});
try {
 const R=(await vite.ssrLoadModule(es)).default;await R.init();
 const {height}=await vite.ssrLoadModule("/src/land.ts");
 const {prepareUnifiedReturn,mountUnifiedReturnClosed}=await vite.ssrLoadModule("/src/cartography/m02-return-unified-closed.ts");
 const bytes=input.buffer.slice(input.byteOffset,input.byteOffset+input.byteLength);
 await assert.rejects(()=>prepareUnifiedReturn(bytes.slice(0,bytes.byteLength-1),height),/wrong isolated/);
 const source=await prepareUnifiedReturn(bytes,height),world=new R.World({x:0,y:-9.81,z:0}),scene=new Scene();
 const receipt=mountUnifiedReturnClosed(scene,world,source);
 console.log(JSON.stringify({...receipt,cuts:{geometryBoundToWorld:source.cuts.cells,maxY:source.cuts.maxY,applied:false}},null,2));
 assert.equal(receipt.physicalObjects,6441);assert.equal(receipt.heldFixtures.length,22);assert.equal(receipt.seams.length,29);
 assert(receipt.seams.every(q=>q.proved&&q.negativeWhenMissingMate),"physically distinct closed seams must have both native owners");
 assert.equal(receipt.authorized,false);
 if(process.env.WS_RETURN_DENSE==="1"){
   const u=receipt.metres,steps=Math.ceil(u/.173);let samples=0,maxM=0;
   const holds=[];
   for(let i=0;i<=steps;i++){
     const m=i*u/steps,q=receipt.witnessReturningWheels(m);
     samples+=q.samples;maxM=Math.max(q.maxM,maxM);
     if(!q.ready)holds.push({carM:m,...q});
   }
   console.log(JSON.stringify({phase:"first native complete running-head survey; no motion and no cap changes",steps,samples,maxM,holds},null,2));
   assert.equal(holds.length,0,"preserve first unsupported native axle");
 }
 if(process.env.WS_RETURN_SHELL==="1"){
   const {compileFixedRailLane}=await vite.ssrLoadModule("/src/cartography/rail-line.ts");
   const {railFrame}=await vite.ssrLoadModule("/src/cartography/rail-volume.ts");
   const lane=compileFixedRailLane("main",source.compiled.flatMap(q=>q.run.edges),.16,6,0);
   const top=2.56,bottom=.44-.14/2-.018,shape=new R.Cuboid(1.70,(top-bottom)/2,1.145);
   // Identical 2.29m clearance width. All original solid caps remain in
   // world. The diagnostic classifier distinguishes a planned visible
   // cap from a roof/wall/rail that must never be hidden in production.
   const caps=new Set(receipt.heldFixtures),stops=new Map(),obstacles=new Map();
   const steps=Math.ceil(lane.lengthM/.173),pos=f=>new Vector3(0,(top+bottom)/2,0).applyQuaternion(f.q).add(f.p);
   for(let j=0;j<=steps;j++){
     const m=j*lane.lengthM/steps,f=railFrame(lane.at(m));
     world.intersectionsWithShape(pos(f),f.q,shape,c=>{
      const id=receipt.name(c)??"UNOWNED";
      const pool=caps.has(id)?stops:obstacles,q=pool.get(id)??{id,count:0,firstM:m,xyz:f.p.toArray()};
      q.count++;pool.set(id,q);return true;
     });
   }
   console.log(JSON.stringify({phase:"isolated native full-shell overlap classification, no cap removal",steps,
    exactCaps:[...stops.values()],firstUnexpected:[...obstacles.values()].slice(0,12),unexpectedCount:obstacles.size},null,2));
 }
 world.free();
} finally {await vite.close();}
