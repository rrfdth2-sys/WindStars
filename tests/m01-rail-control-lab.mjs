import assert from "node:assert/strict";
import {restoreRail,topology} from "../studio/forge/m01-rail-control-lab.mjs";

const clear={trackOccupied:false,boardingThresholdClear:true,leverReachable:true,switchOccupied:false,
 liftDocked:true,transferClear:true,liftGateLocked:true,highDocked:true};
const same=(a,b)=>assert.deepEqual(a,b);
const hold=(c,io)=>{const before=c.view();assert.equal(c.tick(io),"held");same(c.view(),before)};
const advanceUntil=(c,p,io=clear)=>{
 let count=0;
 while(!p(c.view())&&count++<128) c.tick(io);
 assert(p(c.view()),"state failed to arrive");
 return count;
};
const a=restoreRail(null);
assert.equal(a.depart({}),false);
assert.equal(a.depart({...clear,boardingThresholdClear:false}),false);
assert.equal(a.select("siding",{...clear,leverReachable:false}),false);
assert.equal(a.select("siding",{...clear,switchOccupied:true}),false);
assert.equal(a.select("main",clear),true);
assert(a.depart(clear));
const n=advanceUntil(a,v=>v.stage==="junction");
assert.equal(a.view().exitAllowed,false);
assert.equal(a.select("siding",clear),false);
hold(a,{...clear,trackOccupied:true});
hold(a,{});
const approach=advanceUntil(a,v=>v.stage==="main"&&v.phase===20);
hold(a,{...clear,liftDocked:false});
hold(a,{...clear,liftGateLocked:false});
hold(a,{...clear,transferClear:false});
assert.equal(a.view().liftReserved,false);
a.tick(clear);
assert.equal(a.view().liftReserved,true);
assert.equal(a.view().stage,"lift");
hold(a,{...clear,liftGateLocked:false});
hold(a,{...clear,transferClear:false});
same(a.restoreMarker(),{schema:"windstars.lab.rail-park.1",station:"low"});
const motion=advanceUntil(a,v=>v.stage==="lift"&&v.phase===30);
hold(a,{...clear,highDocked:false});
assert.equal(a.view().exitAllowed,false);
assert.equal(a.tick(clear),"arrived");
assert.equal(a.view().exitAllowed,true);
assert.equal(a.view().liftReserved,false);
assert.equal(a.view().safeBerth,"trial.rail.high.safe");
const restored=restoreRail(JSON.parse(JSON.stringify(a.restoreMarker())));
same(restored.restoreMarker(),a.restoreMarker());
assert.equal(restored.view().safeBerth,a.view().safeBerth);
assert.equal(restored.view().stage,"parked");
assert.equal(restored.view().liftReserved,false);
assert.equal(restored.depart(clear),false); // No invented reverse route
for(const bad of [null,{}, {schema:"windstars.lab.rail-park.1",station:"lift"},{schema:"user.save",station:"high"}]){
 const fall=restoreRail(bad);assert.equal(fall.view().station,"low");assert.equal(fall.view().safeBerth,"trial.rail.low.safe");
 same(restoreRail(fall.restoreMarker()).restoreMarker(),fall.restoreMarker());
}
const s=restoreRail(null);
assert(s.select("siding",clear));assert(s.depart(clear));
const siding=advanceUntil(s,v=>v.station==="siding", {...clear,liftDocked:false,liftGateLocked:false,highDocked:false});
assert.equal(s.view().safeBerth,"trial.rail.siding.safe");assert.equal(s.view().liftReserved,false);
same(restoreRail(s.restoreMarker()).restoreMarker(),s.restoreMarker());
console.log(JSON.stringify({topology,mainTicks:{entranceToSwitch:n,switchToTransferQueue:approach,lockedLift:motion},sidingTicks:siding,
 accepted:["auto dispatch","guarded manual turnout","mutual exclusion with occupied corridor","lift dwell and interlock","idempotent parked checkpoint","unknown or unsafe checkpoint fallback"],
 notRun:["Rapier vehicle/sweeps","player collision and boarding","survey and grades/curvature/stopping","Train Kit origin file/license metadata/hash/geometry","lift pose/collider contract","real save IO and reverse service"]}));
