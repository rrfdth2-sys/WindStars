/** Driver intent only. Callers keep the original motion integrator and must
 * execute these actions through the same native lift/switch command ports.
 * No authority, movement, new position or queued traction is issued here. */
export type AutoWestRead=Readonly<{
  tick:number;vehicle:string;s:number;v:number;braking:boolean;occupied:boolean;
  stage:"dock"|"unlock"|"move"|"lock";goal:"main"|"west";
  seated:"main"|"west"|null;locked:"main"|"west"|null;moving:boolean;rail:boolean;
  selected:"main"|"west";pending:"main"|"west"|null;active:boolean;authorized:boolean;revoked:boolean;
}>;
export type AutoLapSample=Readonly<{
  hostTick:number;route:string;vehicle:string;controllerRevision:number;seat:boolean;dry:boolean;
  s:number;v:number;braking:boolean;atDestination:boolean;atOrigin:boolean;
  lift:"travel"|"wait-for-brake"|"ready"|"rail"|"fault";
  turnout:"before"|"stopped-at-main"|"moving"|"west-verified"|"late-or-unproved";
  blocker:string|null;westRead?:AutoWestRead;
}>;
export type AutoLapIntent="PARK"|"TRACTION"|"LIFT_REQUEST_VIA_HOST"|"WEST_REQUEST_VIA_HOST";
const idle="PARK" as const;
const valid=(n:number)=>Number.isFinite(n);
export function automaticLapIntent(pin:{route:string;vehicle:string;originM:number;finishM:number}){
 if(!/^[a-f0-9]{64}$/.test(pin.route)||!pin.vehicle||![pin.originM,pin.finishM].every(valid)||pin.finishM<=pin.originM+100)
    throw Error("Automatic loop requires an accepted non-wrapping real course identity");
 let status:"off"|"running"|"hold"|"finished"="off",reason="",tick=-1,owner=-1,lastM=pin.originM,opened=false;
 function fault(why:string){status="hold";reason=why;return idle;}
 function same(q:AutoLapSample){return q.route===pin.route&&q.vehicle===pin.vehicle&&q.seat&&q.dry&&
  Number.isSafeInteger(q.hostTick)&&q.hostTick>=0&&Number.isSafeInteger(q.controllerRevision)&&q.controllerRevision>0&&
  valid(q.s)&&valid(q.v)&&q.s>=pin.originM-.04&&q.s<=pin.finishM+.04;}
 return {
  start(q:AutoLapSample) {
   if(status==="running"||status==="finished"||!same(q)||q.lift!=="rail"||q.turnout!=="before"||
      !q.atOrigin||q.v!==0||!q.braking||Math.abs(q.s-pin.originM)>.04||q.blocker)return false;
   status="running";owner=q.controllerRevision;tick=q.hostTick;lastM=q.s;reason="";opened=false;return true;
  },
  step(q:AutoLapSample):AutoLapIntent{
   if(status!=="running")return idle;
   if(!same(q)||q.hostTick<=tick||q.controllerRevision!==owner||q.s<lastM-.00001||q.v<-.00001)
     return fault("wet, stale or different occupied host");
   tick=q.hostTick;lastM=q.s;
   if(q.atDestination&&Math.abs(q.s-pin.finishM)<=.04&&q.v===0&&opened){
     status="finished";reason="same physical berth";return idle;
   }
   if(q.lift==="fault"||q.turnout==="late-or-unproved")return fault("live interlock held");
   if(q.blocker&&q.blocker!=="s43.stop-select")return fault(q.blocker);
   if(q.lift==="ready"&&q.v===0&&q.braking)return "LIFT_REQUEST_VIA_HOST";
   if(q.lift!=="rail")return idle;
   if(q.turnout==="stopped-at-main"&&q.v===0&&q.braking)return "WEST_REQUEST_VIA_HOST";
   if(q.turnout==="moving")return idle;
   if(q.turnout==="west-verified")opened=true;
   if(q.blocker)return idle;
   return "TRACTION";
  },
  cancel(){return fault("manual takeover");},
  view:()=>({status,reason,hostTick:tick,nativeAuthority:false as const})
 };
}
