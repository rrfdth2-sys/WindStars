import assert from "node:assert/strict";
import {loadForge} from "../tools/forge-loader.mjs";
const {ridgeNetwork:n}=await loadForge("/src/cartography/rail-network-recipe.ts");
const {createRailNetworkCart,networkBackingCorridor,networkReverseCapMps}=await loadForge("/src/cartography/rail-network.ts");
const {createHoldDriver}=await loadForge("/src/cartography/rail-hold.ts");
const step=1/60,stages=[];
let blockAt=null,casts=0,negativeCasts=0;
const cart=createRailNetworkCart((a,b)=>{
 casts++;
 if(b<a){
  negativeCasts++;
  if(blockAt!==null&&b<blockAt)return {freeM:Math.max(0,a-blockAt),blockerId:"fixture.clear-rear-obstacle"};
 }
 return {freeM:Math.abs(b-a),blockerId:null};
});
const driver=createHoldDriver(cart);
const advance=(key,stop,limit=10000)=>{
 for(let i=0;i<limit;i++){
  driver.apply(key,step);cart.step(step);
  const v=cart.view(),state=cart.state();
  if(stop(v,state,driver.view()))return {v,state,driver:driver.view(),point:cart.at(1)};
 }
 throw Error("expected test cut point not reached "+JSON.stringify([cart.view(),cart.state(),driver.view()]));
};
const rolled=advance(1,v=>v.s>10&&v.v>1.8);
const braking=advance(-1,(v,_s,d)=>v.v>0&&d.label==="REVERSAL_BRAKE");
assert(braking.v.s>rolled.v.s);
const stopped=advance(-1,(v,_s,d)=>v.v===0&&d.label==="DWELL");
const inReverse=advance(-1,v=>v.v<-.8&&v.direction===-1);
assert(inReverse.v.s<stopped.v.s);
assert.deepEqual(rolled.point.tangent,inReverse.point.tangent);
stages.push([rolled.v.s,braking.v.v,stopped.v.s,inReverse.v.s]);
blockAt=inReverse.v.s-1.1;
const obstacle=advance(-1,v=>v.v===0&&v.blockedBy==="fixture.clear-rear-obstacle");
assert(obstacle.v.s>blockAt+.086);
blockAt=null;advance(0,v=>v.v===0&&v.blockedBy===null);
const limit=advance(-1,v=>v.s<=n.stops.home+.03&&v.v===0);
assert(limit.v.s>=n.stops.home&&negativeCasts>30);
const repeat=advance(-1,v=>v.v===0);assert(repeat.v.s===limit.v.s);
advance(0,v=>v.v===0);
assert(cart.destination("ridge",true));
const movingForward=advance(1,v=>v.v>.4&&v.direction===1);
assert(movingForward.state.target==="ridge"&&movingForward.v.s>limit.v.s);
const nearHub=advance(1,v=>v.s>n.paths.outbound.lengthM-n.hub.radiusM-.5&&v.v>.18);
driver.park();
advance(0,v=>v.v===0);
assert.equal(cart.input("reverse"),false);
const f=networkBackingCorridor;
assert.equal(f(n,"fanout",n.handoff+n.hub.radiusM),null);
assert.equal(f(n,"toLift",n.paths.toLift.berthM-.1),null);
assert.equal(f(n,"ridge",3),null);
assert.equal(f(n,"bypass",n.paths.bypass.edges.find(e=>e.id===n.merge.sharedEdge).s0),null);
assert(f(n,"bypass",41.10).min>n.paths.bypass.edges.find(e=>e.id===n.merge.sharedEdge).s0);
assert(networkReverseCapMps===1.25);
console.log(JSON.stringify({scope:"1/60 host-independent control and reversed signed sweep, production touch separately",stages,observations:{reverseCap:networkReverseCapMps,
    casts,negativeCasts,obstacleClear:obstacle.v.s-(inReverse.v.s-1.1),boundaryS:limit.v.s,autoResumeMps:movingForward.v.v,
    rearBlockedSafe:nearHub.state.id==="outbound"},mechanicalRefusals:4}));
