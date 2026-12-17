import R from "@dimforge/rapier3d-compat";
import * as T from "three";
import {height,path,reserved} from "../land";
import {withinWorld} from "./active";
import {waters} from "./water/map";
import type {Physics} from "../physics";
import type {Adventure} from "../game";
import {buildTransferSite,type TransferSiteRecipe} from "../../studio/forge/m02-transfer-site";
import {preparePrivateWorldTransfer} from "./m02-transfer-world";
import {checkpointTransferParking} from "./m02-transfer-parking";
import {readTransferParking} from "./m02-transfer-parking";
import recipeFile from "../../studio/examples/m02/ridge-transfer.candidate.json";
import pair from "../../studio/examples/m02/ridge-tide-link.candidate.json";
import type {RailRegionSpec} from "./rail-region";
const parkingKey="windstars.m02-private-transfer.park.v1";
export function privateTransferEntry(){
 if(import.meta.env.VITE_WS_M02_PRIVATE_TRANSFER!=="1"||import.meta.env.VITE_WS_M02_WORLD!=="1")throw Error("private world transfer only");
 const recipe=recipeFile as TransferSiteRecipe,donor=(pair.map as unknown as RailRegionSpec).runs.find(q=>q.id===recipe.source.mineLead)!;
 // Versioned identity is scoped to this exact installed depot recipe and upper approach.
 const topology="2b89badf33f4f38dc165e7f09c6733f5a3566af595e674db9384129279876090";
 const site=buildTransferSite(recipe,donor,topology);
 const prepare=preparePrivateWorldTransfer(site,recipe,(x,z)=>!withinWorld(x,z)||reserved(x,z,.15)||path(x,z)<3.2||!!waters.surface(x,z,10.35));
 return {open({scene,phys,game,canvas,toast,clearFootInput}:{scene:T.Scene;phys:Physics;game:Adventure;canvas:HTMLCanvasElement;
    toast:(msg:string)=>void;clearFootInput:()=>void;}){
   const persisted=localStorage.getItem(parkingKey),parking=persisted===null?undefined:JSON.parse(persisted);
   if(parking)readTransferParking(site.contract,parking);
   let time=0;
   const up=new T.Vector3(0,1,0),upright=new T.Quaternion();
   const floorProved=(p:readonly [number,number,number])=>{
     const hit=phys.world.castRayAndGetNormal(new R.Ray(new T.Vector3(...p).addScaledVector(up,.12),up.clone().negate()),.17,true,
       undefined,undefined,undefined,undefined,c=>joint.rig.physical.get(c.handle)?.group==="deck");
     return !!hit&&hit.normal.y>.92;
   };
   const joint=prepare({scene,phys,parking,point:game.p,previous:game.prev,clock:()=>joint.rig.tick,time:()=>time,clearFootInput,
     berth:()=>null,seat:()=>null,floorProved,capsuleClear:(a,b,ignore)=>{
       const from=new T.Vector3(...a).addScaledVector(up,.86),delta=new T.Vector3(...b).addScaledVector(up,.86).sub(from);
       return !phys.world.castShape(from,upright,delta,new R.Capsule(.56,.30),0,1,true,undefined,undefined,undefined,undefined,
         c=>c.handle!==phys.capsule.handle&&!ignore(c.handle)&&c.isEnabled()&&!c.isSensor());
     }});
   const ui=document.createElement("section");ui.style.cssText="position:fixed;top:12%;left:16px;z-index:5;max-width:14rem;color:white;background:#182938;padding:8px;border-radius:8px";
   ui.innerHTML='<div>银岭换乘站 · 私有试验</div><output></output><br><button data-m02-transfer="call">呼叫矿车</button> <button data-m02-transfer="park">退回储线</button> <button data-m02-transfer="cancel">取消</button>';
   canvas.parentElement?.append(ui);
   const button=(id:string)=>ui.querySelector<HTMLButtonElement>('[data-m02-transfer="'+id+'"]')!;
   const status=ui.querySelector("output")!;
   const start=(next:"mine-to-platform"|"mine-to-store")=>{
     if(!floorProved(game.p.toArray())||!phys.grounded){toast("请站到换乘站台");return;}
     if(!joint.desk.startMineYard(next))toast("进路不可用");
   };
   button("call").onclick=()=>start("mine-to-platform");
   let parkPending=false;
   button("park").onclick=()=>{if(floorProved(game.p.toArray())&&phys.grounded&&joint.drives.mine.current().zone==="platform"){joint.desk.cancel();parkPending=true;}};
   button("cancel").onclick=()=>{joint.drives.mine.stop();joint.desk.cancel();};
   const saveParking=()=>{
     const rows=Object.fromEntries((["passenger","mine"] as const).map(role=>{
       const w=joint.drives[role],b=w.current(),v=w.cart.view(),native=joint.rig.travel[role],hit=joint.desk.snapshot(joint.rig.tick).vehicles[role];
       return [role,{id:joint.ids[role==="passenger"?0:1],runId:b.runId,sM:b.sM,facing:b.facing,berthId:b.id,
         velocityMps:v.v,owner:"parked" as const,brakeProved:v.arm==="brake",wholeBodyInBerth:hit.planted&&native.stationary,
         riderPresent:false,mechanismCustody:false}];
     })) as Parameters<typeof checkpointTransferParking>[1];
     localStorage.setItem(parkingKey,JSON.stringify(checkpointTransferParking(site.contract,rows)));
   };
   let authorized=false;
   function tick(h:number){
     time+=h;joint.rig.prepareFixed(h);
     const mine=joint.drives.mine;
     if(parkPending){parkPending=false;if(joint.desk.reset(joint.rig.tick))start("mine-to-store");return;}
     const cmd=joint.desk.step(joint.rig.tick);
     authorized=cmd.kind==="run"&&cmd.vehicle===joint.ids[1]&&cmd.expiresAtTick===joint.rig.tick;
     if(cmd.kind==="request-point")joint.rig.request(cmd.throat,cmd.side);
     if(cmd.kind==="brake-both"&&mine.target())mine.stop();
     if(authorized&&cmd.kind==="run"&&!mine.target())mine.begin(cmd.to,()=>authorized);
     if(mine.target())mine.step(h);
     if(cmd.kind==="yard-complete"&&mine.current().zone==="mine-store")saveParking();
     status.textContent=cmd.kind==="rider-confirmation"?"矿车到站 · 真人登乘未开放":cmd.kind==="brake-both"?"已锁停 · "+cmd.reason:mine.target()?"矿车运行中":"已停靠";
     const near=game.p.distanceTo(new T.Vector3(...site.deck.center))<12;
     ui.hidden=!near;
     const closed=joint.desk.state().phase==="hold";
     button("call").disabled=closed||!!mine.target()||mine.current().zone!=="mine-store";
     button("park").disabled=closed||!!mine.target()||mine.current().zone!=="platform";
   }
   return {spawn:site.deck.center,tick};
 }};
}
