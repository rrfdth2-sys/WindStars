// DEV only: use the already pinned M01-A v3 module itself. Synthetic
// single-tick proofs test a denial boundary; these are NOT measured detents.
// No positive command is delivered to a vehicle and the old replay is not run.
import assert from "node:assert/strict";
import {stagePartnerA} from "./m01m-stage-signed-return.mjs";
const {M01M_BASE_DIR:base,M01P_A_ZIP:zip,M01M_A_RETURN_PATCH:patch,M01M_A_RETURN_CONFIG:cfg}=process.env;
const src=await stagePartnerA(base,zip,patch,cfg);
const {createSim}=await import("data:text/javascript;base64,"+Buffer.from(src.module).toString("base64"));
const opts=()=>({physicalEdgeId:"m01p-flat-proxy",envelope:{hardEndS:7.55,maxPositiveAccel:2.5,
    minEmergencyDecel:2.8,minServiceDecel:2.3,stopReserveM:.025},roundTrip:{returnHardEndS:2.5}});
const frame=tick=>({schema:"windstars.m01.feedback.v1",tick,edgeId:"m01p-flat-proxy",dir:1,s:2.55,speed:0,stopped:true,fault:null});
const proof=tick=>({tick,s:2.55,velocityMps:0,horizontalSpeedMps:0,angularSpeedRadS:0,supported:true,
    detentSource:"measured-native-commissioning",actual:{gearDetent:true,gearPosition:1,turnoutPosition:0,turnoutDetent:true}});
const bad="uncertified-envelope",witness="invalid-roundtrip-witness",gear="direction-detent-lost";
const cases=[
 ["diverging-lock",gear,(n,o,p)=>p.actual.turnoutPosition=1],
 ["half-stroke",gear,(n,o,p)=>p.actual.turnoutPosition=.5],
 ["blade-unlocked",gear,(n,o,p)=>p.actual.turnoutDetent=false],
 ["wheel-unloaded",witness,(n,o,p)=>p.supported=false],
 ["stale",witness,(n,o,p)=>p.tick=-1],
 ["wrong-direction",gear,(n,o,p)=>p.actual.gearPosition=-1],
 ["outbound-past-authority",bad,(n,o)=>o.envelope.hardEndS=13.65],
 ["return-past-authority",witness,(n,o)=>o.roundTrip.returnHardEndS=2.45],
 ["endpoint-changed",bad,n=>n.edges[0].points[1].z+=.01],
 ["bend",bad,n=>n.edges[0].points.splice(1,0,{x:-23,y:142.18,z:31.5})],
 ["claimed-switch",bad,n=>n.switches.push({id:"m2.b3.left"})],
 ["claimed-extra-track",bad,n=>n.edges.push({...structuredClone(n.edges[0]),id:"m2.b3.left.branch"})],
 ["station-moved",bad,n=>n.stations.find(s=>s.id==="p-approach-marker").s=13.6],
];
const read=r=>({reason:r.stopReason,grant:r.moveGrantM,target:r.targetSpeedMps,brake:r.brakeMps2});
const passed=createSim(structuredClone(src.config.a),opts()).physicalFeedback(frame(0),proof(0));
assert.equal(passed.schema,"windstars.m01.command.v3");
assert(passed.moveGrantM>0&&passed.targetSpeedMps>0&&passed.brakeMps2===0&&!passed.stopReason);
const sample=[];
for(const [id,reason,alter] of cases){
  const config=structuredClone(src.config.a),o=opts(),p=proof(0);
  alter(config.network,o,p);
  const sim=createSim(config,o);
  const a=read(sim.physicalFeedback(frame(0),p)),b=read(sim.physicalFeedback(frame(1),proof(1)));
  for(const [observed,expected] of [[a,reason],[b,"fault-latched"]]){
    assert.deepEqual(observed,{reason:expected,grant:0,target:0,brake:3.2},id+" / "+JSON.stringify(observed));
  }
  sample.push({id,initial:a,followup:b});
}
console.log(JSON.stringify({schema:"m2.b3.A-route-denials.v1",source:src.provenance,scope:"synthetic detents; signed-A v3 direct call only",
  acceptedFixtureOnly:read(passed),sample,vehicleCommandCount:0,turnoutPermission:"HOLD",physicalReplay:"NOT RUN",android:"NOT RUN"},null,2));
