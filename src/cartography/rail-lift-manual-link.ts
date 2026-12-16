// Inter-region mechanical transfer, NOT a stationary rail seam or a new
// movement solver. Atlas can read the immutable descriptor without getting
// hold of a request capability. The existing native lift remains sole owner.
import type {RailVec} from "./rail-line";
type Side="low"|"high";
type Endpoint=Readonly<{stationId:string;regionId:string;runId:string;approachEdgeId:string;
  portId:string;railDatum:RailVec;inwardTangent:RailVec}>;
export type ManualLiftLink=Readonly<{
 schema:"windstars.rail.manual-mechanical-transfer.v1";id:string;deviceId:string;
 scope:"isolated-M02-U01";world:"windstars";policy:"explicit-manual";registration:"disabled-by-default";
 geometryFingerprint:string;gaugeM:number;strokeM:number;
 chartMarker:Readonly<{layer:"L0";xz:readonly [number,number]}>;
 low:Endpoint;high:Endpoint;
 evidence:Readonly<{twoWayShaftAndJade:string;eastMeadowBothDirections:string;pinTimingMechanismCommit:string;automatic:"NOT RUN"}>;
}>;
type LocalLease=Readonly<{
 nowTick:number;geometryFingerprint:string;pinTimingMechanismCommit:string;cartId:string;occupiedReady:boolean;
 sourceRegionReady:boolean;receivingRegionReady:boolean;
 // Project only from native device.permitted(currentSide,currentTick).
 departure:{landing:Side;tick:number;liftId:string}|null;
}>;
type LiftHost=Readonly<{
 // Only trusted mounted world authority may compose this adapter. Never
 // deserialize this grant from the map, save, catalog, URL or UI attributes.
 read:()=>LocalLease|null;
 // Revalidates native lift, player custody, braking, real permissive, swept
 // clearance and latch state itself, then enters its normal securing phase.
 requestSameCart:(destination:Side,cartId:string,tick:number)=>boolean;
}>;
const id=(s:string)=>/^[a-z][a-z0-9.-]{0,63}$/.test(s),finite=(s:unknown)=>typeof s==="number"&&Number.isFinite(s);
const same=(a:number,b:number)=>Math.abs(a-b)<1e-7;
const vector=(v:RailVec)=>Array.isArray(v)&&v.length===3&&v.every(finite);
export function checkManualLiftLink(link:ManualLiftLink){
 const {low,high,chartMarker:c}=link;
 if(link.schema!=="windstars.rail.manual-mechanical-transfer.v1"||link.scope!=="isolated-M02-U01"||
   link.world!=="windstars"||link.policy!=="explicit-manual"||link.registration!=="disabled-by-default"||
   !id(link.id)||!id(link.deviceId)||!/^[0-9a-f]{64}$/.test(link.geometryFingerprint)||
   ![link.evidence.twoWayShaftAndJade,link.evidence.eastMeadowBothDirections,link.evidence.pinTimingMechanismCommit].every(v=>/^[0-9a-f]{40}$/.test(v))||
   link.evidence.automatic!=="NOT RUN"||!finite(link.gaugeM)||link.gaugeM<.5||link.gaugeM>1.6||
   !finite(link.strokeM)||link.strokeM<1.6||link.strokeM>24||
   c.layer!=="L0"||c.xz.length!==2||!c.xz.every(finite)||
   [low,high].some(p=>![p.stationId,p.regionId,p.runId,p.approachEdgeId,p.portId].every(id)||
     !vector(p.railDatum)||!vector(p.inwardTangent)||Math.abs(p.inwardTangent[1])>.001||!same(Math.hypot(...p.inwardTangent),1))||
   low.regionId===high.regionId||low.stationId===high.stationId||low.portId===high.portId||
   !same(high.railDatum[1]-low.railDatum[1],link.strokeM))
    throw Error("manual lift link stop/port evidence or scope is invalid");
 const [x,z]=c.xz;
 const axis=([p,q]:[Endpoint,Endpoint])=>[
   x-p.railDatum[0],z-p.railDatum[2],q.railDatum[0]-x,q.railDatum[2]-z];
 const [a,b,u,v]=axis([low,high]),r=Math.hypot(a,b),t=Math.hypot(u,v);
 if(!same(r,t)||r<1.64||r>3.40||Math.abs(a*v-b*u)>.001||a*u+b*v<=0||
   (a*low.inwardTangent[0]+b*low.inwardTangent[2])/r<.9999||
   -(u*high.inwardTangent[0]+v*high.inwardTangent[2])/t<.9999)
   throw Error("manual lift link shaft axis or travel orientation is invalid");
 return true;
}
export function bindManualLiftRequest(link:ManualLiftLink,host:LiftHost|null,enabled=false){
 checkManualLiftLink(link);
 let lastAccepted=-1;
 return (q:{intent:"manual"|"auto";from:Side;to:Side;cartId:string;tick:number})=>{
  if(!enabled||!host||q.intent!=="manual"||!id(q.cartId)||!Number.isSafeInteger(q.tick)||q.tick<0||
    q.tick<=lastAccepted||q.from!=="low"&&q.from!=="high"||q.to!==(q.from==="low"?"high":"low"))
      return "REJECTED" as const;
  const actual=host.read(),departure=actual?.departure;
  if(!actual||actual.nowTick!==q.tick||actual.geometryFingerprint!==link.geometryFingerprint||
    actual.pinTimingMechanismCommit!==link.evidence.pinTimingMechanismCommit||actual.cartId!==q.cartId||
    actual.occupiedReady!==true||actual.sourceRegionReady!==true||actual.receivingRegionReady!==true||
    !departure||departure.liftId!==link.deviceId||departure.landing!==q.from||departure.tick!==q.tick)
      return "REJECTED" as const;
  if(!host.requestSameCart(q.to,q.cartId,q.tick))return "REJECTED" as const;
  lastAccepted=q.tick;
  // The carriage is still horizontally locked during securing; actual
  // machine release, not accepting this input, authorizes future traction.
  return "QUEUED_NATIVE_SECURING" as const;
 };
}
