import assert from "node:assert/strict";
import {loadForge} from "../tools/forge-loader.mjs";
const {ridgeNetwork:n}=await loadForge("/src/cartography/rail-network-recipe.ts");
const {createRailNetworkCart}=await loadForge("/src/cartography/rail-network.ts");
const {rotaryBed}=await loadForge("/src/cartography/rail-rotary.ts");
const cart=createRailNetworkCart((a,b)=>({freeM:b-a,blockerId:null})),dt=1/60;
const norm=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const delta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const run=(f,op="power",cap=12000)=>{
 for(let i=0;i<cap;i++){
  cart.input(op);cart.step(dt);
  if(f(cart.state(),cart.view()))return cart.state();
 }
 throw Error("did not reach protected state "+JSON.stringify(cart.state()));
};
assert(!cart.operate("turn-right",true));
run(s=>s.phase==="rotaryReady");
const ingress=cart.at(1).position,offset=Math.hypot(ingress[0]-n.hub.center[0],ingress[2]-n.hub.center[2]);
const turns=[];
for(const [op,role,port,sign] of [["turn-right","out","east-loop",1],["turn-right","in","north-in",1],
 ["turn-left","out","east-loop",-1],["turn-left","out","west-return",-1],["turn-right","out","east-loop",1]]){
 const old=cart.state().hub.yaw;
 assert(cart.operate(op,true));assert(!cart.operate(op,true));assert(!cart.input("power"));
 let last=cart.at(1).position,maxStep=0;
 const r=run(s=>{
  const p=cart.at(1).position;
  assert(Math.abs(Math.hypot(p[0]-n.hub.center[0],p[2]-n.hub.center[2])-offset)<.000001);
  maxStep=Math.max(maxStep,norm(last,p));last=p;
  if(s.phase==="rotaryBusy")assert(!s.hub.gateOpen);
  return s.phase==="rotaryDocked";
 },"brake");
 assert(r.hub.held&&r.hub.aligned===port&&r.hub.alignedRole===role&&r.hub.gateOpen===(role==="out"));
 assert(delta(old,r.hub.yaw)*sign>0&&maxStep<.004&&r.hub.gapM<.000001&&cart.view().v===0);
 if(role==="in")assert(!cart.input("power")&&cart.state().phase==="rotaryDocked");
 turns.push({from:old,to:r.hub.yaw,ordinal:r.hub.ordinal,port,role,maxStep});
}
const release=cart.at(1).position;
assert(cart.input("power"));
assert(norm(cart.at(1).position,release)<.000001);
run((_,v)=>v.v>.4&&v.s>1.45);
assert(!cart.operate("turn-right",true)); // moving
run((_,v)=>v.v===0,"brake");
const still=cart.at(1).position;
assert(cart.operate("turn-right",true)); // inside plate even after short roll
run(s=>s.phase==="rotaryDocked","brake");
assert(norm(cart.at(1).position,still)>.01); // orbit at actual offset, not a snap to center
assert(cart.operate("turn-left",true));run(s=>s.phase==="rotaryDocked","brake");
assert(norm(cart.at(1).position,still)<.0015);
assert(cart.input("power"));
run((_,v)=>v.s>5.6);
run((_,v)=>v.v===0,"brake");
assert(!cart.operate("turn-right",true)); // partly outside plate, stopped
assert(!cart.state().options.some(o=>o.id==="turn-right"));
const alt=rotaryBed(n.hub,"west-in");
assert(!alt.begin("east-loop",{m:3.40,v:0,contained:true,fromOutgoing:true},1));
console.log(JSON.stringify({schema:"windstars.rail.qa8.rotary-fixture.v1",turns,offset,
 checks:["moving refused","mid-turn repeated click refused","in-only exit refused","press-to-release exact same pose",
 "off-center fully within deck captured without snap","partly off tray cannot recapture"],scope:"fixed-step contract only"}));
