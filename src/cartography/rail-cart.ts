import type {RailBranch,RailLine} from "./rail-line";

// Feel parameters, not calibration of the C4 dynamic or A2/B2 vehicles.
// RailCart alone integrates signed route metres. Its query port only observes.
export const railCartPreset=Object.freeze({
  id:"trial.rail.cart.01", lengthM:2.40, widthM:1.24, wheelRadiusM:.16,
  occupiedHalfM:1.7, maxForwardMps:3.1, maxReverseMps:2.55,
  tractionMps2:1.38, dragBaseMps2:.19, dragSpeedFactor:.072, gravityFeel:2.9,
  brakeMps2:2.35, emergencyMps2:4.7, brakeRampS:.23, stationToleranceM:.10,
});
export type RailProbe=(fromM:number,toM:number,branch:RailBranch)=>{freeM:number,blockerId:string|null};
export type RailOrder="power"|"coast"|"brake"|"emergency"|"reverse"|RailBranch;
export type RailStop="RUN"|"BERTH"|"BRAKE"|"EMERGENCY"|"OBSTACLE"|"QUERY_FAULT"|"SWITCH_WAIT";
const clamp=(x:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,x));
const approach=(x:number,y:number,max:number)=>x+clamp(y-x,-max,max);
export function createRailCart(line:RailLine,query:RailProbe,{explicitChoice=false,fixedLane=null,startM=line.homeM,
  motion=railCartPreset,speedLimitMps=motion.maxForwardMps,scopedStop,localReverse,endContinuous=false,reverseContinuous=false,requestedSpeedMps}:{
  explicitChoice?:boolean;fixedLane?:RailBranch|null;startM?:number;speedLimitMps?:number;scopedStop?:()=>number|null;
  motion?:{[K in keyof typeof railCartPreset]: K extends "id" ? string : number};
  endContinuous?:boolean;reverseContinuous?:boolean;requestedSpeedMps?:(s:number,direction:1|-1,authorityMps:number)=>number;localReverse?:{minimum:(s:number)=>number|null;maxMps:number};
}={}) {
  const cfg=motion;
  let branch:RailBranch=fixedLane??"main", arm:RailOrder="brake", direction:1|-1=1;
  if(fixedLane&&(!Number.isFinite(startM)||startM<0||startM>line.routes[fixedLane].berthM))throw Error("rail: invalid fixed lane start");
  let s=startM,prev=s,v=0,travelM=0,tick=0,brake=1,reason:RailStop="BRAKE",blockedBy:string|null=null;
  let denied="",safetyInterventions=0;
  const route=()=>line.routes[branch];
  const berth=()=>{const n=scopedStop?.();return typeof n==="number"&&Number.isFinite(n)&&n>=(reverseContinuous?0:startM)&&n<=route().berthM?n:route().berthM;};
  const footprint=cfg.occupiedHalfM+1.2;
  const switchStopM=line.switchM-footprint-.65;
  if(explicitChoice&&switchStopM<line.homeM+1)throw Error("rail: no stopping berth before the turnout");
  const choicePromptM=Math.max(line.homeM+.5,switchStopM-4.25);
  let choice=!explicitChoice;
  const occupied=()=>!fixedLane&&Math.abs(s-line.switchM)<=footprint;
  const station=()=>Math.abs(s-line.homeM)<=cfg.stationToleranceM?"home":
      Math.abs(s-berth())<=cfg.stationToleranceM?branch:null;
  const park=()=>v===0&&(arm==="brake"||arm==="emergency")&&station()!==null;
  function input(op:RailOrder) {
    denied="";
    if(op==="main"||op==="siding"){
      if(fixedLane)denied="FIXED_LANE";
      else if(occupied())denied="SWITCH_OCCUPIED";
      else if(s>line.switchM-footprint)denied="ROUTE_RESERVED";
      else if(v>0&&line.switchM-footprint-s<v*.23+v*v/(2*1.1))denied="SWITCH_APPROACH";
      else if(explicitChoice&&s<choicePromptM)denied="SWITCH_NOT_NEAR";
      else {branch=op;choice=true;}
    }else if(op==="reverse"){
      if(fixedLane&&!localReverse)denied="ONE_WAY";
      else if(v!==0||arm!=="brake")denied="BRAKE_BEFORE_REVERSE";
      else if(direction===1&&localReverse){
        const min=localReverse.minimum(s);
        if(min===null||min>=s-.03)denied="REVERSE_NOT_CLEAR";
        else direction=-1;
      }
      else direction=direction===1?-1:1;
    }else if(op==="emergency")arm="emergency";
    else if(arm==="emergency"&&v!==0)denied="EMERGENCY_LATCH";
    else if(op==="power"&&reason==="QUERY_FAULT")denied="QUERY_FAULT";
    else arm=op;
    return !denied;
  }
  function freeze(why:RailStop,id:string|null) {
    prev=s;v=0;arm="brake";brake=1;reason=why;blockedBy=id;
  }
  function step(dt:number) {
    if(!Number.isFinite(dt)||dt<=0||dt>1/30)throw Error("rail: use host fixed-step cadence");
    prev=s;tick++;
    if(reason==="QUERY_FAULT")return;
    const r=route(), sign=Math.sign(v)||direction;
    const waitingChoice=sign===1&&!choice;
    const end=sign===1?(waitingChoice?switchStopM:berth()):(localReverse?localReverse.minimum(s)??s:line.homeM);
    const distance=Math.max(0,(end-s)*sign);
    const max=direction===1?Math.min(cfg.maxForwardMps,speedLimitMps):
      Math.min(cfg.maxReverseMps,speedLimitMps,localReverse?.maxMps??cfg.maxReverseMps);
    // Include actuator ramp + conservative full braking, then a final
    // swept movement check. A2/B2 stopping estimates give no movement grant.
    const probeM=Math.min(distance, Math.max(1.25,Math.abs(v)*.35+v*v/(2*.90)+.85));
    let gap=distance, blocker:string|null=null;
    const probe=(a:number,b:number)=>{
      const result=query(a,b,branch);
      if(!result||!Number.isFinite(result.freeM)||result.freeM<0||result.freeM>Math.abs(b-a)+1e-6||
        (result.blockerId!==null&&typeof result.blockerId!=="string")||
        (result.blockerId===null&&result.freeM+1e-6<Math.abs(b-a)))throw Error("rail: invalid collision observation");
      return result;
    };
    try{
      if(probeM>1e-6){const result=probe(s,s+sign*probeM);
       if(result.blockerId){gap=Math.max(0,result.freeM-.09);blocker=result.blockerId;}}
    }catch{freeze("QUERY_FAULT",null);return;}
    let requested=max;
    if(requestedSpeedMps)try{
      requested=requestedSpeedMps(s,direction,max);
      if(!Number.isFinite(requested)||requested<=0)throw Error("rail: invalid requested speed");
    }catch{freeze("QUERY_FAULT",null);return;}
    // A player's speed preference can only reduce this tick's authority.
    const target=Math.min(max,requested, Math.sqrt(2*1.12*gap), Math.max(.15,gap*1.30));
    const speed=Math.abs(v);
    const grade=-r.at(s).tangent[1]*cfg.gravityFeel;
    const stopClose=gap<=((endContinuous&&sign===1||reverseContinuous&&sign===-1)&&!blocker?1e-7:.024);
    // Grip takes time to build on manual brake; an immediate bounded safety
    // brake has no ramp on an obstruction, limit, or emergency.
    brake=approach(brake,arm==="brake"?1:0,dt/cfg.brakeRampS);
    const hazardBrake=arm==="emergency"?cfg.emergencyMps2:stopClose||speed>target+.065||(explicitChoice&&v===0&&arm==="brake")?cfg.brakeMps2:0;
    const throttle=arm==="power"&&!stopClose&&speed<target&&hazardBrake===0?cfg.tractionMps2:0;
    const drag=cfg.dragBaseMps2+cfg.dragSpeedFactor*speed;
    const raw=v+(grade+direction*throttle)*dt;
    const resist=(Math.max(brake*cfg.brakeMps2,hazardBrake)+drag)*dt;
    let next=Math.sign(raw)*Math.max(0,Math.abs(raw)-resist);
    // The playable direction selector is a bounded hill-hold. Never run
    // backwards in a selected forward gear or jump to a berth marker.
    if(next*direction<0&&v*direction>=0)next=0;
    // A one-way game-grade service must never exceed the lower vehicle/lane
    // cap, even between sampled authority ticks or on a descending grade.
    if(fixedLane&&Math.abs(next)>max)next=Math.sign(next)*max;
    const delta=clamp(next*dt,-distance,distance);
    if(delta&&stopClose)next=0;
    else if(delta){
      try{
        const actual=probe(s,s+delta);
        if(actual.blockerId){safetyInterventions++;freeze("OBSTACLE",actual.blockerId);return;}
      }catch{freeze("QUERY_FAULT",null);return;}
      s+=delta;travelM+=delta;
      if((endContinuous&&delta>0||reverseContinuous&&delta<0)&&Math.abs(s-end)<1e-7)next=0;
    }
    if(blocker&&next===0&&arm!=="emergency")arm="brake";
    v=next;blockedBy=blocker;
    if(explicitChoice&&direction===-1&&s<choicePromptM-.30)choice=false;
    reason=arm==="emergency"?"EMERGENCY":blocker?"OBSTACLE":
      distance<=.024?(waitingChoice?"SWITCH_WAIT":"BERTH"):arm==="brake"?"BRAKE":"RUN";
  }
  return { input,step,
    view:()=>({s,prev,v,travelM,tick,branch,direction,arm,reason,blockedBy,denied,
      occupied:occupied(),parked:park(),station:station(),safetyInterventions,
      edge:routedEdge(),limitM:berth(),choice,choiceStopM:switchStopM,
      switchContext:explicitChoice&&(occupied()||(direction===1&&s>=choicePromptM&&s<=line.switchM-footprint))}),
    at(alpha:number,offset=0){return route().at(prev+(s-prev)*clamp(alpha,0,1)+offset);}
  };
  function routedEdge(){return route().at(s).edgeId;}
}
