import assert from "node:assert/strict";
import {readFileSync as read} from "node:fs";
import {createHash} from "node:crypto";
import {createServer} from "vite";
import {createRequire} from "node:module";
import {dirname,join} from "node:path";
import {Scene} from "three";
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
 assert.equal(receipt.authorized,false);world.free();
} finally {await vite.close();}
