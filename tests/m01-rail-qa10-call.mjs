import assert from "node:assert/strict";
import {loadForge} from "../tools/forge-loader.mjs";
const {ridgeNetwork:n}=await loadForge("/src/cartography/rail-network-recipe.ts");
const {createRailNetworkCart}=await loadForge("/src/cartography/rail-network.ts");
const dt=1/60;
let block=false,casts=0,obstacle=39.36;
const cart=createRailNetworkCart((a,b,r)=>{
 if(block&&r===n.paths.outbound&&b>obstacle&&b>a){
  casts++;return {freeM:Math.max(0,obstacle-a),blockerId:"fixture.real.approach.obstruction"};
 }
 return {freeM:Math.abs(b-a),blockerId:null};
},n);
function run(order,done,max=24000){
 for(let i=0;i<max;i++){
  cart.input(order());cart.step(dt);
  if(done(cart.state(),cart.view()))return i;
 }
 throw Error("no departure or arrival: "+JSON.stringify([cart.state(),cart.view()]));
}
const auto=()=>cart.updateAuto(true)==="drive"?"power":"brake";
const destination=d=>assert(cart.destination(d,true));
const home=()=>{
 const y=cart.at(1).position;
 assert.equal(y[0],3);
 assert(cart.operate("outbound",true));
};
destination("arrival");run(auto,s=>s.arrived==="arrival");
assert(cart.operate("closure",true));run(()=>"power",s=>s.arrived==="home");
home();
assert(!cart.operate("call-hub",true),"too far from the real entrance");
run(()=>"power",(_s,v)=>v.s>35&&v.v>.5);
assert(!cart.operate("call-hub",true),"moving caller denied");
run(()=>"power",(_s,v)=>v.v===0&&v.s>37);
assert(cart.state().options.some(x=>x.id==="call-hub"));
assert(!cart.operate("call-hub",false),"no request from outside the cab control");
obstacle=cart.view().s+.04;block=true;
assert(!cart.operate("call-hub",true),"swept obstacle on the approach prevents unlocking");
assert(cart.state().hub.locked&&cart.state().hub.aligned==="west-return");
block=false;
assert(cart.operate("call-hub",true));
const origin=cart.at(1).position;
assert(!cart.operate("call-hub",true),"duplicate empty motion refused");
assert(!cart.input("power")&&!cart.input("reverse"),"motion controls cannot enter a moving deck");
let emptySamples=0,changed=false,start=cart.state().hub.yaw;
run(()=>"brake",(s,v)=>{
 if(s.phase==="rotaryCall"){
  emptySamples++;assert(!s.hub.held&&!s.hub.gateOpen&&v.v===0&&!cart.onDeck());
  assert.deepEqual(cart.at(1).position,origin);
  changed||=Math.abs(s.hub.yaw-start)>.1;
 }
 return s.phase==="road"&&s.hub.locked&&s.hub.aligned==="west-in";
});
assert(emptySamples>30&&changed);
assert(!cart.operate("call-hub",true),"already aligned refuses unnecessary course changes");
run(()=>"power",s=>s.phase==="rotaryReady");
assert(!cart.operate("call-hub",true),"occupied capture is not an empty call");
assert(cart.operate("return",true));run(()=>"power",s=>s.arrived==="arrival");
assert(cart.operate("closure",true));run(()=>"power",s=>s.arrived==="home");home();
destination("ridge");
let autoSamples=0,autoOrigin;
run(auto,(s,v)=>{
 if(s.phase==="rotaryCall"){
  autoOrigin??=cart.at(1).position;
  autoSamples++;
  assert.deepEqual(cart.at(1).position,autoOrigin);
  assert(v.v===0&&!s.hub.held&&!s.hub.gateOpen&&s.target==="ridge");
 }
 return s.arrived==="ridge";
});
assert(autoSamples>30&&autoOrigin);
console.log(JSON.stringify({schema:"windstars.m01.qa10-call.fixture.v1",positive:{manual:emptySamples,auto:autoSamples,autoStop:cart.state().arrived,
  stationaryDuringBoth:true,roleChecked:true,arrivalY:cart.at(1).position[1]},negative:{tooFar:true,moving:true,unseated:true,blocked:true,
  duplicate:true,alreadyAligned:true,occupied:true,tractionLocked:true,actualObstacleQueries:casts},scope:"Fixed exact Forge route plus controlled solid observations, not signed AppAssets/Android."}));
