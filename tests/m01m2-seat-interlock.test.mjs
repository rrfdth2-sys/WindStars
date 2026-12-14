import assert from "node:assert/strict";
import {createM2SeatInterlock} from "./m01m2-seat-interlock.mjs";
const ids={main:"b2.test.node01.main",branch:"b2.test.node01.branch"};
const pins={blade:"b2.node01.blade",frog:"b2.node01.frog",lock:"b2.node01.lock",occupancy:"b2.node01.occupied"};
const config={routeIds:ids,sensorIds:pins,leverOptions:{stations:[2.55,7.5],stationWindow:.05,settleTicks:12}};
const reading=(tick,turnout="main")=>{
 const routeId=ids[turnout],position=turnout==="main"?0:1;
 return {blade:{sensorId:pins.blade,tick,routeId,position,seated:true,travelling:false},
  frog:{sensorId:pins.frog,tick,routeId,position,seated:true,travelling:false},
  lock:{sensorId:pins.lock,tick,routeId,locked:true},
  occupancy:{sensorId:pins.occupancy,tick,routeId,clear:true}};
};
const input=(tick,{alter,hasGrant=true,v=0}={})=>{
 const m2=reading(tick),grant=hasGrant?{tick,routeId:ids.main,direction:1,turnout:"main",moveGrantM:.01,targetSpeedMps:.5}:null;
 alter?.(m2,grant);
 return {tick,s:2.55,velocityMps:v,actual:{gearPosition:1,turnoutPosition:0,gearDetent:true,turnoutDetent:true},m2,grant};
};
function ready(){
 const interlock=createM2SeatInterlock(config);
 for(let tick=0;tick<14;tick++){
  const out=interlock.step(input(tick,{hasGrant:false}));
  assert.equal(out.permit,false);
  assert.equal(!!out.handshake,tick===13);
 }
 return interlock;
}
const good=ready();assert.equal(good.step(input(14)).permit,true);

const scenarios=[
 ["released native travel",(m)=>{m.blade.seated=false;m.blade.travelling=true;m.lock.locked=false;},
   "M2_PART_TRAVELLING","service"],
 ["frog seat missing",(m)=>{m.frog.seated=false;},"M2_MISSING_SEAT_OR_LOCK","emergency"],
 ["blade/frog routes disagree",(m)=>{m.frog.routeId=ids.branch;m.frog.position=1;},
    "M2_PHYSICAL_ROUTE_DISAGREEMENT","emergency"],
 ["stale blade",(m)=>{m.blade.tick--;},"M2_MISSING_STALE_OR_ALIASED_SENSOR","emergency"],
 ["occupied through protection",(m)=>{m.occupancy.clear=false;},"M2_PROTECTED_OCCUPANCY","emergency"],
 ["same contact reused as frog",(m)=>{m.frog.sensorId=m.blade.sensorId;},"M2_MISSING_STALE_OR_ALIASED_SENSOR","emergency"],
 ["grant bound to other route",(_m,g)=>{g.routeId=ids.branch;},"M2_GRANT_ROUTE_OR_TICK_MISMATCH","emergency"]
];
for(const [name,alter,reason,brake] of scenarios){
 const x=ready(),o=x.step(input(14,{alter}));
 assert.equal(o.m2Reason,reason,name);assert.equal(o.brake,brake,name);
 assert.equal(o.permit,false,name);assert.equal(o.motorDirection,0,name);assert.equal(o.handshake,null,name);
 if(brake==="emergency")assert.equal(x.step(input(15)).brake,"emergency",name);
}
const emergency=ready();assert.equal(emergency.step({...input(14,{hasGrant:false}),emergency:true}).brake,"emergency");
console.log(JSON.stringify({mode:"static language interlock only; all readbacks synthetic, not native turnout proof",
 controlledExistingGrant:"PASS",negativeCount:scenarios.length,negatives:scenarios.map(([name,,,,])=>name),
 emergencyWithoutGrant:"PASS",physicalTurnout:"NOT RUN",production:false},null,2));
