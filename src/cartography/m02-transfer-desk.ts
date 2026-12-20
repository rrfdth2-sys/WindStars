/** Isolated native-to-dispatch adapter. Guards the existing dispatcher using
 * assembled stock, native pin liveness and a separate explicit rider action. */
import R from "@dimforge/rapier3d-compat";
import * as T from "three";
import {railFrame,railHeadTopM} from "./rail-volume";
import {transferVehicleProfiles,type mountIsolatedTransfer} from "./m02-transfer-native-fixture";
import {createTransferDispatcher,exchangeZones,type ExchangeRole,type ExchangeZone,type Command,
 type TransferSnapshot,type VehicleWitness,type Throat,type TransferDirection} from "./m02-transfer-dispatch";
import type {buildTransferSite} from "../../studio/forge/m02-transfer-site";
import type {makeNativeTransferTravel} from "./m02-transfer-travel";
import type {RailVec} from "./rail-line";
const roles=["passenger","mine"] as const;
const V=T.Vector3;
type Local=ReturnType<typeof mountIsolatedTransfer>;
type Site=ReturnType<typeof buildTransferSite>;
type Drive=ReturnType<typeof makeNativeTransferTravel>;
type Snapshot=TransferSnapshot;
type SeatGate=Extract<Command,{kind:"dismount"|"board"}>;
type SafePrompt={kind:"rider-confirmation";token:number;action:"dismount"|"board";vehicle:string;zone:"platform"};
type SeatRelease={kind:"rider-action-authorised";token:number;action:"dismount"|"board";vehicle:string;zone:"platform"};
type Pending={token:number;issuedAt:number;cmd:SeatGate;committed:boolean;delivered:boolean};
export function bindNativeTransferDesk(site:Site,native:Local,world:R.World,vehicles:Readonly<Record<ExchangeRole,Drive>>,
 options:{confirmationTicks?:number;emptyPassengerCommissioning?:boolean;observeShaft:()=>Snapshot["shaft"];observePlayer:()=>Snapshot["player"]}){
 const d=createTransferDispatcher(site.contract,{emptyPassengerCommissioning:options.emptyPassengerCommissioning}),confirmFor=options.confirmationTicks??1200;
 let prompt:Pending|null=null,last:Snapshot|null=null,nonce=0;
 const positions:{zone:ExchangeZone;p:RailVec;t:RailVec}[]=[];
 function tile(o:{lengthM:number;at:Site["old"]["at"]},a:number,b:number,z:(m:number)=>ExchangeZone){
   const N=Math.ceil((b-a)/.34);
   for(let i=0;i<=N;i++){
     const s=a+(b-a)*i/N,k=o.at(s);positions.push({zone:z(s),p:k.position,t:k.tangent});
   }
 }
 const L=site.lanes;
 tile(L.lead.lane,0,L.lead.lane.lengthM,s=>s>=L.lead.lane.lengthM-4.97?"west":"shaft");
 tile(L.common.lane,.10,L.common.lane.lengthM-.1,()=>"platform");
 tile(L.surface.lane,0,L.surface.lane.lengthM,s=>s<4.97?"east":"surface");
 tile(L.mineStore.lane,0,L.mineStore.lane.lengthM,s=>s<4.97?"east":"mine-store");
 tile(L.store.lane,0,L.store.lane.lengthM,s=>s<4.97?"west":"passenger-store");
 tile(site.old,site.donorToeM-10.45,site.donorToeM,()=>"shaft");
 const shaftNone:Snapshot["shaft"]={valid:false,landedUpper:false,aligned:false,pin:false,deckFree:false,authorisedVehicle:null};
 function hardware(k:Throat){
   const lost={valid:false,moving:false,set:null,blade:null,pin:null,runningHeadProved:false,
      occupied:[] as readonly string[],stage:"missing"};
   // Reject a released collider before asking the old actuator to dereference it.
   try{
     const pin=world.getCollider(native.points[k].pin.handle);
     if(!pin||!pin.isEnabled()||pin.isSensor())return lost;
     const base=native.feedback(k);
     return {...base,valid:true};
   }catch{return lost;}
 }
 function body(role:ExchangeRole,points:Readonly<Record<Throat,ReturnType<typeof hardware>>>):VehicleWitness{
   const v=native.travel[role],drive=vehicles[role],q=drive.cart.view(),registered=site.contract.vehicles[role];
   const berth=drive.current(),target=drive.target(),body=new Set<ExchangeZone>();
   for(const [i,c] of v.c.entries()){
     const unit=transferVehicleProfiles[role].cells[i],tag=native.physical.get(c.handle);
     if(!world.getCollider(c.handle)||!c.isEnabled()||c.isSensor()||tag?.id!==registered+".body."+i)
       return {id:registered,vMps:q.v,brake:false,stopped:false,planted:false,body:[],berth:null};
     const p=c.translation(),rot=c.rotation(),q0=new T.Quaternion(rot.x,rot.y,rot.z,rot.w);
     const base=new V(p.x,p.y,p.z).addScaledVector(new V(0,1,0).applyQuaternion(q0),-
       (railHeadTopM+(unit.bottomAboveRailM+unit.topAboveRailM)*.5));
     for(const f of [-.48,-.33,-.16,0,.16,.33,.48]){
       const step=new V(unit.lengthM*f,0,0).applyQuaternion(q0).add(base);
       let nearest:ExchangeZone|undefined, error=.90**2;
       for(const k of positions){
          const e=(k.p[0]-step.x)**2+(k.p[2]-step.z)**2+(k.p[1]-step.y)**2;
          if(e<error){error=e;nearest=k.zone;}
       }
       if(!nearest)return {id:registered,vMps:q.v,brake:false,stopped:false,planted:false,body:[],berth:null};
       body.add(nearest);
     }
   }
   for(const k of ["west","east"] as const)if(points[k].occupied.some(s=>s.startsWith(registered+".body.")))body.add(k);
   const stopped=q.v===0,brake=q.arm==="brake"||q.arm==="emergency";
   const landed=stopped&&brake&&!target&&body.size===1&&body.has(berth.zone);
   return {id:registered,vMps:q.v,brake,stopped,planted:landed,body:[...body],berth:landed?berth.zone:null};
 }
 function snapshot(tick:number):Snapshot{
   const points={west:hardware("west"),east:hardware("east")};
   const owners={passenger:body("passenger",points),mine:body("mine",points)};
   const occupied=Object.fromEntries(exchangeZones.map(z=>[z,roles.filter(r=>owners[r].body.includes(z))
     .map(r=>site.contract.vehicles[r])])) as Record<ExchangeZone,string[]>;
   for(const k of ["west","east"] as const)for(const o of points[k].occupied)if(!roles.some(r=>o.startsWith(site.contract.vehicles[r]+".body.")))
      occupied[k].push(o);
   const obstacle=Object.fromEntries(exchangeZones.map(z=>[z,false])) as Record<ExchangeZone,boolean>;
   const blockers=(c:R.Collider)=>{
     if(c.isSensor()||!c.isEnabled())return false;
     const a=native.physical.get(c.handle);
     // Intentional track, healthy machinery and bumpers are verified separately;
     // the motion owner always does full, actual vehicle sweeps.
     return a?.group==="intrusion"||!a;
   };
   for(const k of positions){
     if(obstacle[k.zone])continue;
     const f=railFrame({position:k.p,tangent:k.t}),p=f.p.clone().addScaledVector(f.u,1.03);
     if(world.intersectionWithShape(p,f.q,new R.Cuboid(.19,.79,1.12),undefined,undefined,undefined,undefined,blockers))
        obstacle[k.zone]=true;
   }
   let shaft:Snapshot["shaft"];try{shaft=options.observeShaft()||shaftNone;}catch{shaft=shaftNone;}
   return {tick:native.tick,topology:site.contract.topology,vehicles:owners,occupied,obstacle,points,player:options.observePlayer(),shaft};
 }
 function step(tick:number):Command|SafePrompt|SeatRelease{
   let h:Snapshot;
   try{h=snapshot(tick);}catch{
      d.cancel(false);prompt=null;last=null;
      return {kind:"brake-both",reason:"native-feedback-exception",manualEligible:null};
   }
   last=h;
   const cmd=d.step(h,tick);
   if(cmd.kind!=="board"&&cmd.kind!=="dismount"){
     prompt=null;
     if(cmd.kind==="run"&&native.openBoardingRole!==null) {
       d.cancel(false);
       return {kind:"brake-both",reason:"boarding-plate-open",manualEligible:null};
     }
     return cmd;
   }
   if(!prompt||prompt.cmd.kind!==cmd.kind||prompt.cmd.vehicle!==cmd.vehicle||tick-prompt.issuedAt>confirmFor){
      prompt={cmd,issuedAt:tick,token:++nonce,committed:false,delivered:false};
   }
   const info={token:prompt.token,action:cmd.kind,vehicle:cmd.vehicle,zone:"platform"} as const;
   if(!prompt.committed)return {kind:"rider-confirmation",...info};
   if(prompt.delivered)return {kind:"wait",reason:"awaiting-actual-seat-feedback"};
   prompt.delivered=true;
   return {kind:"rider-action-authorised",...info};
 }
 function confirm(token:number){
   if(!prompt||!last||prompt.token!==token||prompt.committed||
      last.tick-prompt.issuedAt>confirmFor||!Number.isSafeInteger(token))return false;
   const role=roles.find(r=>site.contract.vehicles[r]===prompt?.cmd.vehicle);
   if(!role||native.openBoardingRole!==role)return false;
   let now:Snapshot;
   try{now=snapshot(native.tick);}catch{return false;}
   const v=now.vehicles[role];
   if(native.tick-prompt.issuedAt>confirmFor||v.berth!=="platform"||v.vMps!==0||!v.brake||now.obstacle.platform)return false;
   const p=options.observePlayer();
   if(prompt.cmd.kind==="dismount"?p.on!==prompt.cmd.vehicle:(p.on!==null||p.safePlatform!==true))return false;
   prompt.committed=true;return true;
 }
 return {start:(direction:TransferDirection)=>d.start(direction),startMineYard:d.startMineYard,startEmptyPassengerArrival:d.startEmptyPassengerArrival,step,confirm,snapshot,
   reset:(tick:number)=>{prompt=null;try{return d.reset(snapshot(tick),tick);}catch{return false;}},
   cancel:(takeover=false)=>{prompt=null;d.cancel(takeover);},
   state:d.state};
}
