/** Exact game mount against an isolated Rapier fixture. No stock world,
 * nature, rider or admission evidence: that requires production touch. */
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
 const {mountJadeBankExtension}=await v.ssrLoadModule("/src/cartography/m02-jade-bank-native-extension.ts");
 const x=JSON.parse(readFileSync(new URL("../studio/examples/m02/jade-west-return.geometry.json",import.meta.url))).map.runs[0];
 const rail=compileFixedRailLane("main",x.edges.slice().reverse().map(e=>({...e,points:e.points.slice().reverse()})),.16,6,0);
 const world=new R.World({x:0,y:-9.81,z:0}),scene=new T.Scene(),parts=[];
 mountRailTrack({id:x.id,gaugeM:1.06,routes:{main:rail,siding:rail}},[],()=>false,true,null,q=>parts.push(q),scene);
 const r=mountJadeBankExtension(world,scene,rail,parts);
 assert.equal(r.admitted,process.env.WITHHELD!=="1");
 assert.equal(r.oldTerminalRetained,!r.admitted);
 assert.equal(r.reads.length,3);
 assert(r.reads.every(x=>x.proved&&x.checks===16&&x.filledFlange===0&&x.errorM<.001));
 assert.deepEqual(r.lane.at(r.shift).position,rail.at(0).position);
 assert.deepEqual(r.lane.at(r.shift+4).position,rail.at(4).position);
 if(r.admitted){
  assert(r.stop.translation().z>215&&r.stop.translation().z<217.0);assert.equal(r.cap,3.30);
 }else{
  assert(r.stop.translation().x>136&&r.stop.translation().x<136.45,"retained old physical closure");
 }
 console.log(JSON.stringify({status:"PASS fixture only",admitted:r.admitted,nativeSeams:r.reads,stop:r.center,oldTerminalRetained:r.oldTerminalRetained}));
 world.free();
}finally{await v.close();}
