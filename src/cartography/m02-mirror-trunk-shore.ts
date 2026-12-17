import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import shore from "../../studio/examples/m02/mirror-east-world-trunk-02-shore-span.candidate.json";
import {compileFixedRailLane,type RailEdge,type RailLine} from "./rail-line";
import {railFrame} from "./rail-volume";
import {auditReturnRunningHeads} from "./m02-return-seam";
import {prepareReturnMeshes,mountReturnMeshes} from "./m02-return-shared-mesh";
import {height,path} from "../land";
import {waters} from "./water/map";

type Lane=RailLine["routes"]["main"];
type Assembly=ReturnType<typeof mountReturnMeshes>;
const ids=(p:typeof shore.parts[number])=>p.role==="running-head";
const q=new T.Vector3(0,1,0),down=new T.Vector3(0,-1,0);
export function mountMirrorTrunkShore(scene:T.Scene,world:R.World,old:Lane,initial:Assembly,
  fromPort:string,oldBufferId:string,oldHeads:readonly R.Collider[]){
 const [start,end]=shore.ports,oldBuffer=initial.colliders.get(oldBufferId);
 if(shore.region!=="L0"||shore.gaugeM!==1.06||shore.routeLink!==false||shore.stationAdded!==0||!start.closed||
    start.peer!==fromPort||!end.closed||!end.cap||shore.conditionalCapReplacement!==oldBufferId||
    shore.source.at(-1)!=="24b14a635de4a07354af785095fff6468fb890f39eb06bfd3e9fda2b6daf83e2"||
    shore.bearingRecords.length!==4||!oldBuffer?.isValid()||!oldBuffer.isEnabled()||oldBuffer.isSensor())
   throw Error("Mirror shore missing fixed old and new ends");
 const extra=compileFixedRailLane("main",shore.edges as unknown as RailEdge[],.16,6,0);
 const a=railFrame(old.at(old.lengthM)),b=railFrame(extra.at(0));
 const gapM=a.p.distanceTo(b.p),tangentDot=a.f.dot(b.f),rollDot=a.u.dot(b.u);
 if(gapM>=.001||tangentDot<=.99985||rollDot<=.99985||Math.abs(extra.lengthM-shore.newLengthM)>1e-7||
   b.p.distanceTo(new T.Vector3(...start.xyz as [number,number,number]))>=.001)
   throw Error("Mirror shore join is not the previous actual cap datum");
 const protect=()=>{
   const points=[] as unknown[];
   for(let s=0;s<=extra.lengthM+1e-7;s+=.25){
     const f=railFrame(extra.at(s));
     for(const u of [-3,-1,0,1,3]){
       const {x,z}=f.p.clone().addScaledVector(f.right,u);
       points.push([height(x,z),path(x,z),waters.surface(x,z,10.35)]);
     }
   }
   return JSON.stringify(points);
 };
 const oldWorld=protect();
 const mounted=mountReturnMeshes(scene,world,prepareReturnMeshes(shore.parts.map(p=>({
   id:p.id,positions:p.positions,indices:p.indices,color:p.id===end.cap?0xad633b:ids(p)?0x9eacb3:0x6d6257
 }))));
 try{
   const heads=shore.parts.filter(ids).map(p=>mounted.colliders.get(p.id)!);
   const buffer=mounted.colliders.get(end.cap)!;
   const fit={before:old,after:extra,gapM,tangentDot,rollDot};
   const supports=shore.bearingRecords.map(rec=>mounted.colliders.get(rec.id));
   const proof=()=>{
     const steel=auditReturnRunningHeads(world,fit,{before:oldHeads,after:heads});
     if(supports.some(c=>!c||!c.isValid()||world.getCollider(c.handle)!==c||c.isSensor()||!c.isEnabled()))
       return {...steel,proved:false,reason:"SHORE_DRY_BEARING_UNAVAILABLE"};
     return steel;
   };
   const probeCap=(f:ReturnType<typeof railFrame>,c:R.Collider)=>world.castShape(f.p.clone().addScaledVector(q,1.456),
     f.q,f.f.clone().multiplyScalar(1.0),new R.Cuboid(1.70,1.104,1.145),.022,1,true,
     undefined,undefined,undefined,undefined,p=>p.handle===c.handle);
   const oldCapPhysical=!!probeCap(railFrame(old.at(old.lengthM-2.35)),oldBuffer);
   const capPhysical=!!buffer&&buffer.isEnabled()&&!buffer.isSensor()&&!!probeCap(railFrame(extra.at(extra.lengthM-2.35)),buffer);
   let bearings=0;
   for(const rec of shore.bearingRecords){
     const part=shore.parts.find(p=>p.id===rec.id),owner=mounted.colliders.get(rec.id);
     if(!owner?.isValid()||owner.isSensor()||!part)throw Error("Missing dry bearing "+rec.id);
     const f=b.p.clone().addScaledVector(b.f,rec.center).addScaledVector(b.right,rec.side);
     const floor=height(f.x,f.z);
     const below=world.castRay(new R.Ray(f.clone().addScaledVector(q,.30),down),4,true,undefined,
       undefined,undefined,undefined,p=>p.handle===owner.handle);
     const min=Math.min(...part.positions.filter((_,i)=>i%3===1));
     const wet=waters.sample({x:f.x,y:floor+.05,z:f.z},10.35,.035);
     if(!below||!Number.isFinite(floor)||min>floor+.025||wet)throw Error("Missing native dry support "+rec.id);
     bearings++;
   }
   const seam=proof(),oldCapMesh=initial.root.getObjectByName(oldBufferId);
   if(!seam.proved||!oldCapPhysical||!capPhysical||bearings!==4||!oldCapMesh||
     oldWorld!==protect())throw Error("Shore trial keeps original cap: protection, native support or replacement proof failed");
   // Only retire this authorized visible/native pair, after all engineering
   // witnesses were gathered with both physical caps still present.
   world.removeCollider(oldBuffer,false);initial.root.remove(oldCapMesh);world.updateSceneQueries();
   const names=new Map([...mounted.colliders].map(([name,c])=>[c.handle,name]));
   return {extra,buffer,heads,proof,bearings,oldCapPhysical,capPhysical,oldUnchanged:oldWorld===protect(),
     name:(c:R.Collider)=>names.get(c.handle),proofAtM:old.lengthM};
 }catch(e){
   for(const c of mounted.colliders.values())if(c.isValid())world.removeCollider(c,false);
   scene.remove(mounted.root);world.updateSceneQueries();throw e;
 }
}
