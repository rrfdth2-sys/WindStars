/** Private M02 dispatcher. Read assembled interlocks/vehicle occupancy from one host snapshot,
 * then issue intent. No forces, rail transforms, seats or switch poses are modified here. */
export const exchangeZones=["surface","west","platform","east","shaft","passenger-store","mine-store"] as const;
export type ExchangeZone=typeof exchangeZones[number];
export type ExchangeRole="passenger"|"mine";
export type TransferDirection="to-mine"|"to-surface";
export type Throat="west"|"east";
export type Side="through"|"store";
type Berth="surface"|"platform"|"shaft"|"passenger-store"|"mine-store";

export type VehicleWitness={
  id:string; vMps:number; brake:boolean; stopped:boolean;
  // Confirm the complete, live footprint after native clearance/occupancy queries.
  body:readonly ExchangeZone[];
  berth:Berth|null; planted:boolean;
};
export type PointWitness={
  valid:boolean; moving:boolean; set:Side|null; pin:Side|null;
  blade:Side|null; runningHeadProved:boolean;
};
export type TransferSnapshot={
  /** Same tick as the host step; never reuse a cached UI/map view. */
  tick:number; topology:string;
  occupied:Readonly<Record<ExchangeZone,readonly string[]>>;
  /** Explicit false for checked free. Missing check = stop. */
  obstacle:Readonly<Record<ExchangeZone,boolean>>;
  vehicles:Readonly<Record<ExchangeRole,VehicleWitness>>;
  points:Readonly<Record<Throat,PointWitness>>;
  player:{on:string|null; safePlatform:boolean};
  shaft:{valid:boolean; landedUpper:boolean; aligned:boolean; pin:boolean;
    deckFree:boolean; authorisedVehicle:string|null};
};
export type BerthPose={
  id:string; zone:Berth; runId:string; sM:number; facing:1|-1;
};
export type TransferContract={
  schema:"windstars.forge.rail-transfer.v1"; scope:"isolated-candidate";
  topology:string; units:"m"; hub:string;
  cableShaftId:string;
  vehicles:Readonly<Record<ExchangeRole,string>>;
  berths:Readonly<Record<ExchangeRole,readonly BerthPose[]>>;
};
type Leg={role:ExchangeRole; from:Berth; throat:Throat; side:Side;
  to:Berth; zones:readonly ExchangeZone[]; requiresShaft:boolean};
const leg=(role:ExchangeRole, from:Berth, throat:Throat, side:Side, to:Berth,requiresShaft=false):Leg=>
  ({role,from,throat,side,to,zones:[from,throat,to],requiresShaft});
const itineraries:Record<TransferDirection,readonly Leg[]>={
 "to-mine":[leg("passenger","surface","east","through","platform"),
   leg("passenger","platform","west","store","passenger-store"),
   leg("mine","mine-store","east","store","platform"),
   leg("mine","platform","west","through","shaft",true)],
 "to-surface":[leg("mine","shaft","west","through","platform",true),
   leg("mine","platform","east","store","mine-store"),
   leg("passenger","passenger-store","west","store","platform"),
   leg("passenger","platform","east","through","surface")],
};
const check=(c:unknown,m:string)=>{if(!c)throw Error("M02 transfer: "+m)};
const sid=/^[a-z][a-z0-9.-]{3,79}$/;
const sha=/^[0-9a-f]{64}$/;
const roles=["passenger","mine"] as const;
export function checkTransferContract(c:TransferContract){
 check(c?.schema==="windstars.forge.rail-transfer.v1"&&c.scope==="isolated-candidate"&&c.units==="m"&&
   sha.test(c.topology)&&sid.test(c.hub)&&sid.test(c.cableShaftId),"contract");
 check(roles.every(r=>sid.test(c.vehicles[r]))&&c.vehicles.mine!==c.vehicles.passenger,"stable independent vehicles");
 const ids=new Set<string>();
 for(const r of roles){
   const expected=r==="passenger"?["passenger-store","platform","surface"]:["mine-store","platform","shaft"];
   check(c.berths[r].length===3&&expected.every(z=>c.berths[r].some(b=>b.zone===z)),"berth ownership");
   for(const b of c.berths[r]){
     check(sid.test(b.id)&&sid.test(b.runId)&&!ids.has(b.id)&&Number.isFinite(b.sM)&&b.sM>0&&
       (b.facing===1||b.facing===-1),"berth pose");
     ids.add(b.id);
   }
 }
 return c;
}
const atRest=(v:VehicleWitness)=>v.stopped===true&&v.brake===true&&Number.isFinite(v.vMps)&&Math.abs(v.vMps)<=.005;
const parked=(v:VehicleWitness,at:Berth)=>atRest(v)&&v.planted===true&&v.berth===at&&v.body.length===1&&v.body[0]===at;
const proved=(w:PointWitness,side:Side)=>w.valid===true&&w.moving===false&&w.set===side&&w.pin===side&&w.blade===side&&w.runningHeadProved===true;

export type Command=
 |{kind:"brake-both";reason:string;manualEligible:string|null}
 |{kind:"wait";reason:string}
 |{kind:"request-point";tick:number;throat:Throat;side:Side}
 |{kind:"request-shaft";tick:number;vehicle:string}
 |{kind:"run";intentId:number;vehicle:string;tick:number;expiresAtTick:number;
   from:BerthPose;to:BerthPose;throat:Throat;side:Side;zones:readonly ExchangeZone[]}
 |{kind:"dismount";vehicle:string;platform:"platform"}
 |{kind:"board";vehicle:string;platform:"platform"}
 |{kind:"complete";direction:TransferDirection}
 |{kind:"yard-complete";direction:YardDirection};
type MineYardDirection="mine-to-platform"|"mine-to-store";
type YardDirection=MineYardDirection|"empty-passenger-arrive"|"empty-passenger-park";
const mineYard={
 "mine-to-platform":[leg("mine","mine-store","east","store","platform")],
 "mine-to-store":[leg("mine","platform","east","store","mine-store")],
} as const;
const emptyPassengerArrival=leg("passenger","surface","east","through","platform");
const emptyPassengerPark=leg("passenger","platform","west","store","passenger-store");
type Intention={yard?:YardDirection;direction:TransferDirection;step:number;id:number;moving:boolean;waitSince:number};
export function createTransferDispatcher(raw:TransferContract,{maximumIdleTicks=900,emptyPassengerCommissioning=false}={}){
 const c=checkTransferContract(raw);
 check(Number.isSafeInteger(maximumIdleTicks)&&maximumIdleTicks>=2,"watchdog interval");
 let i:Intention|null=null,sequence=0,lastTick=-1,hold:string|null=null,manualRequested=false;
 const pose=(r:ExchangeRole,z:Berth)=>c.berths[r].find(b=>b.zone===z)!;
 const other=(r:ExchangeRole)=>r==="mine"?"passenger":"mine";
 const truth=(a:unknown)=>a===true||a===false;
 const side=(a:unknown)=>a===null||a==="through"||a==="store";
 /** Occupancy is redundantly declared by track sensors and both vehicle envelope witnesses. */
 function valid(h:TransferSnapshot,tick:number){
   if(!h||!Number.isSafeInteger(tick)||h.tick!==tick||tick<=lastTick||h.topology!==c.topology||
       !h.occupied||!h.obstacle||!h.vehicles||!h.points||!h.player||!h.shaft)return false;
   for(const z of exchangeZones){
     if(!Array.isArray(h.occupied[z])||h.occupied[z].length>1||!truth(h.obstacle[z]))return false;
     if(h.occupied[z].some(id=>!roles.some(r=>c.vehicles[r]===id)))return false;
   }
   for(const r of roles){
     const v=h.vehicles[r];
     if(!v||v.id!==c.vehicles[r]||!Number.isFinite(v.vMps)||!truth(v.stopped)||!truth(v.brake)||!truth(v.planted)||
       !Array.isArray(v.body)||v.body.length===0||v.body.some(z=>!exchangeZones.includes(z))||
       new Set(v.body).size!==v.body.length||
       (v.berth!==null&&!c.berths[r].some(b=>b.zone===v.berth))||
       exchangeZones.some(z=>v.body.includes(z)!==h.occupied[z].includes(v.id)))return false;
   }
   for(const k of ["west","east"] as const){
     const q=h.points[k];
     if(!q||!truth(q.valid)||!truth(q.moving)||!truth(q.runningHeadProved)||!side(q.set)||!side(q.blade)||!side(q.pin))return false;
   }
   const s=h.shaft;
   return [s.valid,s.landedUpper,s.aligned,s.pin,s.deckFree].every(truth)&&
     (s.authorisedVehicle===null||s.authorisedVehicle===c.vehicles.mine)&&truth(h.player.safePlatform)&&
     (h.player.on===null||roles.some(r=>h.player.on===c.vehicles[r]));
 }
 function brake(reason:string,h?:TransferSnapshot):Command{
   hold=reason;
   return {kind:"brake-both",reason,manualEligible:manualRequested&&h&&
     roles.every(r=>atRest(h.vehicles[r]))&&h.player.on!==null?h.player.on:null};
 }
 function start(direction:TransferDirection){
   if(!Object.hasOwn(itineraries,direction)||i||hold) return false;
   i={direction,step:0,id:++sequence,moving:false,waitSince:-1};return true;
 }
 function startMineYard(yard:MineYardDirection){
   if(c.scope!=="isolated-candidate"||!Object.hasOwn(mineYard,yard)||i||hold)return false;
   i={yard,direction:yard==="mine-to-platform"?"to-mine":"to-surface",step:0,id:++sequence,moving:false,waitSince:-1};
   return true;
 }
 /** No passengers may ride this private commissioning leg. The same physical
  * coach still needs its departure/arrival zones, all stock held and the live
  * point proof. Never used as a shortcut for the actual transfer itinerary. */
 function startEmptyPassengerArrival(park=false){
   if(!emptyPassengerCommissioning||c.scope!=="isolated-candidate"||i||hold)return false;
   i={yard:park?"empty-passenger-park":"empty-passenger-arrive",direction:"to-mine",step:0,id:++sequence,moving:false,waitSince:-1};
   return true;
 }
 function cancel(toManual=false){
   hold=toManual?"manual-requested":"cancelled";manualRequested=toManual;
 }
 // Reset is only permitted at verified static berths, never in a fouled throat.
 function reset(h:TransferSnapshot,tick:number){
   if(!hold||!valid(h,tick)||!roles.every(r=>{
       const v=h.vehicles[r];return v.berth!==null&&parked(v,v.berth)&&!h.obstacle[v.berth];
     })||!h.points.west.valid||!h.points.east.valid||h.points.west.moving||h.points.east.moving||
      h.shaft.authorisedVehicle!==null)return false;
   lastTick=tick;i=null;hold=null;manualRequested=false;return true;
 }
 function step(h:TransferSnapshot,tick:number):Command{
   if(!valid(h,tick))return brake("missing-or-stale-witness");
   lastTick=tick;
   if(hold)return brake(hold,h);
   if(!i)return {kind:"wait",reason:"idle"};
   if(i.waitSince<0)i.waitSince=tick;
   const a=i.yard==="empty-passenger-arrive"?emptyPassengerArrival:i.yard==="empty-passenger-park"?emptyPassengerPark:i.yard?mineYard[i.yard][0]:itineraries[i.direction][i.step];
   if(!a)throw Error("invalid dispatch stage");
   const v=h.vehicles[a.role],b=h.vehicles[other(a.role)],point=h.points[a.throat];
   const didArrive=parked(v,a.to),shaft=h.shaft;
   if(a.zones.some(z=>h.obstacle[z])||a.zones.some(z=>h.occupied[z].some(id=>id!==v.id)))
     return brake("route-blocked-or-storage-full",h);
   if(!atRest(b))return brake("other-vehicle-not-held",h);
   if(v.body.some(z=>!a.zones.includes(z)))return brake("consist-outside-its-authority",h);
   // Except for a passenger safe on the platform during parking/fetch, only
   // the physically seated rider may advance. Never issue a seat reassignment.
   if(h.player.on!==null&&h.player.on!==v.id)return brake("wrong-rider",h);
   if((i.yard==="empty-passenger-arrive"||i.yard==="empty-passenger-park")&&
      (h.player.on!==null||!h.player.safePlatform||shaft.authorisedVehicle!==null))
      return brake("empty-coach-commissioning-witness-lost",h);
   if(didArrive){
     if(!i.moving)return brake("wrong-start-berth",h);
     if(!proved(point,a.side))return brake("lost-point-proof",h);
     if(i.yard){
       const yard=i.yard;
       if(yard==="mine-to-platform"&&h.player.on!==v.id){
         if(!h.player.safePlatform)return brake("transfer-platform-not-proved",h);
         return {kind:"board",vehicle:v.id,platform:"platform"};
       }
       i=null;return {kind:"yard-complete",direction:yard};
     }
     if(i.step===0&&(h.player.on!==null||!h.player.safePlatform))
       return {kind:"dismount",vehicle:v.id,platform:"platform"};
     if(i.step===2&&h.player.on!==v.id)
       return {kind:"board",vehicle:v.id,platform:"platform"};
     if(++i.step===4){const direction=i.direction;i=null;return {kind:"complete",direction};}
     i.moving=false;i.waitSince=tick;
     return {kind:"wait",reason:"handover-check-next-tick"};
   }
   if(!i.moving&&!parked(v,a.from))return brake("wrong-or-unseated-berth",h);
   if(i.yard==="mine-to-store"&&!i.moving&&h.player.on===v.id)return {kind:"dismount",vehicle:v.id,platform:"platform"};
   if(i.yard||i.step===1||i.step===2){
     if(h.player.on!==null||!h.player.safePlatform)return brake("transfer-platform-not-proved",h);
   }else if(h.player.on!==v.id)return brake("rider-not-seated",h);
   if(!proved(point,a.side)){
     if(i.moving||h.occupied[a.throat].length||!point.valid)
       return brake("moving-or-occupied-unproved-point",h);
     if(tick-i.waitSince>maximumIdleTicks)return brake("switch-timeout",h);
     if(point.moving)return {kind:"wait",reason:"point-moving"};
     return {kind:"request-point",tick,throat:a.throat,side:a.side};
   }
   if(a.requiresShaft&&!(shaft.valid&&shaft.landedUpper&&shaft.aligned&&shaft.pin&&shaft.deckFree&&
       shaft.authorisedVehicle===c.vehicles.mine)){
     if(i.moving||!shaft.valid)return brake("shaft-authority-lost",h);
     if(tick-i.waitSince>maximumIdleTicks)return brake("shaft-timeout",h);
     return {kind:"request-shaft",tick,vehicle:c.vehicles.mine};
   }
   if(!a.requiresShaft&&shaft.authorisedVehicle!==null)return brake("conflicting-shaft-custody",h);
   if(i.moving&&tick-i.waitSince>maximumIdleTicks&&atRest(v))return brake("travel-timeout",h);
   if(!i.moving){i.moving=true;i.waitSince=tick;}
   return {kind:"run",intentId:i.id*4+i.step,tick,expiresAtTick:tick,vehicle:v.id,from:pose(a.role,a.from),
     to:pose(a.role,a.to),throat:a.throat,side:a.side,zones:a.zones};
 }
 return {start,startMineYard,startEmptyPassengerArrival,cancel,reset,step,state:()=>({phase:hold?"hold":i?"working":"idle",hold,active:i?{...i}:null})};
}
