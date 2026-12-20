import assert from "node:assert/strict";
import {createServer} from "vite";
const vite=await createServer({configFile:false,logLevel:"error",server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]}});
try{
 const {automaticLapIntent}=await vite.ssrLoadModule("/src/cartography/m02-automatic-lap-intent.ts");
 const route="e".repeat(64),vehicle="m02.meadow-jade.loaded.cart";
 const pin={route,vehicle,originM:5.03,finishM:699.7170880156678};
 const q={hostTick:1,route,vehicle,controllerRevision:1,seat:true,dry:true,s:pin.originM,v:0,braking:true,
   atOrigin:true,atDestination:false,lift:"rail",turnout:"before",blocker:null};
 const run=()=>{const a=automaticLapIntent(pin);assert(a.start(q));return a;};
 const a=run();
 assert.equal(a.step({...q,hostTick:2,s:20,atOrigin:false}),"TRACTION");
 assert.equal(a.step({...q,hostTick:3,s:79,lift:"wait-for-brake"}),"PARK");
 assert.equal(a.step({...q,hostTick:4,s:79,lift:"ready"}),"LIFT_REQUEST_VIA_HOST");
 assert.equal(a.step({...q,hostTick:5,s:79,lift:"travel"}),"PARK");
 assert.equal(a.step({...q,hostTick:6,s:201,turnout:"stopped-at-main",blocker:"s43.stop-select"}),"WEST_REQUEST_VIA_HOST");
 assert.equal(a.step({...q,hostTick:7,s:201,turnout:"moving"}),"PARK");
 assert.equal(a.step({...q,hostTick:8,s:201,turnout:"west-verified"}),"TRACTION");
 assert.equal(a.step({...q,hostTick:9,s:pin.finishM,atDestination:true,turnout:"west-verified"}),"PARK");
 assert.equal(a.view().status,"finished");assert.equal(a.start(q),false);assert.equal(a.view().nativeAuthority,false);
 for(const patch of [{dry:false},{route:"0".repeat(64)},{vehicle:"other"},{seat:false},{hostTick:1},{controllerRevision:2},
     {turnout:"late-or-unproved"},{lift:"fault"},{blocker:"real-tree"},{s:4}])
    assert.equal(run().step({...q,hostTick:2,...patch}),"PARK");
 const hand=run();assert.equal(hand.cancel(),"PARK");assert.equal(hand.step({...q,hostTick:2}),"PARK");
 assert(!automaticLapIntent(pin).start({...q,atOrigin:false}));
 console.log("PASS command-policy-only: actual motion/auto lap/native platform integration NOT RUN");
}finally{await vite.close();}
