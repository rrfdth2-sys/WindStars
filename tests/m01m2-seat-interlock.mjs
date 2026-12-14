import {createLeverGate} from "./m01m-lever-gate.mjs";

// M2 test-only adapter. Structural checks do not authenticate a sensor;
// the physical host must bind each readback to its independently measured body/contact.
const roles=["blade","frog","lock","occupancy"];
const keys=["main","branch"];
const ident=x=>typeof x==="string"&&/^[a-z][a-z0-9._-]{1,77}$/.test(x);
const unit=x=>Number.isFinite(x)&&x>=0&&x<=1;

export function createM2SeatInterlock({leverOptions,routeIds,sensorIds}={}){
 if(!keys.every(k=>ident(routeIds?.[k]))||routeIds.main===routeIds.branch||
    !roles.every(k=>ident(sensorIds?.[k]))||new Set(roles.map(k=>sensorIds[k])).size!==4)
   throw Error("M2_INVALID_NATIVE_BINDINGS");
 const routes={...routeIds},pins={...sensorIds};
 const base=createLeverGate(leverOptions);
 const current=(r,role,tick)=>r?.sensorId===pins[role]&&Number.isSafeInteger(tick)&&r.tick===tick;
 const routeKnown=v=>keys.some(k=>routes[k]===v);
 function inspect(tick,readback){
  const {blade,frog,lock,occupancy}=readback??{};
  if(!roles.every(role=>current(readback?.[role],role,tick)))return {fault:"M2_MISSING_STALE_OR_ALIASED_SENSOR"};
  if(!routeKnown(occupancy.routeId)||typeof occupancy.clear!=="boolean")
   return {fault:"M2_INVALID_OCCUPANCY"};
  if(!occupancy.clear)return {fault:"M2_PROTECTED_OCCUPANCY"};
  if(![blade,frog].every(s=>unit(s.position)&&typeof s.seated==="boolean"&&typeof s.travelling==="boolean")||
      typeof lock.locked!=="boolean")return {fault:"M2_INVALID_SEAT_MEASUREMENT"};
  if([blade,frog].some(s=>s.seated&&s.travelling))return {fault:"M2_CONTRADICTORY_SEAT"};
  if(blade.travelling||frog.travelling){
   if(lock.locked)return {fault:"M2_LOCKED_WHILE_TRAVELLING"};
   return {held:"M2_PART_TRAVELLING"};
  }
  if(!blade.seated||!frog.seated||!lock.locked)return {fault:"M2_MISSING_SEAT_OR_LOCK"};
  if(!routeKnown(lock.routeId)||![blade,frog,occupancy].every(s=>s.routeId===lock.routeId))
   return {fault:"M2_PHYSICAL_ROUTE_DISAGREEMENT"};
  const turnout=lock.routeId===routes.main?"main":"branch", endpoint=turnout==="main"?0:1;
  if(![blade,frog].every(s=>Math.abs(s.position-endpoint)<=.002))
   return {fault:"M2_CONTACT_ENDPOINT_DISAGREEMENT"};
  return {routeId:lock.routeId,turnout};
 }
 function step(input){
  const {tick,m2,grant}=input??{}, s=inspect(tick,m2);
  const wrongBinding=grant!=null&&(grant.tick!==tick||grant.routeId!==s.routeId||grant.turnout!==s.turnout);
  // For coherent released travel, block traction and let existing A/P braking
  // policy apply. A contradiction or stale/wrong authority uses the existing
  // obstruction input and the existing latched emergency state, not a new one.
  const reason=s.fault??s.held??(wrongBinding?"M2_GRANT_ROUTE_OR_TICK_MISMATCH":null);
  const fault=s.fault||(!s.held&&wrongBinding);
  const out=base.step({...input,grant:reason?null:grant,obstruction:fault?true:input?.obstruction});
  const match=!!s.routeId&&s.turnout===out.active.turnout;
  return {...out,permit:out.permit&&match,motorDirection:out.permit&&match?out.motorDirection:0,
   handshake:out.handshake&&match?{...out.handshake,m2RouteId:s.routeId}:null,
   brake:out.brake==="none"&&!match?"service":out.brake,
   m2Reason:reason??(!match?"M2_ACTIVE_ROUTE_NOT_SEATED":null),observedM2Route:s.routeId??null};
 }
 return {request:base.request,step};
}
