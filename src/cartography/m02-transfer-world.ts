import * as T from "three";
import type {Physics} from "../physics";
import {mountLocalGroundCandidate,height} from "../land";
import {forgeTransferCivils} from "../../studio/forge/m02-transfer-civils";
import {privateTransferGround} from "./m02-transfer-ground";
import {mountIsolatedTransfer} from "./m02-transfer-native-fixture";
import {mountTransferOriginalActor} from "./m02-transfer-original-actor";
import {mountTransferCoachContact} from "./m02-transfer-coach-contact";
import {makeNativeTransferTravel} from "./m02-transfer-travel";
import {bindNativeTransferDesk} from "./m02-transfer-desk";
import type {buildTransferSite,TransferSiteRecipe} from "../../studio/forge/m02-transfer-site";
import type {ExchangeRole} from "./m02-transfer-dispatch";
import type {TransferRiderPort,RiderPose} from "./m02-transfer-rider";
import {readTransferParking} from "./m02-transfer-parking";
type Plan=ReturnType<typeof buildTransferSite>;
const lab=new WeakSet<Physics>();
/** Call before land.terrain() and before the first streamed Physics chunk.
 * Requires a fresh, explicitly private build; never select it from a normal save. */
export function preparePrivateWorldTransfer(site:Plan,recipe:TransferSiteRecipe,protectedPoint:(x:number,z:number)=>boolean){
 if(import.meta.env.VITE_WS_M02_PRIVATE_TRANSFER!=="1")throw Error("transfer world opt-in required");
 let works!:ReturnType<typeof forgeTransferCivils>;
 mountLocalGroundCandidate(base=>{
   works=forgeTransferCivils(site,recipe,base,protectedPoint);
   return privateTransferGround(works,protectedPoint)(base);
 });
 let mounted=false;
 return (o:{
   scene:T.Scene;phys:Physics;
   point:T.Vector3;previous:T.Vector3;clock:()=>number;time:()=>number;clearFootInput:()=>void;
   berth:TransferRiderPort["berth"];floorProved:TransferRiderPort["floorProved"];
   capsuleClear:(a:RiderPose,b:RiderPose,ignoreOnly:(handle:number)=>boolean)=>boolean;
   seat:(id:string)=>RiderPose|null;parking?:unknown;
 })=>{
   if(mounted||lab.has(o.phys)||o.phys.chunks.size)throw Error("transfer original world already owns a terrain or player mount");
   if(!Number.isFinite(height(site.deck.center[0],site.deck.center[2])))throw Error("missing shared surveyed terrain");
   const parked=o.parking===undefined?null:readTransferParking(site.contract,o.parking);
   const world=o.phys.world,rig=mountIsolatedTransfer(o.scene,world,site,recipe,works,undefined,true);
   const roles=["passenger","mine"] as const;
   const drives=Object.fromEntries(roles.map(role=>{
     const row=parked?.find(a=>a.role===role);
     const berth=row?site.contract.berths[role].find(a=>a.id===row.berthId)!:site.contract.berths[role][0];
     const run=Object.values(site.lanes).find(x=>x.run.id===berth.runId);
     if(!run)throw Error("parking route not part of transfer yard");
     rig.initial(role,run.lane.at(berth.sM),berth.facing);
     return [role,makeNativeTransferTravel(site,world,rig,role,berth)];
   })) as Record<ExchangeRole,ReturnType<typeof makeNativeTransferTravel>>;
   // Keep full running-vehicle envelopes, only give avatar queries the passenger
   // COACH's exact door/wall contacts; locomotive and other cars still collide.
   const coachEnvelope=new Set([rig.travel.passenger.c[1].handle]);
   const door=mountTransferCoachContact(world,rig.passengerVisual.root,coachEnvelope);
   for(const handle of door.contact)rig.physical.set(handle,{id:recipe.vehicles.passenger.id+".avatar-contact",group:"coach-contact"});
   const ids=[site.contract.vehicles.passenger,site.contract.vehicles.mine] as const;
   const player=mountTransferOriginalActor({...o,ids,capsuleClear:(a,b)=>o.capsuleClear(a,b,h=>coachEnvelope.has(h))});
   const desk=bindNativeTransferDesk(site,rig,world,drives,{
      observePlayer:()=>({on:player.slot.owner(),safePlatform:o.phys.capsule.isEnabled()&&o.phys.grounded&&o.floorProved(o.point.toArray())}),
      // This candidate has no mine receiver: never grant a loaded lift path.
      observeShaft:()=>({valid:false,landedUpper:false,aligned:false,pin:false,deckFree:false,authorisedVehicle:null})
   });
   world.updateSceneQueries();
   mounted=true;lab.add(o.phys);
   return {rig,drives,desk,player,door,ids,
      // Single active route owner for all manual input. This doesn't grant a path.
      activeDriver:()=>roles.find(role=>player.canDrive(ids[role==="passenger"?0:1]))??null};
 };
}
