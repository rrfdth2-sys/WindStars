/** Sealed two-berth passenger trial. Issues signed input intent only:
 * the existing RailCart and physical sweep remain the sole movement authority. */
export type PassengerBerth = "west"|"east";
type Sign = -1|0|1;
export type PassengerRead = Readonly<{
  tick:number; s:number; v:number; seated:boolean; dry:boolean; ui:boolean;
  blocker:string|null; reason:string; berth:PassengerBerth|null;
}>;
export const PASSENGER_TRIAL_ID = "m02.passenger.long-lab";
export const PASSENGER_COLD_BERTH = "windstars.m02-passenger-long-autocold.berth.1";
export const PASSENGER_WEST_M = 8;
export const PASSENGER_EAST_M = 152.69659390442672;
export const berthMetres = (at:PassengerBerth) => at==="west"?PASSENGER_WEST_M:PASSENGER_EAST_M;
const sampleOK=(o:PassengerRead)=>Number.isSafeInteger(o.tick)&&o.tick>=0&&Number.isFinite(o.s)&&Number.isFinite(o.v)&&
  o.s>=PASSENGER_WEST_M-1e-7&&o.s<=PASSENGER_EAST_M+1e-7&&Math.abs(o.v)<=2.650001;
export function passengerAutomation(){
 let status:"idle"|"running"|"arrived"|"held"="idle",goal:PassengerBerth|null=null,reason="",lastTick=-1,lastS=0,sign:Sign=0,stale=0;
 const halt=(r:string)=>{status="held";reason=r;sign=0;return 0 as const;};
 function start(next:PassengerBerth,s:PassengerRead){
   if(status==="running"||!sampleOK(s)||!s.dry||!s.ui||!s.seated||s.v!==0||
      !s.berth||s.berth===next||s.blocker||s.reason==="QUERY_FAULT"||
      Math.abs(s.s-berthMetres(s.berth))>1e-7)return false;
   status="running";goal=next;reason="";sign=next==="east"?1:-1;lastTick=s.tick-1;lastS=s.s;stale=0;
   return true;
 }
 function command(s:PassengerRead):Sign{
   if(status!=="running"||goal===null)return 0;
   if(!sampleOK(s)||!s.seated||!s.dry||!s.ui||s.tick<=lastTick)return halt("telemetry-or-custody");
   if(s.reason==="QUERY_FAULT")return halt("query-fault");
   if(s.blocker)return halt(s.blocker);
   if((s.s-lastS)*sign < -1e-7 || s.v*sign < -1e-7)return halt("wrong-way");
   if(s.berth===goal&&s.v===0&&Math.abs(s.s-berthMetres(goal))<=1e-7){
      status="arrived";reason="";sign=0;return 0;
   }
   stale=Math.abs(s.s-lastS)>1e-7?0:stale+1;
   if(stale>180)return halt("no-progress");
   lastTick=s.tick;lastS=s.s;
   return sign;
 }
 return {start,command,cancel:(cause="manual-takeover")=>{if(status==="running")halt(cause);},view:()=>({status,goal,reason})};
}
export function validatePassengerBerthCheckpoint(value:unknown):PassengerBerth|null{
 if(!value||typeof value!=="object"||Array.isArray(value))return null;
 const x=value as Record<string,unknown>,fields=Object.keys(x).sort().join("|");
 if(fields!=="berth|catalog|schema|train"||x.schema!==1||x.train!==PASSENGER_TRIAL_ID||
    x.catalog!=="rail-1527778d-access-c79d1522"||(x.berth!=="west"&&x.berth!=="east"))return null;
 return x.berth;
}
/** Input is verified physical capture. Never persist integrated coordinates,
 * throttle, mounted avatar, velocity or false probe results. */
export function passengerBerthCheckpoint(s:PassengerRead,footVerified:boolean){
 if(!footVerified||!sampleOK(s)||s.seated||!s.dry||s.blocker||s.reason==="QUERY_FAULT"||s.v!==0||
    !s.berth||Math.abs(s.s-berthMetres(s.berth))>1e-7)return null;
 return {schema:1,train:PASSENGER_TRIAL_ID,catalog:"rail-1527778d-access-c79d1522",berth:s.berth};
}
