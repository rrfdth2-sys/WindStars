// Reproduce the observed integration failure, not field geometry acceptance.
import assert from "node:assert/strict";
import {createLoadedRailLift} from "../src/cartography/rail-lift.ts";
const c={id:"field",measuredRiseM:19.73,deckLengthM:5.55,deckWidthM:2.5,sweptHeadroomM:2.80,
 maxSpeedMps:1.2,accelerationMps2:.65,emergencyDecelMps2:1.05};
function run(stationaryOnly){
 const a=createLoadedRailLift(c);let tick=0;
 function one(){
  const v=a.view(),offsets=[Math.abs(v.y),Math.abs(v.y-c.measuredRiseM)],aligned=offsets.map(d=>d<.012);
  const sides=["low","high"],gates=sides.map(s=>v.gateCommand===s),pins=sides.map((s,i)=>v.berthLockCommand===s&&aligned[i]);
  const docking=v.phase==="dock"?v.side:v.phase==="landing"?v.goal:null;
  const authority=offsets.every((d,i)=>(stationaryOnly?docking===sides[i]:aligned[i])?d<.009:true);
  a.step(1/60,{tick:++tick,power:true,authority,clear:true,gateClosed:gates.map(g=>!g),gateOpen:gates,
    berthLock:pins,boltsClear:!pins.some(Boolean),aligned,
    cart:{id:"same-cart",fullyOnDeck:true,riderOnCart:true,brakeHeld:true,chockLocked:v.chockCommand,chockClear:!v.chockCommand,vx:0}});
  return a.view();
 }
 one();assert(a.request("high","same-cart",tick));
 for(let i=0;i<1500;i++){
   const q=one();
   if(q.phase==="fault"||q.side==="high")return q;
   assert.equal(q.traction,null,"not a landing while moving");
 }
 throw Error("fixture failed to settle");
}
const old=run(false),fixed=run(true);
assert.equal(old.phase,"fault");assert.equal(old.traction,null);
assert.equal(old.y,.014638888888888887,"exact game fault height");
assert.equal(fixed.phase,"dock");assert.equal(fixed.y,19.73);assert.equal(fixed.traction?.landing,"high");
console.log(JSON.stringify({scope:"L1 rule reproduction only",unscoped:{phase:old.phase,y:old.y,traction:old.traction},
 stationaryOnly:{phase:fixed.phase,y:fixed.y,traction:fixed.traction.landing}}));
