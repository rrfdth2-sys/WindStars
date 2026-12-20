import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import bank from "../../studio/examples/m02/jade-s43-return-jade-bank-south.candidate.json";
import pine from "../../studio/examples/m02/jade-s43-return-jade-pine-bypass.candidate.json";
import outer from "../../studio/examples/m02/jade-s43-return-jade-bank-south-outer.candidate.json";
import {compileFixedRailLane,type RailEdge,type RailLine} from "./rail-line";
import {railFrame} from "./rail-volume";
import type {RailPart} from "./rail-fixed-track";
import {auditReturnRunningHeads} from "./m02-return-seam";
import {prepareReturnMeshes,mountReturnMeshes} from "./m02-return-shared-mesh";
type Lane=RailLine["routes"]["main"];
export const jadeBankRequested=import.meta.env.VITE_WS_U01_JADE_BANK_NEXT==="1";

/** Existing route never changes. Its previous berth remains a station. Only
 * the opted-in owner's sampler gains a private piece at negative old s. */
export function mountJadeBankExtension(world:R.World,scene:T.Scene,old:Lane,parts0:readonly RailPart[]){
 if(!jadeBankRequested)throw Error("Jade bank extension not enabled");
 const g=bank.geometry,f=outer.geometry,q=pine.geometry;
 if(g.links.length||f.links.length||q.links.length||g.gaugeM!==1.06||f.gaugeM!==1.06||q.gaugeM!==1.06||
   [...g.sockets,...f.sockets,...q.sockets].some(s=>s.lockedClosed!==true)||g.sockets[0].peer!=="m02.jade-west-return.future-west"||
   f.sockets[0].peer!==g.sockets[1].id||q.sockets[0].peer!==f.sockets[1].id)throw Error("Jade bank unopened geometry pin mismatch");
 const piece=(edges:unknown)=>compileFixedRailLane("main",edges as readonly RailEdge[],.16,6,0);
 const near=piece(g.edges),far=piece(f.edges),tip=piece(q.edges),shift=near.lengthM+far.lengthM+tip.lengthM;
 if(Math.abs(near.lengthM-g.lengthM)>1e-7||Math.abs(far.lengthM-f.lengthM)>1e-7||Math.abs(tip.lengthM-q.lengthM)>1e-7)throw Error("Jade bank arc length mismatch");
 const reverse=(a:Lane,span=a.lengthM):Lane=>({...a,lengthM:span,at:s=>{
   const q=a.at(span-s);
   return {...q,tangent:[-q.tangent[0],-q.tangent[1],-q.tangent[2]],bankRad:-q.bankRad};
 }});
 // From the original West rail into the extension, its stock sampler is
 // reversed only for the rail-end witness. No saved origin is remapped.
 const originalEnd=reverse(old,.84);
 const joined=(before:Lane,after:Lane)=>{
   const a=railFrame(before.at(before.lengthM)),b=railFrame(after.at(0));
   const gapM=a.p.distanceTo(b.p),tangentDot=a.f.dot(b.f),rollDot=a.u.dot(b.u);
   if(gapM>.001||tangentDot<.99985||rollDot<.99985)throw Error("Jade bank fitted steel mismatch");
   return {before,after,gapM,tangentDot,rollDot};
 };
 const fits=[joined(originalEnd,near),joined(near,far),joined(far,tip)];
 const o=old.at(0).position,prefix=old.at(0).edgeId;
 // Original rail render stock previously had only a berth limit; mate with
 // collider counterparts of these same native mesh pieces. Do not repaint.
 const heads0=parts0.filter(p=>p.id===prefix&&p.kind==="steel"&&p.color===0xc1d4d3&&p.position.distanceTo(new T.Vector3(...o))<.96)
  .map(p=>world.createCollider(R.ColliderDesc.cuboid(p.size[0]/2,p.size[1]/2,p.size[2]/2)
   .setTranslation(p.position.x,p.position.y,p.position.z).setRotation(p.rotation)));
 const adapt=(p:typeof g.parts[number]|typeof f.parts[number]|typeof q.parts[number])=>({id:p.id,positions:p.vertices.flat(),indices:p.indices,
   color:p.role==="running-head"?0x82939c:p.role==="formation"?0x756957:0x685a4a});
 const mounted=mountReturnMeshes(scene,world,prepareReturnMeshes([...g.parts,...f.parts,...q.parts].map(adapt)));
 const rail=(p:readonly {id:string;role:string}[])=>p.filter(q=>q.role==="running-head").map(q=>mounted.colliders.get(q.id)!);
 const sets=[heads0,rail(g.parts),rail(f.parts),rail(q.parts)],proof=(i:number)=>auditReturnRunningHeads(world,fits[i],{before:sets[i],after:sets[i+1]});
 const reads=fits.map((_,i)=>proof(i)),admitted=reads.every(r=>r.proved)&&import.meta.env.VITE_WS_U01_JADE_BANK_WITHHOLD!=="1";
 const chooser=(s:number)=>{
   if(s>=shift)return old.at(s-shift);
   if(s>=far.lengthM+tip.lengthM)return reverse(near).at(s-far.lengthM-tip.lengthM);
   if(s>=tip.lengthM)return reverse(far).at(s-tip.lengthM);
   return reverse(tip).at(s);
 };
 const lane:Lane={...old,lengthM:shift+old.lengthM,berthM:shift+old.berthM,at:chooser};
 // Whole-game contact (not the Forge proxy rig): a retained pine
 // cylinder stops the real rider shell at s=3.1071004. Place the new
 // construction buffer on its own supported steel, upstream of that stop.
 // Local arc is increasing away from the external endpoint.
 const workLimitM=3.30;
 const closed=railFrame(admitted?lane.at(1.72):old.at(.19));
 const center=closed.p.clone().addScaledVector(closed.u,.65);
 const visible=new T.Mesh(new T.BoxGeometry(.18,.95,1.58),new T.MeshLambertMaterial({color:0xaf613b}));
 visible.name=admitted?"m02.jade-bank.true-outer-stop":"m02.jade-bank.old-closed-receiver";
 visible.position.copy(center);visible.quaternion.copy(closed.q);scene.add(visible);
 const stop=world.createCollider(R.ColliderDesc.cuboid(.09,.475,.79).setTranslation(center.x,center.y,center.z).setRotation(closed.q));
 world.updateSceneQueries();
 const names=new Map([...mounted.colliders].map(([id,c])=>[c.handle,id]));
 for(const c of heads0)names.set(c.handle,"original-rendered-railhead-mate");
 names.set(stop.handle,visible.name);
 return {admitted,lane,shift,cap:workLimitM,stop,reads,name:(c:R.Collider)=>names.get(c.handle),seams:[shift,far.lengthM+tip.lengthM,tip.lengthM],proof,center:center.toArray(),oldTerminalRetained:!admitted};
}
export type MountedJadeBank=ReturnType<typeof mountJadeBankExtension>;
