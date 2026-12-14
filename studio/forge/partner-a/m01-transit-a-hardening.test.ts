import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createSim} from './sim.ts';
const load=()=>JSON.parse(readFileSync(new URL('../transport-program.example.json',import.meta.url)));
const dt=1/60;
const step=(sim,n=120)=>{for(let i=0;i<n;i++)sim.update(dt);};

test('invalid branch, inherited property and unknown lever cannot poison valid route',()=>{
 const c=load(), sim=createSim(c), control=createSim(load());
 for(const branch of ["not-a-branch","__proto__","constructor",""])assert.equal(sim.pullLever("sw_depot",branch),false);
 assert.equal(sim.pullLever("missing","main"),false);
 assert.equal(sim.pullLever("sw_depot","ore"),true);assert.equal(control.pullLever("sw_depot","ore"),true);
 step(sim,340);step(control,340);assert.deepEqual(sim.cart,control.cart);assert.deepEqual(sim.violations,control.violations);
});
test('unknown lift/level/stop and busy lift reject without poisoning valid request',()=>{
 const sim=createSim(load());
 assert.equal(sim.liftCall("missing","upper"),false);
 assert.equal(sim.liftCall("lift_main","not-a-level"),false);
 assert.equal(sim.liftStop("missing",true),false);
 assert.equal(sim.liftStop("lift_main","false"),false);
 assert.equal(sim.liftCall("lift_main","lower"),true);
 assert.equal(sim.liftCall("lift_main","upper"),false);
 assert.equal(sim.liftStop("lift_main",true),true);
 assert.equal(sim.liftStop("lift_main",false),true);
 for(let i=0;i<60*120&&!sim.arrivals.length;i++)sim.update(dt);
 assert.deepEqual(sim.violations,[]);assert.equal(sim.arrivals[0],"crystal");
});
function localLeg(s){
 const c=load();c.network.stations.push({id:"near",name:"Near",edgeId:"e_depot",s,canReverse:false,exitPoints:[]});
 c.programs[0].legs=[{id:"same-edge",to:"near",dwellSec:20,depart:"timer"}];return c;
}
for(const [label,s,dir] of [["ahead",8,1],["behind with reversal",2,-1],["already at marker",4,1]])
 test("same edge: "+label,()=>{
  const c=localLeg(s),sim=createSim(c);
  assert.deepEqual(sim.plan("e_depot",1,true,c.programs[0].legs[0]),[{edgeId:"e_depot",dir}]);
  for(let i=0;i<600&&!sim.arrivals.length;i++){sim.update(dt);assert.equal(sim.cart.edgeId,"e_depot");}
  assert.deepEqual(sim.arrivals,["near"]);assert(Math.abs(sim.cart.s-s)<=.05);assert.equal(sim.cart.v,0);
  assert.deepEqual(sim.violations,[]);
 });
test('one-way and no-reversal cannot seed illegal same-edge reverse; unknown goal/edge have no plan',()=>{
 const c=localLeg(2);c.network.edges.find(e=>e.id==="e_depot").traffic="forward";
 const sim=createSim(c),leg=c.programs[0].legs[0];
 const route=sim.plan("e_depot",1,true,leg);
 assert(!route||route.length>1);if(route)assert(route.filter(r=>r.edgeId==="e_depot").every(r=>r.dir===1));
 assert.deepEqual(sim.plan("missing",1,true,leg),null);
 assert.deepEqual(sim.plan("e_depot",1,true,{...leg,to:"missing"}),null);
 const rev=localLeg(2),got=createSim(rev).plan("e_depot",1,false,rev.programs[0].legs[0]);
 assert(!got||got.length>1);
});
