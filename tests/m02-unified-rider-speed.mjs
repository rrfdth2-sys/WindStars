import assert from "node:assert/strict";
import {createServer} from "vite";
const vite=await createServer({configFile:false,appType:"custom",logLevel:"error",server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}});
try{
 const {compileFixedRailLane}=await vite.ssrLoadModule("/src/cartography/rail-line.ts");
 const {createRailCart}=await vite.ssrLoadModule("/src/cartography/rail-cart.ts");
 const {railSpeedEnvelope,speedChoice}=await vite.ssrLoadModule("/src/cartography/m02-speed-choice.ts");
 const r=compileFixedRailLane("main",[{id:"fixed-test",points:[[0,0,0],[10,0,0],[20,0,0],[30,0,0]]}],.15,5,5);
 const line={schema:"windstars.rail.gameplay.v1",id:"rider-speed-test",gaugeM:1.06,maxGrade:.15,routes:{main:r,siding:r},homeM:2,switchM:r.lengthM};
 let desired=.55,obstacle=Infinity;
 const real=(a,b)=>a<obstacle&&b>=obstacle?{freeM:obstacle-a,blockerId:"closed-test-cap"}:{freeM:Math.abs(b-a),blockerId:null};
 const holder=createRailCart(line,real,{fixedLane:"main",speedLimitMps:1.15,endContinuous:true,reverseContinuous:true,
  localReverse:{minimum:()=>2,maxMps:.85},
  requestedSpeedMps:(s,d,maximum)=>Math.min(desired,railSpeedEnvelope(r,s,d,maximum))});
 let clock=0;
 const step=(n=400,sign=1)=>{const data=[];for(let i=0;i<n;i++){holder.step(1/60);clock++;data.push(sign*holder.view().v);}return Math.max(...data);};
 assert(holder.input("power"));
 const low=step();assert(low>=.50&&low<=.65);
 desired=5.2;const high=step();assert(high>=1.1&&high<=1.15);
 obstacle=holder.view().s+1.1;step(600);assert(holder.view().s<obstacle&&holder.view().v===0&&holder.view().blockedBy==="closed-test-cap");
 obstacle=Infinity;const stopped=holder.view().s;step(120);assert.equal(holder.view().s,stopped,"user demand alone cannot displace parked vehicle");
 assert(holder.input("brake"));assert(holder.input("reverse"));assert(holder.input("power"));
 const reverse=step(300,-1);assert(reverse>=.8&&reverse<=.85);
 holder.input("brake");step(80);
 desired=NaN;assert(holder.input("power"));step(1);assert.equal(holder.view().reason,"QUERY_FAULT");
 assert.equal(speedChoice(.04,1.15,1.15),.5);assert.equal(speedChoice(100,1.15,.7),1.15);
 console.log(JSON.stringify({status:"PASS",class:"controller-only, not Web or Android",clock,low,high,reverse,obstacleStayed:true,invalidStops:true}));
}finally{await vite.close();}
