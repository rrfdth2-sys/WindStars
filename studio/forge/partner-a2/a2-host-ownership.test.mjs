import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CartDynamics} from "./cart-dynamics.ts";
import {TrackPath} from "./track-path.ts";
import {applyMassProperties,driveRigidBody} from "./rapier-adapter.ts";
const path=new TrackPath([{edgeId:"m01p-flat-proxy",dir:1,points:[{x:-32,y:142.18,z:31},{x:-4,y:142.18,z:31}],bufferAtEnd:true}],8);
const cfg=()=>JSON.parse(readFileSync(new URL("../config/physics.candidate.json",import.meta.url),"utf8"));
const contact=(tick,supportConfirmed=true)=>({kind:"RAPIER_CONTACTS",treadAndFlange:true,physicalBumper:true,tick,supportConfirmed});
const surrogate={kind:"A2_SURROGATE_EXCLUSIVE",treadAndFlange:false,physicalBumper:false};
const make=(owner,props={})=>({h:1/60,path,travel:1,gear:"F",maDistance:4,command:{mode:"AUTO"},owner,...props});
const raw=(vx=0,z=31)=>({com:{x:-26.15348243713379,y:142.7989044189453,z},
 rotation:{x:0,y:0,z:0,w:1},linvel:{x:vx,y:0,z:0},angvel:{x:0,y:0,z:0}});
// Immutable P 0b38a2e actual coast-finish readback (not an A2 run).
const pMoving=()=>({...raw(1.2659516334533691,31.00079345703125),
 com:{x:-22.397668838500977,y:142.7989044189453,z:31.00079345703125},
 linvel:{x:1.2659516334533691,y:0,z:.0006129752728156745}});
test("no owner, platform or malformed pose cannot invent stopped/authority from actual moving sample",()=>{
 const a=new CartDynamics(cfg()), platform=new CartDynamics(cfg()), pose=new CartDynamics(cfg());
 const none=a.stepBody(pMoving(),make(undefined));
 assert.equal(none.state.stopped,false);assert.equal(none.authorityEligible,false);
 assert(none.state.measuredSpeed>1.26);assert.equal(none.state.v,null);
 assert.equal(none.state.q,null);assert.equal(none.state.fault,true);
 const parked=platform.stepBody(pMoving(),make(contact(1),{platformAttached:true}));
 assert.equal(parked.state.observation,"platform");assert(!parked.state.stopped);
 assert(parked.state.measuredSpeed>1.26);assert(!parked.authorityEligible);
 const bad=pMoving();bad.rotation.w=0;
 const rejected=pose.stepBody(bad,make(contact(1)));
 assert.equal(rejected.state.observation,"unavailable");assert(rejected.state.fault&&!rejected.state.stopped);
});
test("real support + twelve raw near-zero consecutive samples only; mobile near-stop insufficient",()=>{
 const c=new CartDynamics(cfg());
 for(let i=1;i<=12;i++)assert.equal(c.stepBody(raw(.039),make(contact(i))).state.stopped,false);
 for(let i=13;i<=24;i++)assert.equal(c.stepBody(raw(0),make(contact(i,false))).state.stopped,false);
 for(let i=25;i<=35;i++)assert.equal(c.stepBody(raw(),make(contact(i))).state.stopped,false);
 const at=c.stepBody(raw(),make(contact(36)));
 assert(at.state.stopped&&!at.authorityEligible);assert.equal(at.state.quietTicks,12);
 assert.equal(c.stepBody(raw(),make(contact(37),{platformAttached:true})).state.stopped,false);
 assert.equal(c.stepBody(raw(),make(contact(38))).state.quietTicks,1);
});
test("duplicate or gap latches fault; silence and finite q hint alone cannot rescue",()=>{
 const c=new CartDynamics(cfg());
 c.stepBody(raw(),make(contact(1)));
 const repeated=c.stepBody(raw(),make(contact(1)));
 assert(repeated.state.fault&&!repeated.state.stopped);
 assert.equal(c.rescue(5),false);
 c.resetTracking(5);
 for(let i=2;i<=13;i++)assert.equal(c.stepBody(raw(),make(contact(i))).state.stopped,false);
 assert.equal(c.rescue(Infinity),false);assert.equal(c.rescue(29),false);
 assert.equal(c.rescue(5),true);assert.equal(c.stepBody(raw(),make(contact(14))).state.stopped,false);
 const gap=c.stepBody(raw(),make(contact(16)));
 assert(gap.state.fault);assert(gap.events.some(e=>e.code==="INVALID_CONTACT_TICK"));
});
test("observed steel/bumper never receives or clears forces, mass or impulses; cannot switch owner",()=>{
 const cart=new CartDynamics(cfg()), touched=[], r=pMoving();
 const b={translation:()=>r.com,rotation:()=>r.rotation,linvel:()=>r.linvel,angvel:()=>r.angvel,
 worldCom:()=>r.com,resetForces:()=>touched.push("reset"),resetTorques:()=>touched.push("resetTorque"),
 addForceAtPoint:()=>touched.push("force"),addTorque:()=>touched.push("torque"),
 applyImpulseAtPoint:()=>touched.push("impulse"),setAdditionalMassProperties:()=>touched.push("mass")};
 const output=driveRigidBody(b,cart,make(contact(1)));
 assert.equal(output.forceOwner,"none");assert.equal(output.forces.length,0);assert.equal(output.impulses.length,0);
 assert.deepEqual(output.torque,{x:0,y:0,z:0});
 assert.equal(applyMassProperties(b,cart,contact(1),true),false);
 assert.throws(()=>driveRigidBody(b,cart,make(surrogate)),/FORCE_OWNER_CHANGED/);
 assert.deepEqual(touched,[]);
});
test("standalone surrogate math may produce forces, but derail step cuts all effort and never claims stopped",()=>{
 const cart=new CartDynamics(cfg());
 const aligned=cart.stepBody(raw(),make(surrogate));
 assert.equal(aligned.forceOwner,"A2_SURROGATE_EXCLUSIVE");assert(aligned.forces.length>0);
 assert.equal(aligned.state.stopped,false);
 let off;for(let i=0;i<16;i++)off=cart.stepBody(raw(0,34),make(surrogate));
 assert(off.state.derailed&&off.state.fault&&!off.state.stopped&&off.forces.length===0);
 assert.equal(cart.rescue(5),false);
 const snap=cart.stepBody(raw(),make(surrogate,{platformAttached:true}));assert(!snap.state.stopped);
});
