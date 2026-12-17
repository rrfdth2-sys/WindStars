import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import work from "../../studio/examples/m02/silver-foothill-west-trunk-01.candidate.json";
import {compileFixedRailLane,type RailLine,type RailEdge} from "./rail-line";
import {railFrame} from "./rail-volume";
import type {RailPart} from "./rail-fixed-track";
import {auditReturnRunningHeads} from "./m02-return-seam";
import {mountReturnMeshes,prepareReturnMeshes} from "./m02-return-shared-mesh";
import {height} from "../land";
import {waters} from "./water/map";

type Lane=RailLine["routes"]["main"];
const point=new T.Vector3(0,1,0),down=point.clone().negate();
const vec=(a:number[])=>new T.Vector3(a[0],a[1],a[2]);
export function mountSilverWestPocket(scene:T.Scene,world:R.World,old:Lane,parts0:readonly RailPart[]){
 const [join,end]=work.ports;
 if(work.region!=="L0"||work.gaugeM!==1.06||work.links.length||work.stationAdded!==0||!join.closed||
   join.peer!=="m02.silver-foothills.west"||!end.closed)throw Error("Silver western isolation contract invalid");
 const ext=compileFixedRailLane("main",work.edges as unknown as RailEdge[],.16,6,0),shift=ext.lengthM;
 const reverse=(r:Lane)=>({...r,at:(s:number)=>{const q=r.at(r.lengthM-s);
   return {...q,tangent:[-q.tangent[0],-q.tangent[1],-q.tangent[2]] as const,bankRad:-q.bankRad};}});
 const oldReversed=reverse(old),a=railFrame(oldReversed.at(old.lengthM)),b=railFrame(ext.at(0));
 const gapM=a.p.distanceTo(b.p),tangentDot=a.f.dot(b.f),rollDot=a.u.dot(b.u);
 if(gapM>=.001||tangentDot<=.99985||rollDot<=.99985||a.p.distanceTo(vec(join.xyz))>=.001||
   Math.abs(shift-work.newLengthM)>1e-7)throw Error("Silver west measured steel does not fit the original route");
 const donor=parts0.filter(p=>p.id===old.at(0).edgeId&&p.kind==="steel"&&p.color===0xc1d4d3&&p.position.distanceTo(a.p)<1.03);
 if(donor.length<4)throw Error("Silver missing original donor steel");
 const before=donor.map(p=>world.createCollider(R.ColliderDesc.cuboid(p.size[0]/2,p.size[1]/2,p.size[2]/2)
   .setTranslation(p.position.x,p.position.y,p.position.z).setRotation(p.rotation)));
 const mounted=mountReturnMeshes(scene,world,prepareReturnMeshes(work.parts.map(p=>({
   id:p.id,positions:p.positions,indices:p.indices,color:p.role==="running-head"?0x9eacb3:p.role==="closed-physical-engineering-stop"?0xad633b:0x6d6257
 }))));
 const heads=work.parts.filter(p=>p.role==="running-head").map(p=>mounted.colliders.get(p.id)!);
 const bearings=work.parts.filter(p=>p.role==="real-founded-bent");
 if(bearings.length!==16)throw Error("Silver west missing engineered dry supports");
 for(const p of bearings){
   const x=p.positions.filter((_,i)=>i%3===0),y=p.positions.filter((_,i)=>i%3===1),z=p.positions.filter((_,i)=>i%3===2);
   const mid=(a:number[])=>a.reduce((sum,x)=>sum+x,0)/a.length,px=mid(x),pz=mid(z),ground=height(px,pz);
   if(!Number.isFinite(ground)||Math.min(...y)>ground+.025||waters.sample({x:px,y:ground+.05,z:pz},10.35,.035))
     throw Error("Silver west lost dry ground support: "+p.id);
 }
 const fit={before:oldReversed,after:ext,gapM,tangentDot,rollDot};
 const proof=(_i:number)=>{
   const native=auditReturnRunningHeads(world,fit,{before,after:heads});
   if(bearings.some(a=>{const c=mounted.colliders.get(a.id);return !c||!c.isValid()||!c.isEnabled()||c.isSensor();}))
     return {...native,proved:false,reason:"MISSING_DRY_PIER"};
   return native;
 };
 const inner=mounted.colliders.get(join.cap),stop=mounted.colliders.get(end.cap),innerMesh=mounted.root.getObjectByName(join.cap);
 const capProbe=(f:ReturnType<typeof railFrame>,c:R.Collider)=>world.castShape(f.p.clone().addScaledVector(f.u,1.456),f.q,
   f.f.clone().multiplyScalar(.95),new R.Cuboid(1.70,1.104,1.145),.022,1,true,undefined,undefined,undefined,undefined,p=>p.handle===c.handle);
 const read=proof(0),innerPhysical=!!inner&&!!capProbe(railFrame(oldReversed.at(old.lengthM-2.40)),inner),
   farPhysical=!!stop&&!!capProbe(railFrame(ext.at(shift-2.40)),stop);
 if(!stop||!inner||!innerMesh||!innerPhysical||!farPhysical||!read.proved)throw Error("Silver matched caps or support unproved: "+JSON.stringify({innerPhysical,farPhysical,read}));
 // Retire only the isolated receiving cap, never an existing world collider.
 world.removeCollider(inner,false);mounted.root.remove(innerMesh);world.updateSceneQueries();
 const inverted=reverse(ext),lane:Lane={...old,lengthM:shift+old.lengthM,berthM:shift+old.berthM,
   at:s=>s>=shift?old.at(s-shift):inverted.at(s)};
 const names=new Map([...mounted.colliders].map(([id,c])=>[c.handle,id]));
 before.forEach(c=>names.set(c.handle,"silver-original-rendered-running-head"));
 let readings=0;
 const cap=1.75;
 const wheels=(s:number)=>[s-.78,s+.78].every(k=>{
   if(k>=shift)return true;
   const f=railFrame(lane.at(k));
   return [-.53,.53].every(side=>{
     const o=f.p.clone().addScaledVector(f.right,side).addScaledVector(point,.38);
     const hit=world.castRayAndGetNormal(new R.Ray(o,down),.29,true,undefined,undefined,undefined,undefined,c=>heads.includes(c));
     readings++;
     return !!hit&&hit.normal.y>=.92&&Math.abs(hit.timeOfImpact-.174)<=.024;
   });
 });
 return {admitted:true,lane,shift,cap,stop,reads:[read],name:(c:R.Collider)=>names.get(c.handle),seams:[shift],
   proof,center:vec(end.xyz).toArray(),oldTerminalRetained:false,wheels,wheelReads:()=>readings,innerPhysical,farPhysical,bearings:bearings.length};
}
export type MountedSilverWestPocket=ReturnType<typeof mountSilverWestPocket>;
