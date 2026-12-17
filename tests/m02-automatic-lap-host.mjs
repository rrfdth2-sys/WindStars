import assert from "node:assert/strict";
import {createServer} from "vite";
const vite=await createServer({configFile:false,logLevel:"error",server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]}});
const {automaticLapHost}=await vite.ssrLoadModule("/src/cartography/m02-automatic-lap-host.ts");
await vite.close();
const route="e".repeat(64),vehicle="m02.meadow-jade.loaded.cart",pin={route,vehicle,originM:5.03,finishM:699.7181850567462};
const origin={hostTick:1,route,vehicle,controllerRevision:1,seat:true,dry:true,s:pin.originM,v:0,braking:true,atDestination:false,atOrigin:true,lift:"rail",turnout:"before",blocker:null};
const setup=({lift=true,west=true}={})=>{
 let n=0,m=0,c=0,t=1,clear=false;
 const h=automaticLapHost(pin,{requestLift(){n++;return lift},requestWest(){m++;return west},recheckWestStop(){c++;return clear}});
 const go=(patch={})=>h.tick({...origin,atOrigin:false,hostTick:++t,...patch});
 return {h,go,tally:()=>[n,m,c],release:()=>{clear=true;}};
};
const testReady={s:79.41288552822172,lift:"ready"};
const testTravel={s:testReady.s,lift:"travel"};
const testSwitch={s:201.69381,turnout:"stopped-at-main",blocker:"s43.stop-select"};
const testWest={s:testSwitch.s,turnout:"west-verified",blocker:"s43.stop-select"};
{
 const {h,go,tally,release}=setup();assert(h.start(origin));
 assert.equal(go({s:10,v:1}),1);assert.equal(go(testReady),0);assert.equal(go(testReady),0);
 assert.deepEqual(tally(),[1,0,0]);assert.equal(go(testTravel),0);
 assert.equal(go({s:90}),1);assert.equal(go(testSwitch),0);assert.equal(go(testSwitch),0);
 assert.equal(go(testWest),0);release();assert.equal(go(testWest),1);
 assert.equal(go({s:400,turnout:"west-verified"}),1);
 assert.equal(go({s:pin.finishM,turnout:"west-verified",atDestination:true}),0);
 assert.equal(h.view().status,"finished");assert.deepEqual(tally(),[1,1,2]);
 assert(!h.start(origin));
}
for(const patch of [{dry:false},{seat:false},{controllerRevision:2},{route:"f".repeat(64)},{vehicle:"other"},{blocker:"m02.visible.obstruction"}]){
 const {h,go,tally}=setup();assert(h.start(origin));assert.equal(go({s:10,...patch}),0);
 assert.deepEqual(tally(),[0,0,0]);assert.equal(h.view().status,"hold");
}
{
 const {h,go}=setup({lift:false});assert(h.start(origin));assert.equal(go(testReady),0);assert.equal(h.view().adapterFault,"lift refused native request");
}
{
 const {h,go}=setup({west:false});assert(h.start(origin));go(testReady);go(testTravel);assert.equal(go(testSwitch),0);assert.equal(h.view().adapterFault,"turnout refused native request");
}
{
 const {h,go}=setup();assert(!h.start({...origin,atOrigin:false}));assert(h.start(origin));
 assert.equal(go({...testSwitch}),0);assert.equal(h.view().adapterFault,"lift custody not observed before switch");
}
{
 const {h,go}=setup();assert(h.start(origin));go(testReady);
 for(let i=0;i<121;i++)assert.equal(go(testReady),0);
 assert.match(h.view().adapterFault,/did not acquire/);
}
{
 const {h,go}=setup();assert(h.start(origin));assert.equal(go({s:10}),1);h.cancel();assert.equal(go({s:20}),0);assert.equal(h.view().adapterFault,"manual takeover");
}
console.log("15 isolated physical-command adapter scenarios passed; hosts and physical integration not tested.");
