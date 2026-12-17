import * as T from "three";
import type {Physics} from "../physics";
import {makeTransferRider,type TransferRiderPort,type RiderPose} from "./m02-transfer-rider";
type Pose=(p:RiderPose)=>T.Vector3;
const asVec:Pose=p=>new T.Vector3(...p);
const shared=new WeakSet<Physics>();
/** Private registration of the original Physics seat lifecycle. Owns one
 * player capsule, not the two cart integrators or the world fixed clock. */
export function mountTransferOriginalActor(o:{
 phys:Physics;ids:readonly [string,string];point:T.Vector3;previous:T.Vector3;
 clock:()=>number;time:()=>number;clearFootInput:()=>void;
 berth:TransferRiderPort["berth"];floorProved:TransferRiderPort["floorProved"];
 capsuleClear:TransferRiderPort["capsuleClear"];seat:(id:string)=>RiderPose|null;
}){
 const {phys}=o;
 if(shared.has(phys)||!phys.capsule.isEnabled())throw Error("M02 transfer: original player slot unavailable");
 if(o.ids[0]===o.ids[1])throw Error("M02 transfer: duplicate vehicle slot");
 let attached:string|null=null,alive=true,lastStep=-1;
 let exitTarget:{id:string;point:RiderPose}|null=null;
 const same=(a:RiderPose,b:T.Vector3,e=.025)=>asVec(a).distanceTo(b)<=e;
 const read=():RiderPose=>{
   const a=phys.body.translation();return [a.x,a.y-.86,a.z];
 };
 const actor=()=>({position:read(),grounded:phys.grounded,mode:phys.capsule.isEnabled()?"walk":"ride",seat:attached} as const);
 const slot=makeTransferRider({...o,tick:o.clock,actor,attach:(id)=>{
   const pos=o.seat(id),b=o.berth(id);
   if(attached||!alive||!pos||!b||!same(b.door,o.point)||!same(read(),o.point)||
      !o.capsuleClear(b.door,pos))throw Error("M02 transfer: original seat path unproved");
   o.clearFootInput();phys.capsule.setEnabled(false);attached=id;
   // No world step here. Preverified travel from door to seat is handled by
   // tick() in normal fixed steps before controls may claim the owner.
 },release:(id,p)=>{
   if(!alive||attached!==id||!same(p,o.point)||!same(read(),o.point))
     throw Error("M02 transfer: avatar has not physically reached the apron");
   o.clearFootInput();o.point.copy(asVec(p));o.previous.copy(o.point);
   phys.finishSeatedRail(o.point);attached=null;exitTarget=null;
 }},o.ids);
 function tick(){
   if(!alive||!attached)return false;
   const count=o.clock();if(!Number.isSafeInteger(count)||count<=lastStep)throw Error("M02 transfer: duplicate original world step");
   if(exitTarget){
     const b=o.berth(attached);
     if(!b||b.tick!==count||b.vehicle!==attached||b.v!==0||!b.brake||!b.locked||!b.plate||
        (b.occupiedBy!==null&&b.occupiedBy!==attached)||!same(b.exit,asVec(exitTarget.point),.003)||
        !o.floorProved(exitTarget.point))return true; // no movement on an expired egress grant
   }
   const target=exitTarget?.point??o.seat(attached);if(!target)throw Error("M02 transfer: seat was lost");
   const a=read(),v=asVec(a),delta=asVec(target).sub(v);
   if(delta.length()>.0001)v.add(delta.setLength(Math.min(.042,delta.length())));
   const b=v.toArray() as RiderPose;
   if(!o.capsuleClear(a,b))throw Error("M02 transfer: seated pose path blocked");
   o.previous.copy(o.point);o.point.copy(v);phys.tickSeatedRail(v,o.time());lastStep=count;
   return true;
 }
 shared.add(phys);
 function prepareExit(id:string){
   const b=o.berth(id),p=o.seat(id);
   if(!alive||exitTarget||!p||!slot.canDrive(id)||!b||b.vehicle!==id||b.tick!==o.clock()||b.v!==0||
      !b.brake||!b.locked||!b.plate||(b.occupiedBy!==null&&b.occupiedBy!==id)||
      !o.floorProved(b.exit)||!o.capsuleClear(read(),b.exit))return false;
   exitTarget={id,point:b.exit};return true;
 }
 return {slot,tick,prepareExit,state:()=>({attached,enabled:phys.capsule.isEnabled(),lastStep}),
   canDrive:(id:string)=>{const p=o.seat(id);return alive&&!exitTarget&&!!p&&slot.canDrive(id)&&same(p,o.point,.005);},
   dispose:()=>{if(!alive||attached||!phys.capsule.isEnabled())return false;alive=false;shared.delete(phys);return true;}};
}
