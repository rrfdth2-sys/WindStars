import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createSim} from './sim.ts';
const load=()=>JSON.parse(readFileSync(new URL('../transport-program.example.json',import.meta.url)));
function lane(){
 const c=load();c.network.stations.push({id:"physical-near",name:"Near",edgeId:"e_depot",s:8,canReverse:false,exitPoints:[]});
 c.programs[0].legs=[{id:"m01-physical-same-edge",to:"physical-near",dwellSec:20,depart:"timer"}];return c;
}
const sample=(patch={})=>({schema:"windstars.m01.feedback.v1",tick:1,edgeId:"e_depot",dir:1,s:4,speed:0,stopped:true,fault:null,...patch});
const arm=(cfg=lane())=>createSim(cfg,{physicalEdgeId:"e_depot"});
function deny(result,reason){
 assert.equal(result.stopReason,reason);assert.equal(result.targetSpeedMps,0);assert.equal(result.moveGrantM,0);
 assert(result.brakeMps2>0);assert.equal(result.turnoutLock,"hold");
}
test("opt-in A grant uses readback, no toy stepping and no coordinate output",()=>{
 const c=lane();deny(createSim(c).physicalFeedback(sample()),"not-armed");
 const sim=arm(c), cmd=sim.physicalFeedback(sample());
 assert.equal(cmd.stopReason,null);assert.equal(cmd.ackTick,1);assert(cmd.targetSpeedMps>0);
 assert(cmd.moveGrantM>0&&cmd.moveGrantM<=cmd.targetSpeedMps/60);
 assert.deepEqual(cmd,JSON.parse(JSON.stringify(cmd)));
 for (const key of ["position","x","y","z","s","transform"]) assert(!Object.hasOwn(cmd,key));
 sim.update(2);assert.equal(sim.cart.s,4);assert.equal(sim.cart.v,0);
 const next=sim.physicalFeedback(sample({tick:2,s:4.02,speed:1.2,stopped:false}));
 assert.equal(next.ackTick,2);assert.equal(sim.cart.s,4.02);assert.equal(sim.cart.v,1.2);
 assert.equal(sim.pullLever("sw_depot","ore"),false);assert.equal(sim.liftCall("lift_main","lower"),false);
});
test("fresh measured high speed approaches A same-edge terminal under finite brake/grant",()=>{
 const a=arm(), x=a.physicalFeedback(sample({s:7.8,speed:4,stopped:false}));
 assert(x.targetSpeedMps<4&&x.targetSpeedMps>=0);assert(x.brakeMps2>0);assert(x.moveGrantM<=.2);
 const last=arm().physicalFeedback(sample({s:8}));deny(last,"at-station");
});
test("stale and malformed feedback cannot rewrite cart or grant movement",()=>{
 const a=arm();a.physicalFeedback(sample());
 for(const bad of [sample({tick:2,s:NaN}),sample({tick:2,s:Infinity}),sample({tick:2,edgeId:"unknown"}),
  sample({tick:2,stopped:false}),sample({tick:2,dir:0}),sample({tick:2,fault:"?"}),sample({tick:2,x:4})])
   deny(a.physicalFeedback(bad),"invalid-feedback");
 deny(a.physicalFeedback(sample({s:5})),"stale-feedback");
 assert.equal(a.cart.s,4);assert.equal(a.cart.v,0);
 const good=a.physicalFeedback(sample({tick:2}));assert.equal(good.ackTick,2);
});
test("missed fixed steps, jumps and emergency are latched; scope cannot cross to public network",()=>{
 const gap=arm();gap.physicalFeedback(sample());deny(gap.physicalFeedback(sample({tick:3})),"missed-fixed-tick");
 deny(gap.physicalFeedback(sample({tick:2})),"fault-latched");
 const jump=arm();jump.physicalFeedback(sample());deny(jump.physicalFeedback(sample({tick:2,s:7})),"incoherent-motion");
 const reverse=arm();reverse.physicalFeedback(sample());deny(reverse.physicalFeedback(sample({tick:2,dir:-1})),"incoherent-motion");
 const fault=arm();fault.physicalFeedback(sample());deny(fault.physicalFeedback(sample({tick:2,fault:"obstruction"})),"physical-obstruction");
 deny(fault.physicalFeedback(sample({tick:3})),"fault-latched");
 deny(arm(load()).physicalFeedback(sample()),"unmapped-transport");
 deny(createSim(lane(),{physicalEdgeId:"e_deck_main"}).physicalFeedback(sample()),"not-armed");
});
