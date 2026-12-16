import assert from "node:assert/strict";
import {createServer} from "vite";
import {fileURLToPath} from "node:url";
const wasmModule=fileURLToPath(import.meta.resolve("@dimforge/rapier3d-compat/rapier.es.js"));
const srv=await createServer({resolve:{alias:[{find:/^@dimforge\/rapier3d-compat$/,replacement:wasmModule}]},configFile:false,appType:"custom",logLevel:"error",server:{middlewareMode:true,hmr:false,watch:null}});
try{
 const m=await srv.ssrLoadModule("/tests/m02-lift-pin-native.ts"),r=await m.proof();
 console.log(JSON.stringify(r,null,2));
 assert.equal(r.finish.length,2);
 assert.equal(r.dock.length,2);
 if(process.env.WS_EXPECT_PREMATURE_PINS==="1"){
  assert.equal(r.movingPin.length,2,"reproduce both actual premature pin extensions");
 }else{
  assert.equal(r.movingPin.length,0,"both pins must remain retracted on every physical movement frame");
  assert.equal(r.firstActualPin.length,2,"both real pins extend after arriving");
  for(let i=0;i<2;i++){
   assert.equal(r.finish[i].traction,null);
   assert.equal(r.firstActualPin[i].modelDeltaM,0);
   assert(Math.abs(r.firstActualPin[i].physicalDeltaM)<1e-8);
   assert(r.firstActualPin[i].tick>r.finish[i].tick);
   assert(r.dock[i].pinAligned[i===0?1:0]);
   assert(r.dock[i].tick>r.firstActualPin[i].tick);
  }
 }
}finally{await srv.close();}
