import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createSim} from './sim.ts';
const fixture=JSON.parse(readFileSync(new URL('../m01p-flat-proxy-a.json',import.meta.url)));
const envelope={hardEndS:7.55,maxPositiveAccel:2.5,minEmergencyDecel:2.8,minServiceDecel:2.3,stopReserveM:.025};
const make=(cert=envelope)=>createSim(structuredClone(fixture.a),{physicalEdgeId:"m01p-flat-proxy",envelope:cert});
const fb=(s,speed,tick=1)=>({schema:"windstars.m01.feedback.v1",tick,edgeId:"m01p-flat-proxy",dir:1,s,speed,stopped:speed<=.001,fault:null});

test("zero servo target still encloses moving body on terminal braking tick",()=>{
 const a=make(), v=.12, s=7.481;
 const q=a.physicalFeedback(fb(s,v));
 assert.equal(q.schema,"windstars.m01.command.v2");assert.equal(q.stopReason,"terminal-braking");
 assert.equal(q.targetSpeedMps,0);assert.equal(q.brakeMps2,2.6);
 assert.equal(q.physicalStepCeilingM,(v+2.5/60)/60);
 assert(q.moveGrantM>v/60);assert(q.moveGrantM<=7.55-s);
 assert.equal(a.cart.s,s);
});
test("early service reserve; genuine insufficient reserve triggers latched emergency",()=>{
 const clear=make().physicalFeedback(fb(7.10,1.29));
 assert.equal(clear.stopReason,"early-braking");assert.equal(clear.brakeMps2,2.6);
 assert(clear.emergencyStopReserveM<clear.authorityRemainingM);
 const a=make(), q=a.physicalFeedback(fb(7.53,1));
 assert.equal(q.stopReason,"insufficient-stopping-authority");assert.equal(q.brakeMps2,3.2);
 assert(q.emergencyStopReserveM>q.authorityRemainingM);
 assert(q.moveGrantM<=q.authorityRemainingM);
 assert.equal(a.physicalFeedback(fb(7.54,.8,2)).stopReason,"fault-latched");
});
test("cannot grant beyond explicit hard end even when next step cannot fit",()=>{
 const a=make(), q=a.physicalFeedback(fb(7.546,.9));
 assert(q.physicalStepCeilingM>q.authorityRemainingM);assert.equal(q.moveGrantM,q.authorityRemainingM);
 assert.equal(q.stopReason,"insufficient-stopping-authority");assert.equal(q.targetSpeedMps,0);
 assert.equal(make().physicalFeedback(fb(7.551,0)).stopReason,"physical-hard-end-overrun");
 assert.equal(make({...envelope,hardEndS:7.85}).physicalFeedback(fb(7.50,0)).stopReason,"uncertified-envelope");
});
test("observed next-step physical overrun is not corrected by changing pose",()=>{
 const a=make();
 const old=a.physicalFeedback(fb(7.481,.12));
 assert(old.moveGrantM<.004);
 const q=a.physicalFeedback(fb(7.485,.12,2));
 assert.equal(q.stopReason,"physical-grant-overrun");
 assert.equal(q.moveGrantM,0);
 assert.equal(a.cart.s,7.481); // Last accepted telemetry only; no physical correction emitted.
 assert.equal(a.physicalFeedback(fb(7.485,0,3)).stopReason,"fault-latched");
 for(const k of ["s","x","y","z","pose","transform"])assert(!Object.hasOwn(q,k));
});
