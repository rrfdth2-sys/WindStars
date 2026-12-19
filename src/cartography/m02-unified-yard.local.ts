import R from "@dimforge/rapier3d-compat";
import * as T from "three";
import {dockedPassenger,type DockAvatarHost} from "./m02-docked-passenger.local";
import {path,reserved} from "../land";
import {withinWorld} from "./active";
import {waters} from "./water/map";
import {hash} from "../core/protocol";
import {buildTransferSite,type TransferSiteRecipe} from "../../studio/forge/m02-transfer-site";
import {forgeTransferCivils} from "../../studio/forge/m02-transfer-civils";
import {privateTransferGround} from "./m02-transfer-ground";
import {mountIsolatedTransfer} from "./m02-transfer-native-fixture";
import {makeNativeTransferTravel} from "./m02-transfer-travel";
import {bindNativeTransferDesk} from "./m02-transfer-desk";
import {checkpointTransferParking,readTransferParking} from "./m02-transfer-parking";
import recipeFile from "../../studio/examples/m02/ridge-transfer.candidate.json";
import pair from "../../studio/examples/m02/ridge-tide-link.candidate.json";
import type {RailRegionSpec} from "./rail-region";
import type {CandidateGroundBake} from "./m02-world-entry";
const key="windstars.m02-unified-yard.park.v1";
const topology="2b89badf33f4f38dc165e7f09c6733f5a3566af595e674db9384129279876090";
const recipe=recipeFile as TransferSiteRecipe;
const roles=["passenger","mine"] as const;
const scoped=()=>import.meta.env.VITE_WS_M02_UNIFIED_YARD==="1"&&import.meta.env.VITE_WS_M02_UNIFIED==="1"&&
 import.meta.env.VITE_WS_RECOVERY_SEALED_FORGE==="1";
type ReturnAsset={cuts:{cuts:{cell:[number,number];triangleIndex:number}[]}[]};
type ShaftAsset={site:{ground:[number,number,number,number][];halves:[number,number,0|1][]}};
export async function prepareUnifiedYard(){
 if(!scoped())throw Error("Unified yard requires the exact private combined host");
 async function pinned<T>(file:string,sha:string):Promise<T>{
  const res=await fetch("./v01f/"+file,{redirect:"error",mode:"same-origin"});
  if(!res.ok)throw Error("Missing pinned unified site "+file);
  const raw=new Uint8Array(await res.arrayBuffer());
  if(await hash(raw)!==sha)throw Error("Changed unified yard dependency "+file);
  return JSON.parse(new TextDecoder().decode(raw)) as T;
 }
 const [ret,shaft]=await Promise.all([
  pinned<ReturnAsset>("return-closed.json",import.meta.env.VITE_WS_U01_RETURN_COLD),
  pinned<ShaftAsset>("ridge-tide-site.json",import.meta.env.VITE_WS_M02_SHAFT_PIN),
 ]);
 const halves=[...ret.cuts.flatMap(g=>g.cuts.map(({cell,triangleIndex})=>[...cell,triangleIndex])),...shaft.site.halves];
 if(halves.length!==529||shaft.site.ground.length!==137)throw Error("Unexpected unified civil ownership");
 const protectedVertices=new Set(halves.flatMap(([x,z])=>[x+","+z,(x+1)+","+z,x+","+(z+1),(x+1)+","+(z+1)]));
 for(const [x,z] of shaft.site.ground)protectedVertices.add(x+","+z);
 const guard=(x:number,z:number)=>protectedVertices.has(x+","+z)||!withinWorld(x,z)||reserved(x,z,.15)||path(x,z)<3.2||!!waters.surface(x,z,10.35);
 const donor=(pair.map as unknown as RailRegionSpec).runs.find(q=>q.id===recipe.source.mineLead);
 if(!donor)throw Error("Missing measured upper lead");
 const site=buildTransferSite(recipe,donor,topology);
 let works:ReturnType<typeof forgeTransferCivils>|null=null,mounted=false;
 const bake:CandidateGroundBake=retained=>{
  if(works)throw Error("Unified yard civil patch already prepared");
  const result=forgeTransferCivils(site,recipe,retained,guard),patched=privateTransferGround(result,guard)(retained);
  const {a,b,c,d}=result.bounds;let delta=0;
  for(let x=a;x<=b;x++)for(let z=c;z<=d;z++)if(Math.abs(retained(x,z)-patched(x,z))>1e-7){
   if(guard(x,z))throw Error("Yard attempted to overwrite protected terrain");
   delta++;
  }
  if(delta!==165)throw Error("Unified yard shifted from its surveyed grading footprint");
  works=result;return patched;
 };
 return {bake,mount(host:DockAvatarHost&{scene:T.Scene;canvas:HTMLCanvasElement;busy:()=>boolean;uiAvailable:()=>boolean}){
  if(!works||mounted||!scoped())throw Error("Unsafe unified yard mount");
  const stored=localStorage.getItem(key);
  const parking=stored===null?null:readTransferParking(site.contract,JSON.parse(stored));
  const dockTrial=import.meta.env.VITE_WS_M02_UNIFIED_YARD_DOCK==="1";
  const benchTrial=dockTrial&&import.meta.env.VITE_WS_M02_UNIFIED_YARD_BENCH==="1";
  const closedReceiver=import.meta.env.VITE_WS_M02_YARD_SHAFT_CLOSED_RECEIVER==="1";
  if(closedReceiver){
   // Never apply the donor suppression as a stand-alone yard or an open shaft.
   // This is a geometry isolation precondition, not a grant to the yard.
   const prior=JSON.parse(host.canvas.dataset.m02TideShaft??"null");
   if(prior?.site!==import.meta.env.VITE_WS_M02_SHAFT_PIN||prior.noPublicRouting!==true||
      prior.id!=="m02.ridge-tide.loaded"||prior.closedPort!=="m02.ridge-link.run.end"||
      prior.externalCap?.id!=="m02.ridge-link.saddle.limit"||!(prior.externalCap.hit>0&&prior.externalCap.hit<1))
     throw Error("Original closed shaft receiver not mounted");
  }
  const rig=mountIsolatedTransfer(host.scene,host.phys.world,site,recipe,works,undefined,true,dockTrial,benchTrial,false,closedReceiver);
  function owner(role:typeof roles[number]){
   const id=site.contract.vehicles[role],saved=parking?.find(a=>a.vehicleId===id);
   const berth=saved?site.contract.berths[role].find(a=>a.id===saved.berthId):site.contract.berths[role][0];
   const run=Object.values(site.lanes).find(x=>x.run.id===berth?.runId);
   if(!berth||!run)throw Error("Invalid surveyed yard parking");
   rig.initial(role,run.lane.at(berth.sM),berth.facing);
   return makeNativeTransferTravel(site,host.phys.world,rig,role,berth);
  }
  const drives={passenger:owner("passenger"),mine:owner("mine")};
  host.phys.world.updateSceneQueries();mounted=true;
  const safeFloor=()=>!host.busy()&&host.phys.grounded&&host.phys.capsule.isEnabled()&&
   !!host.phys.world.castRayAndGetNormal(new R.Ray(host.game.p.clone().add(new T.Vector3(0,.18,0)),{x:0,y:-1,z:0}),.26,true,
    undefined,undefined,undefined,undefined,c=>rig.physical.get(c.handle)?.group==="deck"&&c.isEnabled());
  const absent={valid:false,landedUpper:false,aligned:false,pin:false,deckFree:false,authorisedVehicle:null};
  // This staged yard does not mount an avatar owner. Only the existing world
  // runtime may own a seat. Neither a depot click nor a stored berth grants one.
  const desk=bindNativeTransferDesk(site,rig,host.phys.world,drives,{observePlayer:()=>({on:null,safePlatform:safeFloor()}),observeShaft:()=>absent});
  const ui=document.createElement("section");ui.id="m02-unified-yard-controls";
  ui.style.cssText="position:fixed;left:12px;top:14%;z-index:5;max-width:190px;background:#182938;color:#fff;padding:8px";
  ui.innerHTML='<div>银岭换乘站 · 测试</div><output></output><br><button data-yard="call" style="min-height:44px">召车</button> <button data-yard="park" style="min-height:44px">退储</button> <button data-yard="stop" style="min-height:44px">停止</button>';
  const recoveryTrial=closedReceiver&&import.meta.env.VITE_WS_M02_YARD_SAFE_RELOAD==="1";
  const seatTrial=benchTrial&&import.meta.env.VITE_WS_M02_UNIFIED_YARD_SEAT==="1";
  if(seatTrial){
  Object.assign(ui.style,{left:"auto",right:"12px",top:"8px"});
  ui.insertAdjacentHTML("beforeend",'<br><button data-yard="sit" style="min-height:44px">落座</button> <button data-yard="stand" style="min-height:44px">起身</button>');
  }
  if(dockTrial)ui.insertAdjacentHTML("beforeend",'<br><button data-yard="deploy" style="min-height:44px">放下踏板</button> <button data-yard="retract" style="min-height:44px">收起踏板</button>');
  ui.hidden=true;host.canvas.parentElement?.append(ui);
  const button=(action:string)=>ui.querySelector<HTMLButtonElement>(`[data-yard="${action}"]`)!;
  const status=ui.querySelector("output")!;
  let pending:"mine-to-platform"|"mine-to-store"|null=null,authorized=false,readyToDock=false;
  let plate:ReturnType<typeof rig.openBoarding>|null=null,blockedRetraction=0;
  const mineFixed=()=>rig.travel.mine.group[0].bodyType()===R.RigidBodyType.Fixed;
  const canDeploy=()=>dockTrial&&readyToDock&&!plate&&!pending&&!authorized&&host.uiAvailable()&&safeFloor()&&
   drives.mine.current().zone==="platform"&&!drives.mine.target()&&drives.mine.cart.view().v===0&&
   drives.mine.cart.view().arm==="brake"&&rig.travel.mine.stationary;
  const deckRead=(p:T.Vector3)=>host.phys.world.castRayAndGetNormal(
    new R.Ray(p.clone().add(new T.Vector3(0,.21,0)),{x:0,y:-1,z:0}),.30,true,
    undefined,undefined,undefined,undefined,c=>rig.physical.get(c.handle)?.group==="deck"&&c.isEnabled()&&!c.isSensor());
  const floorWitness=(p:T.Vector3)=>{
    const h=deckRead(p);
    return h&&h.normal.y>=.96?{feet:p.toArray(),support:rig.physical.get(h.collider.handle)!.id,
      gapM:h.timeOfImpact-.21,normalY:h.normal.y,dry:!waters.sample(p,0)}:null;
  };
  function yardTransferSaveTarget():T.Vector3|null|undefined{
    if(!recoveryTrial||!plate)return undefined;
    const p=host.game.p;
    // Once the player has left the boarding area, ordinary walking saves
    // retain their normal location even if an unused plate remains down.
    if(!passenger.busy()&&(p.distanceTo(plate.sill)>2.5||Math.abs(p.y-plate.sill.y)>1.05))return undefined;
    const anchor=new T.Vector3(...site.deck.center).add(new T.Vector3(0,.015,0));
    const witness=floorWitness(anchor);
    if(!witness||!witness.dry||witness.gapM<-.015||witness.gapM>.05||!host.phys.canStand(anchor))return null;
    return anchor;
  }
  const readBench=()=>benchTrial?rig.mineBenchReadback(host.phys.capsule):null;
  const canSit=()=>seatTrial&&!!plate&&!host.busy()&&host.uiAvailable()&&mineFixed()&&
    drives.mine.cart.view().v===0&&rig.mineCabinFooting(host.game.p,host.phys.capsule);
  const passenger=dockedPassenger(host,readBench,()=>{
    const t=drives.mine.point().tangent;return Math.atan2(-t[0],-t[2]);
  },canSit);
  if(seatTrial){
    button("sit").onclick=()=>{if(!passenger.sit())host.toast("请走到坐板旁的平整车内地面");};
    button("stand").onclick=()=>{if(!passenger.stand())host.toast("起身处暂时没有安全空间");};
  }
  if(dockTrial){
   button("deploy").onclick=()=>{
    if(!canDeploy())return;
    plate=rig.openBoarding("mine",drives.mine.point(),drives.mine.current().facing);
   };
   button("retract").onclick=()=>{
    if(!plate||passenger.busy()||host.busy()||!host.uiAvailable()||!host.phys.capsule.isEnabled())return;
    if(!rig.closeBoarding(new Set([host.phys.capsule.handle]))){
      blockedRetraction++;host.toast("踏板或车厢里有人，不能收起");return;
    }
    plate=null;
   };
  }
  const queue=(action:NonNullable<typeof pending>)=>{
   if(!safeFloor()||!host.uiAvailable()){host.toast("请站到换乘站台的安全位置");return;}
   if(drives.mine.target()||pending||plate||passenger.busy())return;
   if(action==="mine-to-store")desk.cancel();
   pending=action;
  };
  button("call").onclick=()=>queue("mine-to-platform");
  button("park").onclick=()=>queue("mine-to-store");
  button("stop").onclick=()=>{pending=null;drives.mine.stop();desk.cancel();};
  function storeParking(){
   const snapshot=desk.snapshot(rig.tick);
   const rows=Object.fromEntries(roles.map(role=>{
    const c=drives[role],b=c.current(),q=c.cart.view();
    return [role,{id:site.contract.vehicles[role],runId:b.runId,berthId:b.id,sM:b.sM,facing:b.facing,velocityMps:q.v,
     owner:"parked",brakeProved:q.arm==="brake",wholeBodyInBerth:snapshot.vehicles[role].planted&&rig.travel[role].stationary,
     riderPresent:false,mechanismCustody:false}];
   })) as Parameters<typeof checkpointTransferParking>[1];
   localStorage.setItem(key,JSON.stringify(checkpointTransferParking(site.contract,rows)));
  }
  let lastVisible="";
  function tick(dt:number){
   rig.prepareFixed(dt);
   if(pending){
    const desired=pending;pending=null;readyToDock=false;
    if(safeFloor()&&(desired==="mine-to-platform"||desk.reset(rig.tick)))desk.startMineYard(desired);
    authorized=false;return;
   }
   const cmd=plate?{kind:"door-open"} as const:desk.step(rig.tick),mine=drives.mine;
   if(!plate)readyToDock=cmd.kind==="rider-confirmation";
   authorized=cmd.kind==="run"&&cmd.vehicle===site.contract.vehicles.mine&&cmd.expiresAtTick===rig.tick;
   if(cmd.kind==="request-point")rig.request(cmd.throat,cmd.side);
   if(cmd.kind==="brake-both"&&mine.target())mine.stop();
   if(authorized&&cmd.kind==="run"&&!mine.target())mine.begin(cmd.to,()=>authorized);
   if(mine.target())mine.step(dt);
   if(cmd.kind==="yard-complete"&&mine.current().zone==="mine-store")storeParking();
   const text=plate?"踏板已放下 · 矿车锁定":cmd.kind==="rider-confirmation"?"矿车到站 · 登乘未开放":cmd.kind==="brake-both"?"联锁停车":mine.target()?"矿车运行中":"已停稳";
   if(lastVisible!==text){lastVisible=text;status.textContent=text;}
   ui.hidden=host.busy()||!host.uiAvailable()||host.game.p.distanceTo(new T.Vector3(...site.deck.center))>10;
   button("call").disabled=!safeFloor()||!!mine.target()||mine.current().zone!=="mine-store";
   button("park").disabled=!safeFloor()||!!mine.target()||mine.current().zone!=="platform"||!!plate;
   if(seatTrial){
    button("sit").disabled=!canSit()||passenger.busy();
    button("stand").disabled=passenger.view().phase!=="seated";
   }
   if(dockTrial){
    button("deploy").disabled=!canDeploy();
    button("retract").disabled=!plate||passenger.busy();
   }
   const q=mine.cart.view();
   host.canvas.dataset.m02UnifiedYard=JSON.stringify({status:cmd.kind,originalStation:site.deck.center,grounded:safeFloor(),v:q.v,s:q.s,
    mine:{id:site.contract.vehicles.mine,berth:mine.current().id,moving:!!mine.target(),xyz:mine.point().position},passenger:{id:site.contract.vehicles.passenger,xyz:drives.passenger.point().position},occupiedAvatar:passenger.busy(),routeGrant:false,
    ...(recoveryTrial?{recovery:{landing:host.phys.grounded&&host.phys.capsule.isEnabled()?floorWitness(host.game.p):null}}:{}),
    ...(closedReceiver?{receiver:{closed:true,donorMounted:!!rig.points.donor,bufferEnabled:rig.receiverBuffer?.isEnabled()===true,
      bufferSolid:rig.receiverBuffer?.isSensor()===false,authority:false}}:{}),
    ...(dockTrial?{dock:{open:!!plate,bodyFixed:mineFixed(),physicalPlate:!!plate?.c.isEnabled(),
      serial:rig.travel.mine.group[0].handle,blockedRetraction,edge:plate?.edge.toArray(),sill:plate?.sill.toArray(),
      player:host.game.p.toArray(),grounded:host.phys.grounded,
      bench:readBench(),...(seatTrial?{seat:passenger.view()}:{}),
      cabinFooting:!host.busy()&&host.phys.grounded&&rig.mineCabinFooting(host.game.p,host.phys.capsule)}}:{})});
  }
  return {yardTransferSaveTarget,tick:(dt:number)=>{tick(dt);return passenger.tick(dt);},busy:passenger.busy,draw:passenger.draw,restoreHero:passenger.restoreHero};
 }};
}
