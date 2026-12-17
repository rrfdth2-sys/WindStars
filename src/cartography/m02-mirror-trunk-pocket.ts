import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import work from "../../studio/examples/m02/mirror-east-world-trunk-01.candidate.json";
import {compileFixedRailLane,type RailEdge,type RailLine} from "./rail-line";
import type {RailPart} from "./rail-fixed-track";
import {railFrame} from "./rail-volume";
import {auditReturnRunningHeads} from "./m02-return-seam";
import type {mountMirrorTrunkShore} from "./m02-mirror-trunk-shore";
import {prepareReturnMeshes,mountReturnMeshes} from "./m02-return-shared-mesh";

type Lane=RailLine["routes"]["main"];
export function mountMirrorTrunkPocket(scene:T.Scene,world:R.World,old:Lane,original:readonly RailPart[],mountShore?:typeof mountMirrorTrunkShore){
 const [join,end]=work.ports;
 if(work.gaugeM!==1.06||work.stationAdded!==0||work.routeLink!==false||join.peer!=="m02.mirror-lake.east"||
   !join.closed||!end.closed||!end.cap||!work.parts.some(p=>p.id===end.cap&&p.role==="closed-physical-engineering-stop"))
   throw Error("Mirror engineering pocket has no physical closure");
 const next=compileFixedRailLane("main",work.edges as unknown as RailEdge[],.16,6,0);
 const s=old.lengthM,origin=railFrame(old.at(s)),target=railFrame(next.at(0));
 const gapM=origin.p.distanceTo(target.p),tangentDot=origin.f.dot(target.f),rollDot=origin.u.dot(target.u);
 if(Math.abs(next.lengthM-work.newLengthM)>1e-7||gapM>=.001||tangentDot<=.99985||rollDot<=.99985||
   target.p.distanceTo(new T.Vector3(...join.xyz as [number,number,number]))>=.001)
   throw Error("Mirror engineering pocket drifted from the original terminal");
 const fit={before:old,after:next,gapM,tangentDot,rollDot};
 // The legacy steel is drawn from actual RailPart beams without native heads.
 // Use exact same poses and dimensions on only the donor's last 1m.
 const donor=original.filter(p=>p.id===old.at(s).edgeId&&p.kind==="steel"&&p.color===0xc1d4d3&&
   p.position.distanceTo(origin.p)<1.03);
 if(donor.length<4)throw Error("Original visible Mirror running heads are missing");
 // The old terminal is the straight, horizontal mate from the survey.
 const donorStockStartM=s+Math.min(...donor.map(p=>p.position.clone().sub(origin.p).dot(origin.f)-p.size[0]/2));
 const before=donor.map(p=>world.createCollider(R.ColliderDesc.cuboid(p.size[0]/2,p.size[1]/2,p.size[2]/2)
   .setTranslation(p.position.x,p.position.y,p.position.z).setRotation(p.rotation)));
 const live=mountReturnMeshes(scene,world,prepareReturnMeshes(work.parts.map(p=>({
   id:p.id,positions:p.positions,indices:p.indices,color:p.role==="running-head"?0x9eacb3:p.id===end.cap?0xad633b:0x6d6257
 }))));
 const after=work.parts.filter(p=>p.role==="running-head").map(p=>live.colliders.get(p.id)!);
 const buffer=live.colliders.get(end.cap)!;
 world.updateSceneQueries();
 const proof=()=>auditReturnRunningHeads(world,fit,{before,after});
 const native=proof();
 if(!native.proved||!buffer?.isValid()||buffer.isSensor()||!buffer.isEnabled())
   throw Error("Mirror engineering pocket real steel validation failed: "+JSON.stringify(native));
 const trial=mountShore?.(scene,world,next,live,end.id,end.cap,after);
 const shoreAtM=s+next.lengthM,lengthM=shoreAtM+(trial?.extra.lengthM??0),stopM=lengthM-1.75;
 const lane:Lane={...old,berthM:stopM,lengthM,at:k=>k<=s?old.at(k):trial&&k>=shoreAtM?trial.extra.at(k-shoreAtM):next.at(k-s)};
 return {lane,s,stopM,proof,buffer:trial?.buffer??buffer,after,donorStockStartM,trial,shoreAtM,
   wheelOwners:(k:number)=>trial&&k>=shoreAtM?trial.heads:after,
   name:(c:R.Collider)=>trial?.name(c)??[...live.colliders].find(([,p])=>p.handle===c.handle)?.[0]};

}
export type MountedMirrorTrunkPocket=ReturnType<typeof mountMirrorTrunkPocket>;
