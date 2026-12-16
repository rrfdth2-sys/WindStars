import assert from "node:assert/strict";
import {createServer} from "vite";
const server=await createServer({configFile:false,appType:"custom",logLevel:"error",
  server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}});
try {
 const {makeS43ScopedRoute}=await server.ssrLoadModule("/src/cartography/m02-s43-scoped-route.ts");
 const fail=(fn)=>assert.throws(fn);
 let nativeThrows=0,mainCalls=0,westCalls=0;
 const row=(local,west)=>({position:[west?10+local:local,0,west?Math.min(local*.1,.3):0],tangent:[1,0,0],ratio:1});
 const main={lengthM:100,at:s=>row(s,false)},west={lengthM:8,at:s=>row(s,true)};
 let q={tick:1,vehicleId:"one",cartM:8.20,speedMps:0,brakeHeld:true,occupied:false,seated:"main",locked:"main",moving:false,railProved:true};
 const tick=(attrs)=>q={...q,...attrs,tick:q.tick+1};
 const pass=(a,b)=>({freeM:Math.abs(b-a),blockerId:null});
 const props={vehicleId:"one",stock:main,west,joinM:10,testEndM:17,carrierEndM:5,observer:()=>q,
   nativeThrow:()=>{nativeThrows++;return true;},stockProbe:(a,b)=>{mainCalls++;return pass(a,b);},westProbe:(a,b)=>{westCalls++;return pass(a,b);}};
 fail(()=>makeS43ScopedRoute({...props,testEndM:14}));
 fail(()=>makeS43ScopedRoute({...props,west:main}));
 const adapter=makeS43ScopedRoute(props);
 assert.equal(adapter.safeProbe(2,3,"main").blockerId,null);
 assert.equal(mainCalls,1);
 const state=()=>adapter.view(),ask=(b)=>adapter.command(b),probe=(a,b)=>adapter.safeProbe(a,b,"main");
 tick({speedMps:.01});assert(!ask("west"));
 tick({speedMps:0,brakeHeld:false});assert(!ask("west"));
 tick({brakeHeld:true,occupied:true});assert(!ask("west"));
 tick({occupied:false,vehicleId:"other"});assert(!ask("west"));assert.equal(probe(8,10).freeM,0);
 tick({vehicleId:"one",cartM:7.1});assert(!ask("west"));
 tick({cartM:8.20});assert(ask("west"));assert.equal(nativeThrows,1);
 assert.equal(state().selected,"main");assert.equal(state().pending,"west");
 assert.equal(probe(8.2,10).blockerId,"s43.native-pin-or-support");
 tick({seated:"west",locked:null,moving:false});assert(probe(8.2,10).blockerId);
 tick({locked:"main"});assert(probe(8.2,10).blockerId);
 tick({locked:"west",moving:true});assert(probe(8.2,10).blockerId);
 tick({moving:false,railProved:false});assert(probe(8.2,10).blockerId);
 tick({railProved:true});assert.equal(probe(8.2,10.5).blockerId,null);
 assert.equal(state().selected,"west");assert.equal(westCalls,1);
 assert.equal(adapter.routeAt(11).position[2],.1);
 assert.equal(adapter.limitFor(11,100),17);
 assert.equal(adapter.speedCapFor(3.10),1.15);
 assert(!adapter.mayExit(17)&&adapter.mayExit(9));
 assert.equal(probe(16,18).freeM,1);
 assert.equal(probe(17,18).freeM,0);
 tick({cartM:8.31});assert.equal(probe(8.31,9).blockerId,null);assert(state().owned);
 tick({cartM:12,occupied:true});assert(!ask("main"));
 assert.equal(probe(12,12.1).blockerId,null);
 tick({locked:null});assert.equal(probe(12,12.1).freeM,0);
 assert.equal(adapter.routeAt(11).position[2],.1,"never jerk a occupied cart into the stock path");
 tick({locked:"west",occupied:false,cartM:16.1});assert.equal(probe(16.1,16.2).blockerId,null);assert(state().owned);
 tick({cartM:16.8});assert.equal(probe(16.8,16.9).blockerId,null);assert(!state().owned);
 assert(!ask("main"),"never switch from the occupied-side/closed end");
 tick({cartM:8.20});assert.equal(probe(8.2,8.1).blockerId,null);assert(ask("main"));assert.equal(nativeThrows,2);
 tick({locked:"main",seated:"main"});assert.equal(probe(8.2,10.1).blockerId,null);assert.equal(state().selected,"main");
 q={...q,locked:"west"};assert(probe(8,10).blockerId);
 q={...q,locked:"main"};assert(probe(8,10).blockerId,"same contradictory tick stays poisoned");
 tick({});assert.equal(probe(8,10).blockerId,null);
 assert.deepEqual([state().canPublishNavigation,state().canPersist],[false,false]);
 const second=makeS43ScopedRoute(props);
 tick({cartM:10,occupied:true});assert.equal(second.safeProbe(10,11,"main").blockerId,"s43.unowned-occupancy");
 assert.equal(second.view().selected,"main","fresh candidate never restores a previous rail selector");
 console.log(JSON.stringify({status:"PASS bounded route contract",nativeThrows,mainCalls,westCalls,
  fixtureOnly:"mocks for observer authority; native physical evidence is a separate prior receipt",
  runtimeImport:false,productionWeb:"NOT RUN",registeredEdges:[],signing:"NOT RUN"}));
}finally{await server.close();}
