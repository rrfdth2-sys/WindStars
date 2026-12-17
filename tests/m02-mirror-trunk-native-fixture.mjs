// Native fit and missing steel negative, no actual rider.
import assert from "node:assert/strict";
import {createServer} from "vite";
import {createRequire} from "node:module";
import {dirname,join} from "node:path";
import {readFileSync} from "node:fs";
const es=join(dirname(createRequire(import.meta.url).resolve("@dimforge/rapier3d-compat")),"rapier.es.js");
const v=await createServer({configFile:false,server:{middlewareMode:true,hmr:false},resolve:{alias:{"@dimforge/rapier3d-compat":es}},optimizeDeps:{noDiscovery:true,include:[]},define:{'import.meta.env.VITE_WS_U01_JADE_BANK_NEXT':'"1"','import.meta.env.VITE_WS_U01_JADE_BANK_WITHHOLD':JSON.stringify(process.env.WITHHELD??"")}});
try{
 const R=(await v.ssrLoadModule(es)).default;await R.init();
 const T=await import("three");
 const {compileFixedRailLane}=await v.ssrLoadModule("/src/cartography/rail-line.ts");
 const {mountRailTrack}=await v.ssrLoadModule("/src/cartography/rail-fixed-track.ts");
 const {mountMirrorTrunkPocket}=await v.ssrLoadModule("/src/cartography/m02-mirror-trunk-pocket.ts");
 const x=JSON.parse(readFileSync(new URL("../studio/examples/m02/mirror-lake.route.json",import.meta.url))).map.runs[0];
 const rail=compileFixedRailLane("main",x.edges,x.maxGrade,x.minRadiusM,0);
 const world=new R.World({x:0,y:-9.81,z:0}),scene=new T.Scene(),parts=[];
 mountRailTrack({id:x.id,gaugeM:1.06,routes:{main:rail,siding:rail}},[],()=>false,true,null,q=>parts.push(q),scene);
 const r=mountMirrorTrunkPocket(scene,world,rail,parts);
 const pass=r.proof();
 assert(pass.proved&&pass.checks===16);
 assert.equal(r.s,rail.lengthM);
 assert.deepEqual(r.lane.at(r.s).position,rail.at(rail.lengthM).position);
 assert(Math.abs(r.lane.lengthM-r.s-11.2)<1e-9);
 world.removeCollider(r.after[0],false);world.updateSceneQueries();
 assert.equal(r.proof().proved,false);
 console.log(JSON.stringify({scope:"native old geometry and mounted real new rails; production rider NOT RUN",joint:pass,
   missingRailRejected:true,bufferValid:r.buffer.isValid(),oldArcM:r.s,newArcM:r.lane.lengthM-r.s}));
 world.free();
}finally{await v.close();}
