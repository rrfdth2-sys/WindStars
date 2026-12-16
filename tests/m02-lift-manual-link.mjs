import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {bindManualLiftRequest,checkManualLiftLink} from "../src/cartography/rail-lift-manual-link.ts";
const raw=JSON.parse(readFileSync(new URL("../studio/examples/m02/meadow-jade.manual-transfer.json",import.meta.url)));
assert(checkManualLiftLink(raw));
const cartId="m02.meadow-jade.loaded.cart",tick=174;
let queued=0;
const current=()=>({nowTick:tick,geometryFingerprint:raw.geometryFingerprint,pinTimingMechanismCommit:raw.evidence.pinTimingMechanismCommit,cartId,occupiedReady:true,
 sourceRegionReady:true,receivingRegionReady:true,departure:{landing:"low",tick,liftId:raw.deviceId}});
const good={intent:"manual",from:"low",to:"high",cartId,tick};
const host=(override={},can=()=>true)=>({read:()=>({...current(),...override}),requestSameCart:(side,id,n)=>{
 assert.equal(side,"high");assert.equal(id,cartId);assert.equal(n,tick);queued++;return can();
}});
assert.equal(bindManualLiftRequest(raw,host())(good),"REJECTED");
assert.equal(bindManualLiftRequest(raw,null,true)(good),"REJECTED");
for(const q of [{intent:"auto"},{from:"high",to:"low"},{to:"low"},{tick:tick-1},{cartId:"wrong.cart"}])
 assert.equal(bindManualLiftRequest(raw,host(),true)({...good,...q}),"REJECTED");
for(const obs of [{sourceRegionReady:false},{receivingRegionReady:false},{occupiedReady:false},{departure:null},
 {departure:{...current().departure,landing:"high"}},{departure:{...current().departure,tick:tick-1}},
 {geometryFingerprint:"0".repeat(64)},{pinTimingMechanismCommit:"0".repeat(40)}])
 assert.equal(bindManualLiftRequest(raw,host(obs),true)(good),"REJECTED");
assert.equal(queued,0);
assert.equal(bindManualLiftRequest(raw,host({},()=>false),true)(good),"REJECTED","native still owns securing");
const a=bindManualLiftRequest(raw,host(),true);
assert.equal(a(good),"QUEUED_NATIVE_SECURING");assert.equal(a(good),"REJECTED");assert.equal(queued,2);
for(const patch of [{policy:"auto"},{strokeM:50},{high:{...raw.high,inwardTangent:[1,0,0]}},{high:{...raw.high,portId:raw.low.portId}}])
 assert.throws(()=>checkManualLiftLink({...raw,...patch}));
const reverse=bindManualLiftRequest(raw,{
 read:()=>({...current(),departure:{...current().departure,landing:"high"}}),
 requestSameCart:(side,id,n)=>{assert.equal(side,"low");assert.equal(id,cartId);assert.equal(n,tick);return true;}
},true);
assert.equal(reverse({...good,from:"high",to:"low"}),"QUEUED_NATIVE_SECURING");
console.log("L1 manual lift link: 21 refusal cases plus native securing dispatch in both directions; real U01 installation and automation NOT RUN");
