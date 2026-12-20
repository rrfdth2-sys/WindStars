/**
 * Private receiver for an already mounted field, not another movement runtime.
 * The owner still steps ONE RailCart and Rapier scene. This connects the
 * existing RailProbe, S43 feedback, loaded deck and V01-D atlas surfaces.
 */
import R from "@dimforge/rapier3d-compat";
import {railFrame,railHeadTopM} from "./rail-volume";
import type {ShaftCorridor} from "./m02-shaft-register";
import type {mountSideShaftTurnout} from "./m02-shaft-turnout";
import type {loadedThroughRail} from "./m02-lift-through";
import type {mountM02LoadedLiftDevice} from "./m02-loaded-lift-device";
import type {RailProbe,createRailCart} from "./rail-cart";
import type {RailAtlasLive} from "./rail-atlas";
import type {Layer} from "../core/protocol";

type Endpoint={world:R.World;corridor:ShaftCorridor;junction:ReturnType<typeof mountSideShaftTurnout>;
  ride:ReturnType<typeof loadedThroughRail>;device:ReturnType<typeof mountM02LoadedLiftDevice>;
  lead:ReadonlySet<number>;ridge:ReadonlySet<number>;supports:ReadonlySet<number>;
  installed:()=>readonly [boolean,boolean];query:RailProbe;dry:()=>boolean;
  vehicle:()=>ReturnType<typeof createRailCart>;riderPresent:()=>boolean};

export function bindShaftHost(o:Endpoint){
 const {world,corridor:c,junction,ride,device}=o;
 const lane=ride.line.routes.main;
 if(!c.live()||Math.abs(c.switchM-junction.join)>.0001||Math.abs(c.upperStartM-ride.out)>.0001||
    !o.lead.size||!o.ridge.size||!o.supports.size||!device.labSupportSurvey()?.positive||
    device.auditExternalStroke().hits.length||junction.windowM!==5)
     throw Error("M02 shaft: incomplete assembly at registration");
 for(const stop of c.surface.stops){
   const a=lane.at(ride.out+stop.cumulativeM).position;
   const b=c.stations.find(s=>s.id===stop.id)?.position;
   if(!b||Math.hypot(...a.map((x,i)=>x-b[i]))>.001)throw Error("M02 shaft: changed surface station");
 }
 const counts={samples:0,witnesses:0,forward:0,reverse:0,maxHeadM:0,maxBedM:0};
 // Guard both lines independently. Seeing ground or just the opposite rail
 // does not open a receiver. No render query can renew a lease.
 function proved(i:number){
   const s=c.fixed[i].sM;
   for(const ahead of [-.04,.04]){
     const f=railFrame(lane.at(s+ahead));
     const group=i===0&&ahead<0?o.lead:o.ridge;
     for(const lat of [-.53,.53,-.28,.28]){
       const steel=Math.abs(lat)>.5,handles=steel?group:o.supports;
       const start=f.p.clone().addScaledVector(f.u,.38).addScaledVector(f.right,lat);
       const h=world.castRayAndGetNormal(new R.Ray(start,f.u.clone().negate()),.52,true,undefined,undefined,undefined,undefined,
          q=>handles.has(q.handle)&&q.isEnabled()&&!q.isSensor());
       counts.samples++;
       if(!h||f.u.dot(h.normal)<.92)return false;
       const d=Math.abs(h.timeOfImpact-.38+(steel?railHeadTopM:-.04));
       if(d>(steel?.024:.023))return false;
       if(steel)counts.maxHeadM=Math.max(counts.maxHeadM,d);else counts.maxBedM=Math.max(counts.maxBedM,d);
     }
   }
   counts.witnesses++;
   return true;
 }
 world.updateSceneQueries();
 if(!c.fixed.every((joint,i)=>c.admitted(joint.link,()=>proved(i))))
    throw Error("M02 shaft: installed seam missing");
 const deny=(why:string)=>({freeM:0,blockerId:"m02.shaft."+why});
 const open=()=>c.live()&&o.dry()===true;
 const deck=(side:0|1)=>{
   const gate=device.fixtures(),d=device.view(),ports=o.installed();
   return d.phase==="dock"&&d.traction?.landing===d.side&&d.side===(side===0?"low":"high")&&
     gate.berthLock[side]===true&&gate.aligned[side]===true&&gate.gateOpen[side]===true&&
     ports[0]===true&&ports[1]===true;
 };
 const checked:RailProbe=(a,b,k)=>{
   if(!open()||![a,b].every(Number.isFinite))return deny("invalid-lease");
   const lo=Math.min(a,b),hi=Math.max(a,b);
   if(hi>=ride.seam-(ride.out-ride.seam)-1.55&&lo<=ride.out+1.55){
     if(lo<ride.seam-1e-7&&hi>ride.seam+1e-7||
        !deck(lo+hi<2*ride.seam?0:1))return deny("landing-not-locked");
   }
   for(const [i,entry] of c.fixed.entries()){
      if(entry.sM<lo-1.82||entry.sM>hi+1.82)continue;
      if(!c.admitted(entry.link,()=>proved(i)))return deny("unproved."+entry.link.id);
      if(i===0){if(b>a)counts.forward++;else if(b<a)counts.reverse++;}
   }
   return o.query(a,b,k);
 };
 junction.bind(checked);
 const probe:RailProbe=(a,b,k)=>open()?junction.probe(a,b,k):deny("revoked");
 function update(h:number,q:Parameters<typeof ride.step>[1]){
    if(!c.live())throw Error("M02 shaft: released host");
    junction.update(h,q);
    return ride.step(h,q);
 }
 function layer():Layer{
   const v=o.vehicle().view(),lift=device.view();
   return v.s<ride.seam-1e-7?"L-2":v.s>ride.seam+1e-7?"L0":
      lift.phase==="dock"?(lift.side==="low"?"L-2":"L0"):"L-1";
 }
 function map(){
   if(!c.live())throw Error("M02 shaft: retired map");
   const t=junction.lock(),q=t.real;
   const side=!t.pending&&t.authorized&&!q.moving&&q.locked===t.selected&&q.seated===q.locked&&q.railProved?t.selected:"open";
   const atlas=c.chart(side),cart=o.vehicle(),p=cart.at(1);
   const dynamic:RailAtlasLive={id:atlas.id,revision:atlas.revision,scope:"world",
     vehicles:[{id:ride.line.id,layer:layer(),position:p.position,forwardXZ:[p.tangent[0],p.tangent[2]]}],selected:[]};
   return {index:c.index,atlas,dynamic};
 }
 // Revert the registration only at the original cold berth. The isolated
 // field owner disposes the scene and restores its unchanged donor assets.
 async function retire(){
   const v=o.vehicle().view(),q=junction.lock();
   if(!c.live()||o.riderPresent()!==false||v.v!==0||v.arm!=="brake"||
      Math.abs(v.s-c.lowerHomeM)>.001||q.selected!=="main"||q.pending||q.real.occupied||
      q.real.moving||q.real.locked!=="main"||!q.real.railProved||!deck(0))throw Error("M02: unsafe live shaft withdrawal");
   return c.rollback();
 }
 return {map,layer,update,probe,retire,counts};
}
