// Isolated control model only; no live engine, dimensions, assets or save writes.
export const topology=Object.freeze([
 ["approach","straight"],["bend","curve"],["junction","manual-switch"],
 ["main","survey-rail-grade"],["branch","siding-stop"],["lift","locked-transfer"],
 ["high","high-station-stop"],
]);
const berth=Object.freeze({low:"trial.rail.low.safe",siding:"trial.rail.siding.safe",high:"trial.rail.high.safe"});
const limit={approach:12,bend:16,junction:8,main:20,branch:10,lift:30};
const next={approach:"bend",bend:"junction"};
const safe=(station)=>Object.hasOwn(berth,station);
export function restoreRail(snapshot){
 const safeStation=snapshot?.schema==="windstars.lab.rail-park.1"&&safe(snapshot.station)?snapshot.station:"low";
 let station=safeStation,stage="parked",direction="main",latched=null,phase=0,checkpoint=safeStation;
 let liftReserved=false;
 const requireTransfer=(io)=>io.liftDocked===true&&io.liftGateLocked===true&&io.transferClear===true&&io.trackOccupied===false;
 const cleared=(io)=>io.trackOccupied===false;
 const select=(choice,io={})=>{
  if(stage!=="parked"||io.leverReachable!==true||io.switchOccupied!==false||!["main","siding"].includes(choice))return false;
  direction=choice;return true;
 };
 const restoreMarker=()=>({schema:"windstars.lab.rail-park.1",station:checkpoint});
 function depart(io={}){
  // The prevalidated itinerary is one outbound direction only; reverse geometry awaits survey.
  if(stage!=="parked"||station!=="low"||!cleared(io)||io.boardingThresholdClear!==true)return false;
  latched=direction;stage="approach";phase=0;return true;
 }
 function tick(io={}){
  if(stage==="parked"||!cleared(io))return "held";
  if(stage==="lift"){
   if(io.liftGateLocked!==true||io.transferClear!==true)return "held";
   if(phase<limit.lift){phase++;return "advanced";}
   if(io.highDocked!==true)return "held";
   station=checkpoint="high";stage="parked";phase=0;liftReserved=false;return "arrived";
  }
  if(stage==="main"&&phase>=limit.main){
   if(!requireTransfer(io))return "held";
   liftReserved=true;stage="lift";phase=0;return "advanced";
  }
  phase++;
  if(phase<limit[stage])return "advanced";
  if(stage==="main")return "advanced";
  if(stage==="branch"){station=checkpoint="siding";stage="parked";phase=0;return "arrived";}
  stage=stage==="junction"?(latched==="main"?"main":"branch"):next[stage];phase=0;
  return "advanced";
 }
 return {depart,select,tick,restoreMarker,view:()=>({station,stage,phase,direction,latched,liftReserved,
  safeBerth:berth[checkpoint],exitAllowed:stage==="parked"})};
}
