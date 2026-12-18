import {railCartPreset} from "./rail-cart";
import {bogieOffsets,railHeadTopM} from "./rail-volume";
import type {RailVec} from "./rail-line";

// WindStars M02 candidate only. All dimensions in metres, time in seconds.
// Frame: +X forward, +Y above rail frame, +Z right (railFrame convention).
// Rail-frame datum is .206 m below top of rail, not ground or platform.
export type VehicleProfileId = "trial.rail.cart.01" | "m02.vehicle.surface-passenger.01";
export type VehicleMotion = typeof railCartPreset extends infer T ? {[K in keyof T]: K extends "id" ? string : number} : never;
export type Seat = {id:string;anchorM:RailVec;facing:1|-1};
export type Body = {
 id:string;centerSM:number;lengthM:number;widthM:number;bottomAboveRailM:number;topAboveRailM:number;
 wheelRadiusM:number;bogies:readonly {centerM:number;axlesM:readonly number[]}[];
 seats:readonly Seat[];doors:readonly {id:string;anchorM:RailVec;side:1|-1}[];
};
export type RailVehicleProfile = {
 id:VehicleProfileId;gaugeM:number;railHeadAboveFrameM:number;
 motion:VehicleMotion;cells:readonly Body[];lengthM:number;halfSweepM:number;
 halfLongM:number;topSweepAboveRailM:number;stopBufferM:number;minRadiusM:number;maxGrade:number;maxBankDeg:number;
 places:readonly ("surface"|"subsurface"|"lift"|"turntable")[];
};
const gaugeM=1.06,railHeadAboveFrameM=railHeadTopM;
export const MINE_CART_PROFILE = {
 id:railCartPreset.id as "trial.rail.cart.01",gaugeM,railHeadAboveFrameM,motion:railCartPreset,
 cells:[{
  id:"stock-mine-cart",centerSM:0,lengthM:railCartPreset.lengthM,widthM:railCartPreset.widthM,
  bottomAboveRailM:.146,topAboveRailM:2.354,wheelRadiusM:railCartPreset.wheelRadiusM,
  bogies:bogieOffsets.map(centerM=>({centerM,axlesM:[0]})),seats:[],doors:[],
 }],
 lengthM:railCartPreset.lengthM,halfLongM:railCartPreset.occupiedHalfM,halfSweepM:1.145,topSweepAboveRailM:2.354,
 stopBufferM:.12,minRadiusM:6,maxGrade:.16,maxBankDeg:9.8,
 places:["surface","subsurface","lift","turntable"],
} as const satisfies RailVehicleProfile;
// Compact game-scale units. The R02 LOD0 bodies are visual donors only;
// authored dimensions, separate bogies, hollow cabin, seats and doors own fit.
export const SURFACE_PASSENGER_PROFILE = {
 id:"m02.vehicle.surface-passenger.01",gaugeM,railHeadAboveFrameM,
 motion:{...railCartPreset,id:"m02.vehicle.surface-passenger.01",lengthM:8.36,widthM:1.76,wheelRadiusM:.20,
  occupiedHalfM:4.52,maxForwardMps:2.65,maxReverseMps:1.25,tractionMps2:.98,
  dragBaseMps2:.15,dragSpeedFactor:.060,brakeMps2:1.95,emergencyMps2:3.90,brakeRampS:.32,stationToleranceM:.10},
 lengthM:8.36,halfLongM:4.52,halfSweepM:1.28,topSweepAboveRailM:2.60,
 stopBufferM:.28,minRadiusM:12,maxGrade:.08,maxBankDeg:5,places:["surface"],
 cells:[
  {id:"loco",centerSM:2.38,lengthM:3.60,widthM:1.62,bottomAboveRailM:.20,topAboveRailM:2.38,wheelRadiusM:.23,
   bogies:[{centerM:-1,axlesM:[0]},{centerM:1,axlesM:[0]}],seats:[],doors:[]},
  {id:"coach",centerSM:-1.98,lengthM:4.40,widthM:1.76,bottomAboveRailM:.25,topAboveRailM:2.42,wheelRadiusM:.20,
   bogies:[{centerM:-1.40,axlesM:[-.22,.22]},{centerM:1.40,axlesM:[-.22,.22]}],
   seats:[{id:"rear-left",anchorM:[-1.12,1.16,-.44],facing:1},{id:"rear-right",anchorM:[-1.12,1.16,.44],facing:1},
    {id:"front-left",anchorM:[1.12,1.16,-.44],facing:-1},{id:"front-right",anchorM:[1.12,1.16,.44],facing:-1}],
   doors:[{id:"left",anchorM:[0,.56,-.88],side:-1},{id:"right",anchorM:[0,.56,.88],side:1}]},
 ],
} as const satisfies RailVehicleProfile;
export const ROOMIER_SURFACE_PASSENGER_PROFILE:RailVehicleProfile={
 ...SURFACE_PASSENGER_PROFILE,
 motion:{...SURFACE_PASSENGER_PROFILE.motion,lengthM:9.372,widthM:2.4992,occupiedHalfM:5.54},
 lengthM:9.372,halfLongM:5.54,halfSweepM:1.65,topSweepAboveRailM:3.18,
 cells:SURFACE_PASSENGER_PROFILE.cells.map(b=>b.id==="coach"?{
  ...b,centerSM:-2.486,lengthM:5.412,widthM:2.4992,topAboveRailM:3.00,
  doors:b.doors.map(d=>({...d,anchorM:[0,.56,d.side*1.2496]})),
 }:b),
};
export const activePassengerProfile=import.meta.env.VITE_WS_M02_COACH_ROOM==="1"?ROOMIER_SURFACE_PASSENGER_PROFILE:SURFACE_PASSENGER_PROFILE;
const checked=(p:RailVehicleProfile):RailVehicleProfile=>{
 Object.freeze(p.motion);Object.freeze(p.places);
 for(const body of p.cells){
  for(const b of body.bogies){Object.freeze(b.axlesM);Object.freeze(b);}
  for(const x of [...body.seats,...body.doors]){Object.freeze(x.anchorM);Object.freeze(x);}
  Object.freeze(body.bogies);Object.freeze(body.seats);Object.freeze(body.doors);Object.freeze(body);
 }
 Object.freeze(p.cells);return Object.freeze(p);
};
const profiles=new Map<VehicleProfileId,RailVehicleProfile>([
 [MINE_CART_PROFILE.id,checked(MINE_CART_PROFILE)],[SURFACE_PASSENGER_PROFILE.id,checked(SURFACE_PASSENGER_PROFILE)],
]);
export const railVehicleProfile=(id:string)=>profiles.get(id as VehicleProfileId)??null;
export type SurveyedClearance={
 place:"surface"|"subsurface"|"lift"|"turntable";gaugeM:number;minRadiusM:number;
 absMaxGrade:number;absMaxBankDeg:number;halfWidthM:number;topAboveRailM:number;verifiedSweep:boolean;
};
export function vehicleClearance(p:RailVehicleProfile, q:SurveyedClearance) {
 if(!p.places.includes(q.place))return "ZONE_DENIED";
 if(![q.gaugeM,q.minRadiusM,q.absMaxGrade,q.absMaxBankDeg,q.halfWidthM,q.topAboveRailM].every(v=>Number.isFinite(v)&&v>=0))return "INVALID_SURVEY";
 if(Math.abs(q.gaugeM-p.gaugeM)>1e-6)return "WRONG_GAUGE";
 if(q.minRadiusM<p.minRadiusM||q.absMaxGrade>p.maxGrade||q.absMaxBankDeg>p.maxBankDeg)return "ROUTE_SHAPE";
 if(q.halfWidthM<p.halfSweepM||q.topAboveRailM<p.topSweepAboveRailM)return "CLEARANCE";
 if(q.verifiedSweep!==true)return "UNPROVEN_SWEEP";
 return "PASS";
}
export function vehicleDock(p:RailVehicleProfile, bodyId:string, side:1|-1){
 const body=p.cells.find(b=>b.id===bodyId),port=body?.doors.find(d=>d.side===side);
 return body&&port ? {doorId:port.id,offsetM:[port.anchorM[0]+body.centerSM,port.anchorM[1]+p.railHeadAboveFrameM,port.anchorM[2]] as RailVec}:null;
}
export const VEHICLE_PARK_NAMESPACE="windstars.m02-vehicle-candidate.park.v1.";
export type ParkPort={vehicleId:string;profileId:VehicleProfileId;routeId:string;stationId:string;
 routeRevision:string;parkSM:number;freeBehindM:number;freeAheadM:number;clearance:SurveyedClearance};
export type ParkPose={sM:number;direction:1|-1;speedMps:number;brakeHeld:boolean;seatOccupied:boolean;mechanismOwned:boolean};
const ID=/^[A-Za-z][A-Za-z0-9._:-]{2,100}$/;
function safePark(port:ParkPort,pose:ParkPose){
 const p=railVehicleProfile(port.profileId);
 return !!p&&[port.vehicleId,port.routeId,port.routeRevision,port.stationId].every(x=>typeof x==="string"&&ID.test(x))&&
  [pose.sM,port.parkSM,port.freeAheadM,port.freeBehindM].every(v=>Number.isFinite(v)&&v>=0)&&
  pose.speedMps===0&&pose.brakeHeld===true&&pose.seatOccupied===false&&pose.mechanismOwned===false&&
  (pose.direction===1||pose.direction===-1)&&Math.abs(pose.sM-port.parkSM)<=p.motion.stationToleranceM&&
  Math.min(port.freeAheadM,port.freeBehindM)>=p.halfLongM+p.stopBufferM+Math.abs(pose.sM-port.parkSM)&&
  vehicleClearance(p,port.clearance)==="PASS";
}
type ParkData={schema:1;vehicleId:string;profileId:VehicleProfileId;routeId:string;stationId:string;
 routeRevision:string;sM:number;direction:1|-1};
export function encodeVehiclePark(port:ParkPort,pose:ParkPose){
 if(!safePark(port,pose))return null;
 const {vehicleId,profileId,routeId,stationId,routeRevision}=port;
 const data:ParkData={schema:1,vehicleId,profileId,routeId,stationId,routeRevision,sM:pose.sM,direction:pose.direction};
 return {key:VEHICLE_PARK_NAMESPACE+vehicleId,raw:JSON.stringify(data)};
}
export function restoreVehiclePark(port:ParkPort, raw:unknown){
 try{
  if(typeof raw!=="string"||raw.length>800)return null;
  const d=JSON.parse(raw) as ParkData;
  const pose:ParkPose={sM:d.sM,direction:d.direction,speedMps:0,brakeHeld:true,seatOccupied:false,mechanismOwned:false};
  const fresh=encodeVehiclePark(port,pose);
  return fresh?.raw===raw?{...pose,vehicleId:d.vehicleId,profileId:d.profileId}:null;
 }catch{return null;}
}
