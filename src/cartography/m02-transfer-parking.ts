import {checkTransferContract,type BerthPose,type ExchangeRole,type TransferContract} from "./m02-transfer-dispatch";
export type ParkedCarWitness={
  id:string; runId:string; sM:number; facing:1|-1; berthId:string;
  velocityMps:number; owner:"parked"; brakeProved:boolean; wholeBodyInBerth:boolean;
  riderPresent:boolean; mechanismCustody:boolean;
};
type Row={role:ExchangeRole;vehicleId:string;berthId:string;runId:string;sM:number;facing:1|-1};
export type TransferParkingEnvelope={schema:"windstars.transfer-parking.v1";topology:string;hub:string;cars:[Row,Row]};
const roles=["passenger","mine"] as const;
function error(m:string):never{throw Error("M02 transfer parking: "+m)}
const poseToleranceM=.002;
const allowed=(r:ExchangeRole,b:BerthPose)=>r==="passenger"?
  (b.zone==="surface"||b.zone==="passenger-store"):b.zone==="mine-store";
// This serialises settled berth identities only, never an active move, occupied
// throat, platform seat, or a stale lease to the loaded shaft.
export function checkpointTransferParking(raw:TransferContract, state:Readonly<Record<ExchangeRole,ParkedCarWitness>>):TransferParkingEnvelope{
  const c=checkTransferContract(raw);
  const cars=roles.map(role=>{
    const v=state[role],b=c.berths[role].find(b=>b.id===v?.berthId&&allowed(role,b));
    if(!v||!b||v.id!==c.vehicles[role]||v.runId!==b.runId||!Number.isFinite(v.sM)||
       Math.abs(v.sM-b.sM)>poseToleranceM||v.facing!==b.facing||v.velocityMps!==0||
       v.owner!=="parked"||v.brakeProved!==true||v.wholeBodyInBerth!==true||v.riderPresent!==false||v.mechanismCustody!==false)error("not at a proved storage mark");
    return {role,vehicleId:v.id,berthId:b.id,runId:b.runId,sM:b.sM,facing:b.facing};
  }) as [Row,Row];
  return {schema:"windstars.transfer-parking.v1",hub:c.hub,topology:c.topology,cars};
}
export function readTransferParking(raw:TransferContract,value:unknown):readonly Row[]{
  const c=checkTransferContract(raw),p=value as TransferParkingEnvelope|undefined;
  if(!p||p.schema!=="windstars.transfer-parking.v1"||p.hub!==c.hub||p.topology!==c.topology||
     !Array.isArray(p.cars)||p.cars.length!==2)error("unknown or outdated checkpoint");
  const usedRuns=new Set<string>();
  const rows=roles.map(role=>{
     const v=p.cars.find(row=>row?.role===role),b=c.berths[role].find(b=>b.id===v?.berthId&&allowed(role,b));
     if(!v||!b||v.vehicleId!==c.vehicles[role]||v.runId!==b.runId||v.sM!==b.sM||
       v.facing!==b.facing||usedRuns.has(b.runId))error("pose, inventory or lineage mismatch");
     usedRuns.add(b.runId);
     return {role,vehicleId:v.vehicleId,berthId:b.id,runId:b.runId,sM:b.sM,facing:b.facing};
  });
  return rows;
}
