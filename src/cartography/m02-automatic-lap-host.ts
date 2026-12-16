import {automaticLapIntent,type AutoLapSample} from "./m02-automatic-lap-intent.ts";

/** Adapter for a host already owning the one real vehicle. It issues requests
 * and a signed input only; the caller still drives/integrates once per tick. */
export function automaticLapHost(
 pin:Parameters<typeof automaticLapIntent>[0], ports:{
   requestLift():boolean; requestWest():boolean;
   recheckWestStop(sample:AutoLapSample):boolean;
 }){
 const intent=automaticLapIntent(pin);
 let issuedLift=false,issuedWest=false,custodySeen=false,pendingUntil=-1,fault="";
 const stop=(reason:string)=>{fault=reason;intent.cancel();return 0 as const;};
 function start(s:AutoLapSample){
   if(!intent.start(s))return false;
   issuedLift=false;issuedWest=false;custodySeen=false;pendingUntil=-1;fault="";return true;
 }
 function tick(s:AutoLapSample):0|1 {
   if(intent.view().status!=="running")return 0;
   // Clear only the stale select marker, after an accepted original request,
   // verified lock, and a fresh actual host path-clear read. Other holds stay.
   const staleStop=s.blocker==="s43.stop-select"&&issuedWest&&s.turnout==="west-verified";
   const fresh=s.dry&&s.seat&&s.vehicle===pin.vehicle&&s.route===pin.route
     &&Number.isSafeInteger(s.hostTick)&&s.hostTick>intent.view().hostTick;
   if(fresh&&issuedLift&&s.lift==="travel")custodySeen=true;
   if(s.atDestination&&(!issuedLift||!custodySeen||!issuedWest))return stop("missing mechanical custody on measured circuit");
   if(s.turnout==="stopped-at-main"&&(!issuedLift||!custodySeen))return stop("lift custody not observed before switch");
   const facts=staleStop&&fresh&&ports.recheckWestStop(s)?{...s,blocker:null}:s;
   const action=intent.step(facts);
   if(intent.view().status!=="running")return 0;
   if(action==="LIFT_REQUEST_VIA_HOST"||action==="WEST_REQUEST_VIA_HOST"){
     const lift=action==="LIFT_REQUEST_VIA_HOST";
     if(lift?issuedLift:issuedWest){
       if(s.hostTick>pendingUntil)return stop(lift?"lift did not acquire mechanical custody":"turnout did not acquire mechanical custody");
       return 0;
     }
     if(lift?!ports.requestLift():!ports.requestWest())return stop(lift?"lift refused native request":"turnout refused native request");
     if(lift)issuedLift=true;else issuedWest=true;
     pendingUntil=s.hostTick+120;
     return 0;
   }
   if(staleStop&&facts.blocker!==null&&s.hostTick>pendingUntil)return stop("actual west route still blocked");
   return action==="TRACTION"?1:0;
 }
 return {start,tick,cancel:()=>stop("manual takeover"),view:()=>({...intent.view(),adapterFault:fault,issuedLift,issuedWest,custodySeen})};
}
