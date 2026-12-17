/** Reversible bounded retrofit of one 5 m S43 window in a measured straight
 * gallery. The original route stationing remains in its immutable donor;
 * the local reverse coordinate is for the loaded trip only. No global grant. */
import * as T from "three";
import type R from "@dimforge/rapier3d-compat";
import type {RailLine,RailVec} from "./rail-line";
import {createS43Carrier} from "./m02-s43-carrier";
import {makeS43ScopedRoute,s43GuardM,type S43Side} from "./m02-s43-scoped-route";
import type {RailProbe} from "./rail-cart";
import {railFrame} from "./rail-volume";
type Lane=RailLine["routes"]["main"];
export function mountSideShaftTurnout(o:{
 world:R.World;scene:T.Scene;id:string;vehicleId:string;old:Lane;branch:Lane;takeoffM:number;
}){
 const old=o.old,join=old.lengthM-o.takeoffM,windowM=5;
 const stock:Lane={...old,at:s=>{
   const p=old.at(old.lengthM-s);
   return {...p,tangent:p.tangent.map(n=>-n) as unknown as RailVec,bankRad:-p.bankRad};
 }};
 if(!Number.isFinite(o.takeoffM)||join<2*s43GuardM||o.takeoffM<windowM+s43GuardM||
    o.branch.lengthM<windowM+s43GuardM)throw Error("No reserved dry S43 window");
 const sleeve=createS43Carrier({...o,old:stock,startM:join,prefix:o.id+".",segments:55,bothArms:true});
 const assembly=sleeve.carriers().engage();
 const steel=new Set(assembly.rows.map(r=>r.c.handle));
 // The S43 slot is kept in the existing stock corridor, not an independent
 // straight-through lane. The actuator must physically match either exit.
 const far=join+windowM+s43GuardM;
 let dispatch:RailProbe=()=>({freeM:0,blockerId:o.id+".unbound"});
 const observer=()=>assembly.observe();
 const forward:RailProbe=(a,b,k)=>dispatch(a,b,k);
 const control=makeS43ScopedRoute({vehicleId:o.vehicleId,stock,west:o.branch,joinM:join,
   testEndM:join+o.branch.lengthM,carrierEndM:windowM,nativeReceiverOnly:true,reseatReverse:true,
   observer,nativeThrow:assembly.nativeThrow,stockProbe:forward,westProbe:forward});
 const spans=[
   {stationM:join-s43GuardM,guard:"common"},
   {stationM:far,guard:"branch"}
 ];
 const gallery={...stock,edges:[],lengthM:join+o.branch.lengthM,berthM:join+o.branch.lengthM,
   at:(s:number)=>s<join?stock.at(s):o.branch.at(s-join)};
 function probe(a:number,b:number,key:"main"|"siding"){
   if(Math.max(a,b)<join-s43GuardM||Math.min(a,b)>far)return dispatch(a,b,key);
   if(Math.max(a,b)>join-s43GuardM&&control.view().selected!=="west")
     return {freeM:0,blockerId:o.id+".not-set"};
   return control.safeProbe(a,b,key);
 }
 function set(s:S43Side){return control.command(s)}
 const lock=()=>({...control.view(),stage:assembly.stage,real:observer()});
 return {gallery,stock,join,windowM,far,spans,steel,assembly,observer,set,lock,probe,
   atStock:(s:number)=>railFrame(stock.at(s)),bind:(query:RailProbe)=>{dispatch=query;},
   update:(h:number,q:Parameters<typeof assembly.update>[1])=>{
     assembly.update(h,q);
     // Keep real occupancy while the car is in the guarded section; take
     // a new reading at a reverse stop beyond the branch before approaching.
     if(q.s<far+1||q.v===0&&q.arm==="brake"&&q.s<join+o.branch.lengthM||assembly.stage!=="dock")
       control.refresh();
   }};
}
