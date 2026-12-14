const finite=Number.isFinite;
const directions=new Set([-1,1]), tracks=new Set(["main","branch"]);
const reading=(a)=>a&&finite(a.gearPosition)&&Math.abs(a.gearPosition)<=1&&
 finite(a.turnoutPosition)&&a.turnoutPosition>=0&&a.turnoutPosition<=1&&
 typeof a.gearDetent==="boolean"&&typeof a.turnoutDetent==="boolean";
const goodTicks=n=>Number.isInteger(n)&&n>0;
const target=(c)=>({gearPosition:c.direction,turnoutPosition:c.turnout==="main"?0:1});
const same=(a,b)=>a.direction===b.direction&&a.turnout===b.turnout;
const detented=(a,c)=>{const p=target(c);return a.gearDetent&&a.turnoutDetent&&
 Math.abs(a.gearPosition-p.gearPosition)<=.002&&Math.abs(a.turnoutPosition-p.turnoutPosition)<=.002;};

// Test-only consumer of the existing A/P physical move grant. No scheduling, force,
// wheel motion, pose writes, route changes or grants are implemented here.
export function createLeverGate({stationS,stationWindow,stations=[stationS],settleTicks,detentTicks=3,
 travelTimeoutTicks=120,stopSpeed=.001}){
 if(!Array.isArray(stations)||!stations.length||!stations.every(finite)||!finite(stationWindow)||stationWindow<=0||!goodTicks(settleTicks)||settleTicks<12||
  !goodTicks(detentTicks)||!goodTicks(travelTimeoutTicks)||travelTimeoutTicks<=detentTicks||
  !finite(stopSpeed)||stopSpeed<0||stopSpeed>.001)throw Error("INVALID_GATE_CONFIG");
 const stationRefs=[...stations];
 let active={direction:1,turnout:"main"},requested=active,fault=null,last=-1;
 let stopped=0,seated=0,travel=0,armed=false;
 function request(cmd){
  if(!cmd||!["manual","auto"].includes(cmd.source)||!directions.has(cmd.direction)||!tracks.has(cmd.turnout)){
   fault??="INVALID_LEVER_REQUEST";return false;
  }
  if(fault)return false;
  // Manual and automatic callers use the identical gate. Neither can actuate
  // until measured station dwell or own the resource on behalf of A.
  requested={direction:cmd.direction,turnout:cmd.turnout};
  return true;
 }
 function step(readback){
  const {tick,s,velocityMps,emergency=false,obstruction=false,actual,grant}=readback??{};
  const reply=(permit=false,brake="service")=>({permit,brake,fault,motorDirection:permit?active.direction:0,
    target:target(active),active:{...active},pending:!same(active,requested),settledTicks:stopped,detentTicks:seated,
    handshake:!fault&&armed&&stopped>=settleTicks&&same(active,requested)&&detented(actual,active)
       ?{observedTick:tick,direction:active.direction,turnout:active.turnout,s,velocityMps,
         settledTicks:stopped,detentTicks:seated,actual:{...actual}}:null});
  if(emergency===true||obstruction===true)fault??=obstruction?"OBSTRUCTION":"EMERGENCY";
  if(!Number.isSafeInteger(tick)||tick!==last+1||!finite(s)||!finite(velocityMps)||
    typeof emergency!=="boolean"||typeof obstruction!=="boolean"||!reading(actual))fault??="INVALID_MEASURED_STATE";
  if(fault)return reply(false,"emergency");
  last=tick;
  const atRest=Math.abs(velocityMps)<=stopSpeed;
  const atStation=atRest&&stationRefs.some(center=>Math.abs(s-center)<=stationWindow);
  stopped=atStation?stopped+1:0;
  if(armed&&!detented(actual,active)){
    fault="DETENT_LOST";return reply(false,"emergency");
  }
  if(!same(active,requested)&&stopped>=settleTicks){
    active=requested;armed=false;seated=0;travel=0;
  }
  if(!armed){
    if(!atStation){fault="ACTUATION_WITHOUT_STATION_DWELL";return reply(false,"emergency");}
    if(stopped<settleTicks)return reply();
    seated=detented(actual,active)?seated+1:0;
    travel++;
    if(seated>=detentTicks)armed=true;
    else if(travel>=travelTimeoutTicks){fault="ACTUATOR_TIMEOUT";return reply(false,"emergency");}
  }
  if(!armed||!same(active,requested))return reply();
  if(!grant){
    if(!atRest){fault="GRANT_LOST_IN_MOTION";return reply(false,"emergency");}
    return reply();
  }
  if(grant.tick!==tick||!directions.has(grant.direction)||!tracks.has(grant.turnout)||
    !finite(grant.moveGrantM)||grant.moveGrantM<0||!finite(grant.targetSpeedMps)||grant.targetSpeedMps<0)
   {fault="INVALID_OR_STALE_GRANT";return reply(false,"emergency");}
  if(grant.stopReason&&!["early-braking","terminal-braking","at-station"].includes(grant.stopReason)){
    fault="CONTROLLER_STOP";return reply(false,"emergency");
  }
  if(grant.stopReason||!same(grant,active)||grant.moveGrantM===0||grant.targetSpeedMps===0)
    return reply();
  if(velocityMps*active.direction< -stopSpeed){fault="MOTION_OPPOSES_DETENT";return reply(false,"emergency");}
  return reply(true,"none");
 }
 return {request,step};
}

// Finite-rate geometry/readback sample ONLY. A host with a real mechanism must
// supply its own measurements, never this fixture's synthetic detents.
export function createBenchLever({gearPerTick=.05,turnoutPerTick=.04}={}){
 if(![gearPerTick,turnoutPerTick].every(v=>finite(v)&&v>0&&v<=.25))throw Error("INVALID_BENCH_RATE");
 let g=1,b=0;
 const clamp=(current,wanted,max)=>current+Math.max(-max,Math.min(max,wanted-current));
 return {advance(t,{stuck=false}={}){
  if(!stuck){g=clamp(g,t.gearPosition,gearPerTick);b=clamp(b,t.turnoutPosition,turnoutPerTick);}
  return this.read();
 },read(){return {gearPosition:g,turnoutPosition:b,gearDetent:Math.abs(Math.abs(g)-1)<1e-8,
  turnoutDetent:Math.min(Math.abs(b),Math.abs(1-b))<1e-8};}};
}
