// Only the pinned, unoccupied P commissioning fixture. This is not a general rail config validator.
const edgeId="m01p-flat-proxy", source="0b38a2ebca284ef1c49f319d4df01d39c5e8540c";
const exact=(a,b)=>Array.isArray(a)&&a.length===b.length&&a.every((x,i)=>x===b[i]);
const vector=(p)=>[p?.x,p?.y,p?.z];
const need=(valid,tag)=>{if(!valid)throw Error("M01P_FIXTURE_"+tag);};
export function validateFlatProxy(candidate){
 const {a:e,evidence:p}=candidate??{};
 const n=e?.network;
 need(p?.source===source&&p.state==="controlled-approach-not-run"&&
      Array.isArray(p.geometryAliases)&&p.geometryAliases.length===0,"PROVENANCE");
 need(e?.schemaVersion===1&&n?.networkId==="m01p-flat-proxy-lab"&&n.revision===1&&
      n.edges?.length===1&&n.nodes?.length===2&&n.stations?.length===2&&n.safeAnchors?.length===1&&
      n.switches?.length===0&&n.lifts?.length===0&&!Object.hasOwn(n,"remaps"),"TOPOLOGY");
 const edge=n.edges[0], [head,tail]=n.nodes, [start,goal]=n.stations, home=n.safeAnchors[0];
 const [car]=e.carts??[], [program]=e.programs??[];
 need(p.arcLengthM===28&&p.foundationY===142&&p.railheadY===142.18&&
      p.chassisRestReferenceY===142.7989044189453&&p.fixedStepSeconds===1/60&&
      edge.id===edgeId&&edge.traffic==="forward"&&edge.from===head.id&&edge.to===tail.id&&
      edge.points?.length===2&&exact(vector(head.pos),[-32,142.18,31])&&exact(vector(tail.pos),[-4,142.18,31])&&
      exact(vector(edge.points[0]),vector(head.pos))&&exact(vector(edge.points[1]),vector(tail.pos)),"ARC");
 need(exact(p.observedCenterWindowM,[2.55,9.602331161499023])&&p.startM===2.55&&p.candidateStopM===7.5&&
      start.s===p.startM&&goal.s===p.candidateStopM&&goal.s<=p.observedCenterWindowM[1]&&
      start.id!==goal.id&&[start,goal].every(s=>s.edgeId===edgeId&&s.canReverse===false&&s.exitPoints?.length===0)&&
      home.edgeId===edgeId&&home.s===start.s&&home.facing===1&&p.candidateWay==="forward-only","MARKERS");
 need(e.carts.length===1&&e.programs.length===1&&car.length===2.4&&car.homeAnchor===home.id&&car.seats?.length===0&&
      car.doubleEnded===false&&car.maxReverseSpeed===0&&
      program.cartId===car.id&&program.startStation===start.id&&program.repeat==="once"&&program.legs?.length===1&&
      program.legs[0].to===goal.id&&program.legs[0].depart==="player"&&
      !program.legs[0].liftCalls&&!program.legs[0].switchPresets,"ROUTE");
 const calibration=p.calibration,q=p.stationSafety;
 need(calibration?.notAnAcceptedActuatorTuning===true&&exact([edge.speedLimit,car.maxSpeed,car.accel,car.serviceBrake,car.emergencyBrake],[2.5,2.5,1.5,2.6,3.2])&&
      exact([calibration.candidateMaxMps,calibration.candidateAccelMps2,calibration.candidateServiceMps2,calibration.candidateEmergencyMps2],[2.5,1.5,2.6,3.2])&&
      exact([q?.windowM,q?.maxAbsAxialMps,q?.maxHorizontalMps,q?.requiredConsecutiveTicks,q?.nearlyStoppedDisplayMps],[.05,.001,.001,12,.04]),"TUNING");
 // No changes to attached data after validation.
 return {edgeId, targetS:goal.s, holdTicks:q.requiredConsecutiveTicks, axis:"world +X"};
}
