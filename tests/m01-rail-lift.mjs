import assert from "node:assert/strict";
import * as T from "three";
import R from "@dimforge/rapier3d-compat/rapier.es.js";
import {loadForge} from "../tools/forge-loader.mjs";
const {createRailLift,makeRailLiftSpec,liftLimits}=await loadForge("/src/cartography/rail-lift.ts");
const {mountRailLift}=await loadForge("/src/cartography/rail-lift-view.ts");
const config={id:"trial.vertical.01",center:[14,142,-11],forward:[.6,0,-.8]};
const dt=1/60, parked={aboard:true,sM:-.023,vMps:0,clear:true};
const lift=createRailLift(config);
const spec=lift.spec;
const round=s=>Number(s.toFixed(6));
const approximate=(a,b,e=.00002)=>assert(Math.abs(a-b)<e,`${a} differs from ${b}`);
assert.equal(lift.view().phase,"low");
assert(lift.view().boardOpen);
const checks=[];
for(const [name,m] of Object.entries({far:{sM:.10},notBoarded:{aboard:false},moving:{vMps:.045},invalid:{sM:NaN},blocked:{clear:false}})){
 assert(!lift.request({...parked,...m}));assert.equal(lift.view().phase,"low");checks.push(name);
}
assert.throws(()=>lift.step(.2,parked),/fixed step/);
checks.push("bad step");
assert.throws(()=>makeRailLiftSpec({...config,forward:[.6,.01,-.8]}),/planar/);
assert.throws(()=>makeRailLiftSpec({...config,lowConnection:{...spec.lowPort,position:[14,140,-11]}}),/misaligned/);
assert.throws(()=>makeRailLiftSpec({...config,highConnection:{...spec.highPort,tangent:[-.6,0,.8]}}),/misaligned/);
assert.throws(()=>makeRailLiftSpec({...config,highConnection:{...spec.highPort,gaugeM:1.16}}),/misaligned/);
assert.doesNotThrow(()=>makeRailLiftSpec({...config,lowConnection:spec.lowPort,highConnection:spec.highPort}));
checks.push("bad gauge/port pose/heading", "exact port connection");
assert(lift.request(parked));
assert(!lift.request(parked));assert(!lift.view().releaseOpen);checks.push("reentry/early departure");
for(let n=0;n<6;n++)lift.step(dt,parked);
assert(lift.cancel());
for(let n=0;n<10;n++)lift.step(dt,parked);
assert(lift.view().boardOpen&&!lift.view().attached);
checks.push("precommit cancel");
const faulty=createRailLift(config);
assert(faulty.request(parked));
for(let n=0;n<42;n++)faulty.step(dt,parked);
assert(faulty.view().heightM>0);
faulty.step(dt,{...parked,aboard:false});
const fault=faulty.view();
assert.equal(fault.phase,"fault");
for(let n=0;n<40;n++)faulty.step(dt,parked);
assert.equal(faulty.view().heightM,fault.heightM);assert(!faulty.view().releaseOpen&&faulty.view().attached);
checks.push("occupancy loss freezes locked");

await R.init();
const world=new R.World({x:0,y:-9.81,z:0}),scene=new T.Group(),roles=new Map();
let created=0,updated=0;
const visual=mountRailLift(scene,spec,(p,s,yaw,role)=>{
 const c=world.createCollider(R.ColliderDesc.cuboid(...s.map(n=>n/2)).setTranslation(p.x,p.y,p.z)
   .setRotation({x:0,y:Math.sin(yaw/2),z:0,w:Math.cos(yaw/2)}));
 roles.set(c.handle,role);created++;
 return {setTranslation(pos){updated++;c.setTranslation(pos);}};
});
const cross=[.8,0,.6];
const beam=(x,y,z,kind,inward)=>{
 const from={x:spec.center[0]+x*spec.forward[0]+z*cross[0],y,z:spec.center[2]+x*spec.forward[2]+z*cross[2]};
 return world.castRay(new R.Ray(from,inward),12,true,undefined,undefined,undefined,undefined,c=>roles.get(c.handle)===kind);
};
const assemblySamples=[];
function checkAssembly(state){
 const a=visual.assembly();
 assert(a.contacts.length>=64&&a.contacts.every(c=>c.overlapM>.009),JSON.stringify(a.contacts.filter(c=>c.overlapM<=.009)));
 assert.equal(a.sliding.length,4);
 assert(a.sliding.every(m=>m>=-.001&&m<=.006));
 assert.equal(a.ropes.length,2);
 const maxGap=Math.max(...a.ropes.flatMap(r=>[r.cabinEyeGapM,r.cabinTangentGapM,r.counterTangentGapM,r.counterEyeGapM]));
 assert(maxGap<.000001);
 assert(a.ropes.every(r=>r.grooveGapM>=-.005&&r.grooveGapM<=.001));
 assemblySamples.push({heightM:state.heightM,minRigidOverlapM:Math.min(...a.contacts.map(c=>c.overlapM)),maxRopeJointGapM:maxGap,
  guideShoeLapM:Math.min(...a.sliding),signedRopeRimClearanceM:a.ropes[0].grooveGapM});
}
function checkVehicleApproach(state){
 const shape=new R.Cuboid(1.05,.92,.68);
 const yaw=-Math.atan2(spec.forward[2],spec.forward[0]);
 const rotation={x:0,y:Math.sin(yaw/2),z:0,w:Math.cos(yaw/2)};
 const side=state.boardOpen?-1:1,far=spec.deckLengthM/2+1.7;
 for(let n=0;n<=24;n++){
   const s=side*far*n/24;
   const p={x:spec.center[0]+spec.forward[0]*s,y:142+state.heightM+1.19,z:spec.center[2]+spec.forward[2]*s};
   const hit=[];
   world.intersectionsWithShape(p,rotation,shape,c=>{hit.push(roles.get(c.handle));return true;});
   assert.deepEqual(hit,[],JSON.stringify({side,s,hit}));
 }
}
function checkGeometry(state){
 const shape=visual.draw(state);
 world.updateSceneQueries();
 assert.equal(shape.platformY,142+state.heightM);
 checkAssembly(state);
 if(state.boardOpen||state.releaseOpen)checkVehicleApproach(state);
 const top=142+state.heightM+3.2;
 const floor=beam(0,top,0,"deck",{x:0,y:-1,z:0});
 const steel=beam(0,top,spec.gaugeM*.5,"rail",{x:0,y:-1,z:0});
 assert(floor&&steel);approximate(top-floor.timeOfImpact,142+state.heightM-.0035,.00007);
 approximate(top-steel.timeOfImpact,142+state.heightM+.206,.00007);
 const rearGate=beam(-spec.deckLengthM/2-.45,142+state.heightM+.32,0,"gate",
   {x:spec.forward[0],y:0,z:spec.forward[2]});
 assert.equal(!!rearGate&&rearGate.timeOfImpact<1,state.gate.rear>.98);
 const frontGate=beam(spec.deckLengthM/2+.45,142+state.heightM+.32,0,"gate",
   {x:-spec.forward[0],y:0,z:-spec.forward[2]});
 assert.equal(!!frontGate&&frontGate.timeOfImpact<1,state.gate.front>.98);
 return shape;
}
checkGeometry(lift.view());
assert(lift.request(parked));
let topState,previous=lift.view(),tracked=0,maxDelta=0,shoot=false;
for(let i=0;i<480;i++){
 lift.step(dt,parked);const now=lift.view();
 assert(now.heightM+1e-10>=previous.heightM);
 assert(Math.abs(now.anchor[0]-(14+.6*parked.sM))<1e-9);
 assert(Math.abs(now.anchor[2]-(-11-.8*parked.sM))<1e-9);
 if(now.phase==="rising"){
   assert(now.attached&&now.gate.rear===1&&now.gate.front===1&&!now.releaseOpen);
   if(!shoot){assert(!lift.cancel());checks.push("no mid-shaft cancel/release");shoot=true;}
 }
 maxDelta=Math.max(maxDelta,now.deltaY);
 if(now.phase==="rising"&&i%7===0){checkGeometry(now);tracked++;}
 if(now.releaseOpen){topState=now;break;}
 previous=now;
}
assert(topState&&!topState.attached&&topState.gate.rear===1&&topState.gate.front===0);
approximate(topState.heightM,spec.riseM);
checkGeometry(topState);
assert(!lift.requestReturnEmpty());
assert(!lift.clearAfterExit({aboard:false,sM:2,vMps:.3}));
assert(!lift.requestReturnEmpty());
const clear={aboard:false,sM:4,vMps:.3};
assert(lift.clearAfterExit(clear));
assert(!lift.view().releaseOpen);checks.push("trailing wagon clearance");
assert(lift.requestReturnEmpty());
assert(!lift.requestReturnEmpty());
assert(!lift.request(parked));checks.push("no reentry during empty return");
const returning=[];
let emptyMatch=0,maxDown=0,lastDown=spec.riseM;
for(let i=0;i<480;i++){
 lift.step(dt,clear);
 const q=lift.view();
 assert(!q.attached&&!q.releaseOpen);
 if(returning.at(-1)!==q.phase)returning.push(q.phase);
 assert(q.heightM<=lastDown+1e-10);lastDown=q.heightM;
 maxDown=Math.max(maxDown,-q.deltaY);
 if(q.phase==="closingTop"){assert.equal(q.heightM,spec.riseM);assert.equal(q.gate.rear,1);}
 if(q.phase==="lowering"||q.phase==="lowLock"){
   assert.equal(q.gate.rear,1);assert.equal(q.gate.front,1);
   if(i%7===0){checkGeometry(q);emptyMatch++;}
 }
 assert.equal(q.boardOpen,q.phase==="low");
 if(q.phase==="low")break;
}
assert.deepEqual(returning,["closingTop","lowering","lowLock","lowOpening","low"]);
assert(lift.view().boardOpen&&!lift.view().cleared&&lift.view().heightM===0);
checkGeometry(lift.view());
assert(lift.request(parked));checks.push("second loaded cycle admitted after aligned empty return");
for(let n=0;n<400&&!lift.view().releaseOpen;n++)lift.step(dt,parked);
assert(lift.view().releaseOpen&&lift.clearAfterExit(clear)&&lift.requestReturnEmpty());
for(let n=0;n<42;n++)lift.step(dt,clear);
assert(lift.view().heightM<spec.riseM);
const prior=lift.view().heightM;
lift.step(dt,{...clear,aboard:true});
assert.equal(lift.view().heightM,prior);
assert.equal(lift.view().phase,"fault");
assert(!lift.view().boardOpen&&!lift.view().releaseOpen&&!lift.view().attached);
checks.push("unexpected shaft occupancy freezes empty reset");
console.log(JSON.stringify({schema:"windstars.m01.vertical-deck.v1",positive:{
  portSeparationM:spec.riseM,travelS:spec.travelS,finalPlatformY:topState.deckCenter[1],
  maxStepM:round(maxDelta),visibleMatchedColliders:created,matchSamples:tracked+3+emptyMatch,colliderUpdates:updated,emptyResetPhases:returning,maxDownStepM:round(maxDown),
 assemblyPoseSamples:[assemblySamples[0],assemblySamples.reduce((a,b)=>Math.abs(a.heightM-1.4)<Math.abs(b.heightM-1.4)?a:b),
  assemblySamples.find(s=>s.heightM===2.8)],
},checks,scope:"actual procedural Three geometry and Rapier query colliders, fixed controller; standalone, not signed APK or Android"}));
world.free();
