import assert from "node:assert/strict";
import {createLeverGate,createBenchLever} from "./m01m-lever-gate.mjs";
const state=(tick,a,{s=2.55,v=0,direction=1,turnout="main",grant=true,g={},emergency=false,obstruction=false}={})=>({
 tick,s,velocityMps:v,actual:a,emergency,obstruction,grant:grant?{tick,direction,turnout,moveGrantM:.01,targetSpeedMps:.5,stopReason:null,...g}:null});
const bench=(opts={})=>{
 const gate=createLeverGate({stations:[2.55,6.25],stationWindow:.08,settleTicks:12,travelTimeoutTicks:62,...opts}),
  lever=createBenchLever();
 let k=0;
 return {gate,lever,step(p={},stuck=false){const out=gate.step(state(k++,lever.read(),p));lever.advance(out.target,{stuck});return out;}};
};
function exchange(source){
 const x=bench(), recap={};let o;
 for(let i=0;i<15;i++){o=x.step();assert.equal(o.permit,i>=13);}
 assert(x.gate.request({source,direction:-1,turnout:"branch"}));
 for(let i=0;i<4;i++){
   o=x.step({v:.5,s:5.8});assert(!o.permit&&o.target.gearPosition===1&&o.target.turnoutPosition===0);
 }
 for(let i=0;i<11;i++){o=x.step({s:6.25});assert(!o.permit&&o.target.gearPosition===1);}
 o=x.step({s:6.25});assert.equal(o.target.gearPosition,-1);
 assert.equal(o.target.turnoutPosition,1);assert(!o.permit);
 const gear=[],turnout=[];
 for(let i=0;i<55;i++){
  const a=x.lever.read();gear.push(a.gearPosition);turnout.push(a.turnoutPosition);
  o=x.step({s:6.25,direction:-1,turnout:"branch"});
  if(o.permit){recap.reversePermitAfterTicks=i+1;break;}
 }
 assert.equal(recap.reversePermitAfterTicks,42);
 assert(gear.every((v,i)=>!i||Math.abs(v-gear[i-1])<=.05000001));
 assert(turnout.every((v,i)=>!i||Math.abs(v-turnout[i-1])<=.04000001));
 assert.equal(o.motorDirection,-1);assert.equal(x.lever.read().gearPosition,-1);
 assert.equal(x.lever.read().turnoutPosition,1);
 assert(gear.findIndex(x=>x===-1)>turnout.findIndex(x=>x===1));
 assert.equal(x.step({s:6.24,v:-.03,direction:-1,turnout:"branch",g:{stopReason:"terminal-braking"}}).permit,false);
 assert.equal(x.step({s:6.24,v:-.03,direction:-1,turnout:"branch",obstruction:true}).brake,"emergency");
 assert.equal(x.step().fault,"OBSTRUCTION");
 return {...recap,gearTravelTicks:40,turnoutTravelTicks:25,obstructionLatched:true};
}
const manual=exchange("manual"),auto=exchange("auto");assert.deepEqual(auto,manual);
const noGrant=bench();
for(let i=0;i<14;i++){
 const o=noGrant.step({grant:false});
 assert.equal(o.permit,false);assert.equal(!!o.handshake,i===13);
 if(o.handshake)assert.equal(o.handshake.observedTick,13);
}
assert(!noGrant.step({direction:-1}).permit);
assert(!noGrant.step({turnout:"branch"}).permit);
assert.equal(noGrant.step({v:.1,grant:false}).fault,"GRANT_LOST_IN_MOTION");
const stale=bench();for(let i=0;i<14;i++)stale.step();assert.equal(stale.step({g:{tick:2}}).fault,"INVALID_OR_STALE_GRANT");
const expired=bench(); for(let i=0;i<10;i++)expired.step();
assert(expired.gate.request({source:"auto",direction:-1,turnout:"branch"}));
let t;for(let i=0;i<63;i++){t=expired.step({direction:-1,turnout:"branch"},true);assert(!t.permit);}
assert.equal(t.fault,"ACTUATOR_TIMEOUT");assert.equal(t.brake,"emergency");
const invalid=bench();assert(!invalid.gate.request({source:"manual",direction:0,turnout:"main"}));
assert.equal(invalid.step().fault,"INVALID_LEVER_REQUEST");
const detent=createLeverGate({stationS:2.55,stationWindow:.08,settleTicks:12});
for(let i=0;i<14;i++)detent.step(state(i,{gearPosition:1,turnoutPosition:0,gearDetent:true,turnoutDetent:true}));
assert.equal(detent.step(state(14,{gearPosition:1,turnoutPosition:0,gearDetent:false,turnoutDetent:true})).fault,"DETENT_LOST");
const nan=createLeverGate({stationS:2.55,stationWindow:.08,settleTicks:12});
assert.equal(nan.step(state(0,{gearPosition:NaN,turnoutPosition:0,gearDetent:true,turnoutDetent:true})).fault,"INVALID_MEASURED_STATE");
assert.throws(()=>createLeverGate({stationS:2.55,stationWindow:.08,settleTicks:11}),/INVALID_GATE_CONFIG/);
assert.throws(()=>createLeverGate({stationS:2.55,stationWindow:.08,settleTicks:12,stopSpeed:.002}),/INVALID_GATE_CONFIG/);
const absent=bench();
assert.equal(absent.gate.step(null).fault,"INVALID_MEASURED_STATE");
const hard=bench();assert.equal(hard.step({emergency:true,grant:false}).brake,"emergency");
console.log(JSON.stringify({mode:"pure command/interlock + modeled actuator; no Rapier, native UI, or actual detent hardware",manual,auto,
 refused:["no grant","wrong gear grant","wrong turnout grant","grant lost while moving","stale tick","stuck actuator",
 "invalid request","detent lost","nonfinite measurement","absent measurement","11-tick or excess speed calibration"],handshakeWithoutGrantOnlyWhenConfirmed:true,emergencyWithoutGrant:true},null,2));
