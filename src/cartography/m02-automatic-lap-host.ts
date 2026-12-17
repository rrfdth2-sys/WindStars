import {automaticLapIntent,type AutoLapSample} from "./m02-automatic-lap-intent";

/** Adapter for a host already owning the one real vehicle. It issues requests
 * and a signed input only; the caller still drives/integrates once per tick. */
export function automaticLapHost(
 pin:Parameters<typeof automaticLapIntent>[0], ports:{
   requestLift():boolean; requestWest():boolean; strictNativeWest?:true;
   recheckWestStop(sample:AutoLapSample):boolean;
 }){
 const intent=automaticLapIntent(pin);
 let issuedLift=false,issuedWest=false,custodySeen=false,pendingUntil=-1,westTick=-1,westM=0,westReady=false,westBrakeRefreshPending=false,awaitingWest=false,lastStage=-1,fault="";
 const stop=(reason:string)=>{awaitingWest=false;fault=reason;intent.cancel();return 0 as const;};
 function start(s:AutoLapSample){
   if(!intent.start(s))return false;
   issuedLift=false;issuedWest=false;custodySeen=false;pendingUntil=-1;westTick=-1;westReady=false;westBrakeRefreshPending=false;awaitingWest=false;lastStage=-1;fault="";return true;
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
   if(ports.strictNativeWest&&westBrakeRefreshPending){
     const w=s.westRead;
     if(!fresh||!w||!Number.isSafeInteger(w.tick)||w.tick<=westTick||w.vehicle!==pin.vehicle||
        s.s!==w.s||Math.abs(s.s-westM)>1e-7||s.v!==0||!s.braking||w.v!==0||!w.braking||
        w.stage!=="dock"||w.goal!=="west"||w.moving||w.occupied||w.revoked||!w.active||!w.authorized||
        w.pending!==null||w.selected!=="west"||w.seated!=="west"||w.locked!=="west"||!w.rail||
        s.turnout!=="west-verified"||s.blocker!==null||!ports.recheckWestStop(s))
       return stop("west original brake refresh or current proof failed");
     westBrakeRefreshPending=false;westTick=w.tick;
   }
   if(ports.strictNativeWest&&issuedWest&&!westReady){
     const w=s.westRead;
     if(!fresh||!w||!Number.isSafeInteger(w.tick)||w.tick<=westTick||w.vehicle!==pin.vehicle||w.s!==s.s||
        Math.abs(s.s-westM)>1e-7||s.v!==0||w.v!==0||!s.braking||!w.braking||w.occupied||w.revoked||w.goal!=="west")
       return stop("invalid, stale or moving turnout custody");
     if(s.hostTick>pendingUntil)return stop("turnout custody timeout");
     westTick=w.tick;
     if(w.stage==="dock"){
       if(s.turnout!=="west-verified"||!w.active||!w.authorized||w.moving||w.pending!==null||
          w.selected!=="west"||w.seated!=="west"||w.locked!=="west"||!w.rail)
         return stop("turnout failed physical west release");
       if(s.blocker!==null&&s.blocker!=="s43.stop-select")return stop(s.blocker);
       if(!ports.recheckWestStop(s))return stop("actual west route still blocked");
       // Enter the original integrator only after a new, physically
       // verified release; the cart's own main proof still runs.
       awaitingWest=false;westReady=true;westBrakeRefreshPending=true;
       intent.step({...s,blocker:null});
       // One unchanged original driver application at sign zero clears
       // only its stale UI-side latch; the actual cart step in brake then
       // updates blockedBy using the real probe. No traction this tick.
       return 0;
     }else{
       const rank=w.stage==="unlock"?0:w.stage==="move"?1:w.stage==="lock"?2:-1;
       if(rank<0||rank<lastStage||!w.moving||w.pending!=="west"||w.selected!=="main"||w.active||
          w.stage==="unlock"&&w.seated!=="main"||
          w.stage==="lock"&&(w.seated==="main"||w.locked==="main"))
         return stop("unexpected physical turnout transition");
       if(s.blocker!==null&&s.blocker!=="s43.stop-select"&&s.blocker!=="s43.native-observation-invalid"&&s.blocker!=="s43.native-pin-or-support")
         return stop(s.blocker);
       lastStage=rank;
       intent.step({...s,turnout:"moving",blocker:null});
       awaitingWest=intent.view().status==="running";
       return 0;
     }
   }
   const facts=staleStop&&fresh&&(westReady||ports.recheckWestStop(s))?{...s,blocker:null}:s;
   const action=intent.step(facts);
   if(intent.view().status!=="running")return 0;
   if(action==="LIFT_REQUEST_VIA_HOST"||action==="WEST_REQUEST_VIA_HOST"){
     const lift=action==="LIFT_REQUEST_VIA_HOST";
     if(lift?issuedLift:issuedWest){
       if(s.hostTick>pendingUntil)return stop(lift?"lift did not acquire mechanical custody":"turnout did not acquire mechanical custody");
       return 0;
     }
     if(!lift&&ports.strictNativeWest){
       const w=s.westRead;
       if(!w||w.tick<=0||!Number.isSafeInteger(w.tick)||w.vehicle!==pin.vehicle||w.s!==s.s||w.v!==0||!w.braking||
          w.stage!=="dock"||w.goal!=="main"||w.occupied||w.moving||w.active||w.revoked||w.pending!==null||!w.authorized||
          w.selected!=="main"||w.seated!=="main"||w.locked!=="main"||!w.rail)
         return stop("invalid native initial turnout custody");
       westTick=w.tick;westM=w.s;
     }
     if(lift?!ports.requestLift():!ports.requestWest())return stop(lift?"lift refused native request":"turnout refused native request");
     if(lift)issuedLift=true;else {issuedWest=true;awaitingWest=!!ports.strictNativeWest;}
     pendingUntil=s.hostTick+120;
     return 0;
   }
   if(staleStop&&facts.blocker!==null&&s.hostTick>pendingUntil)return stop("actual west route still blocked");
   return action==="TRACTION"?1:0;
 }
 return {start,tick,cancel:()=>stop("manual takeover"),view:()=>({...intent.view(),adapterFault:fault,issuedLift,issuedWest,custodySeen,awaitingWest,westReady,westBrakeRefreshPending})};
}
