import assert from "node:assert/strict";
import {createServer} from "vite";
const vite=await createServer({configFile:false,logLevel:"error",server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]}});
try{
 const {createRailCart}=await vite.ssrLoadModule("/src/cartography/rail-cart.ts");
 const {createHoldDriver}=await vite.ssrLoadModule("/src/cartography/rail-hold.ts");
 const liveStop=200.80771154560992,lead=201.80770168634592,dt=1/60;
 const lane={branch:"main",edges:[],lengthM:700,berthM:699.7181850567462,at:s=>({position:[s,0,0],tangent:[1,0,0],bankRad:0,edgeId:"direct-production-driver-fixture"})};
 const make=()=>{
   let locked=false,genuine=false;
   const cart=createRailCart({homeM:5.03,routes:{main:lane,siding:lane},switchM:220},(a,b)=>genuine?{freeM:0,blockerId:"m02.visible.obstruction"}:
     locked||b<lead?{freeM:b-a,blockerId:null}:{freeM:Math.max(0,lead-a),blockerId:"s43.stop-select"},
     {fixedLane:"main",startM:liveStop,endContinuous:true});
   cart.step(dt);assert.equal(cart.view().blockedBy,"s43.stop-select");
   return {cart,driver:createHoldDriver(cart),locked:()=>{locked=true;},obstruct:()=>{genuine=true;}};
 };
 const old=make();old.locked();old.driver.apply(1,dt);old.cart.step(dt);
 assert.equal(old.cart.view().blockedBy,null);assert.equal(old.driver.view().label,"SAFETY");
 for(let i=0;i<120;i++){old.driver.apply(1,dt);old.cart.step(dt);}
 assert.equal(old.cart.view().s,liveStop);assert.equal(old.cart.view().v,0);assert.equal(old.cart.view().arm,"brake");
 const candidate=make();candidate.locked();
 candidate.driver.park();candidate.driver.apply(0,dt);candidate.cart.step(dt);
 assert.equal(candidate.cart.view().s,liveStop);assert.equal(candidate.cart.view().v,0);
 assert.equal(candidate.cart.view().blockedBy,null);
 for(let i=0;i<120;i++){candidate.driver.apply(1,dt);candidate.cart.step(dt);}
 assert(candidate.cart.view().s>liveStop+.3);
 const failed=make();failed.locked();failed.obstruct();failed.driver.park();failed.driver.apply(0,dt);failed.cart.step(dt);
 assert.equal(failed.cart.view().blockedBy,"m02.visible.obstruction");assert.equal(failed.cart.view().s,liveStop);
 for(let i=0;i<120;i++){failed.driver.apply(1,dt);failed.cart.step(dt);}
 assert.equal(failed.cart.view().s,liveStop);assert.equal(failed.cart.view().v,0);
 console.log("Exact live stop reproduced indefinitely with original stale-frame SAFETY latch; one real held brake query permits only genuine clearance, original unknown obstacle still blocks.");
}finally{await vite.close();}
