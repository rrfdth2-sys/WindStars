import assert from "node:assert/strict";
import {createServer} from "vite";
const vite=await createServer({configFile:false,logLevel:"error",server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]}});
try{
 const {automaticLapHost}=await vite.ssrLoadModule("/src/cartography/m02-automatic-lap-host.ts");
 const {makeS43ScopedRoute}=await vite.ssrLoadModule("/src/cartography/m02-s43-scoped-route.ts");
 const pin={route:"a".repeat(64),vehicle:"m02.meadow-jade.loaded.cart",originM:5.03,finishM:699.7181850567462};
 const s=200.80771154560992,joinM=203.5077016863459;
 const lane=(lengthM,offset=0)=>({branch:"main",edges:[],lengthM,berthM:lengthM,at:m=>({position:[m+offset,0,0],tangent:[1,0,0],bankRad:0,edgeId:"direct-fixture"})});
 const fixture=()=>{
   let tick=1,throws=0,release=false,stage="dock",goal="main";
   let read={tick:1100,vehicleId:pin.vehicle,cartM:s,speedMps:0,brakeHeld:true,occupied:false,seated:"main",locked:"main",moving:false,railProved:true};
   const stock=lane(220),west=lane(15,joinM),probe=(a,b)=>({freeM:b-a,blockerId:null});
   const selector=makeS43ScopedRoute({vehicleId:pin.vehicle,stock,west,joinM,testEndM:218,carrierEndM:5,
    observer:()=>({...read}),nativeThrow:side=>{goal=side;stage="unlock";throws++;return true},stockProbe:probe,westProbe:probe});
   const origin={hostTick:tick,route:pin.route,vehicle:pin.vehicle,controllerRevision:1,seat:true,dry:true,s:pin.originM,v:0,braking:true,
     atDestination:false,atOrigin:true,lift:"rail",turnout:"before",blocker:null};
   const host=automaticLapHost(pin,{strictNativeWest:true,requestLift:()=>true,requestWest:()=>selector.command("west"),
      recheckWestStop:()=>release&&selector.safeProbe(s,s+.30,"main").blockerId===null});
   const go=(q)=>host.tick({...origin,hostTick:++tick,atOrigin:false,...q});
   const port=()=>{selector.refresh();const q=selector.view();return {tick:read.tick,vehicle:read.vehicleId,s:read.cartM,v:read.speedMps,braking:read.brakeHeld,occupied:read.occupied,
     stage,goal,seated:read.seated,locked:read.locked,moving:read.moving,rail:read.railProved,selected:q.selected,pending:q.pending,active:release,authorized:q.authorized,revoked:false};};
   assert(host.start(origin));
   assert.equal(go({s:79.4,lift:"ready"}),0);assert.equal(go({s:79.4,lift:"travel"}),0);assert.equal(go({s:82}),1);
   assert.equal(go({s,turnout:"stopped-at-main",blocker:"s43.stop-select",westRead:port()}),0);assert.equal(throws,1);
   assert.equal(host.view().awaitingWest,true);
   return {host,selector,throws:()=>throws,step:(name,patch={},blocker="s43.native-pin-or-support",ready=false,override={})=>{
      stage=name;release=ready;
      read={...read,tick:read.tick+1,moving:name!=="dock",seated:name==="unlock"?"main":name==="dock"?"west":null,locked:name==="dock"?"west":null,railProved:name==="dock",...patch};
      return go({s,turnout:name==="dock"?"west-verified":"moving",blocker,westRead:{...port(),...override}});
    }};
 };
 const f=fixture();
 assert.equal(f.step("unlock",{},"s43.native-observation-invalid"),0);assert(f.host.view().awaitingWest);
 assert.equal(f.step("move"),0);assert.equal(f.step("lock"),0);assert.equal(f.throws(),1);
 assert.equal(f.step("dock",{},null,true),0);assert(!f.host.view().awaitingWest);assert(f.host.view().westBrakeRefreshPending);
 assert.equal(f.step("dock",{},null,true),1);assert(f.host.view().westReady);assert(!f.host.view().westBrakeRefreshPending);
 for(const [label,apply] of [
    ["stale",f=>f.step("unlock",{},null,false,{tick:1100})],
    ["occupancy",f=>f.step("unlock",{occupied:true})],
    ["cart motion",f=>f.step("unlock",{speedMps:.01})],
    ["wrong route",f=>f.step("move",{},null,false,{goal:"main"})],
    ["foreign obstacle",f=>f.step("move",{},"m02.visible.obstruction")],
    ["lost same car",f=>f.step("unlock",{vehicleId:"foreign"})],
    ["locked but unsupported",f=>f.step("dock",{railProved:false},null,true)],
    ["locked but no barrier authority",f=>f.step("dock",{},null,false)],
    ["bad sequence",f=>{f.step("move");return f.step("unlock")}],
    ["timeout",f=>{for(let i=0;i<120;i++)f.step("unlock");return f.step("unlock")}],
    ["manual",f=>{f.host.cancel();return f.step("unlock")}],
    ["old marker not cleared by original brake",f=>{f.step("dock",{},null,true);return f.step("dock",{},"s43.stop-select",true)}],
    ["fresh west brake sample occupied",f=>{f.step("dock",{},null,true);return f.step("dock",{occupied:true},null,true)}]
 ]){
   const z=fixture();assert.equal(apply(z),0,label);assert.equal(z.host.view().status,"hold",label);assert.equal(z.throws(),1,label);
 }
 console.log("Exact production selector+automatic adapter: accepted asynchronous switch remained parked; one fresh native WEST release, 13 failure-closed interruptions.");
}finally{await vite.close();}
