import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import {compileFixedRailLane,type RailEdge,type RailLine,type RailVec} from "../../src/cartography/rail-line";
import {mountRailTrack} from "../../src/cartography/rail-fixed-track";
import {railFrame} from "../../src/cartography/rail-volume";
import type {Physics} from "../../src/physics";

export type Batch={schema:string;id:string;donor:string;expectedStart:RailVec;expectedTangent:RailVec;gaugeM:number;
 regions:readonly {id:string;edges:readonly RailEdge[]}[];portAuthority:false};
type Region=Batch["regions"][number];
const exactFrame=(a:{position:RailVec;tangent:RailVec},position:RailVec,tangent:RailVec)=>
 [...position,...tangent].every(Number.isFinite)&&
 new T.Vector3(...a.position).distanceTo(new T.Vector3(...position))<=1e-7&&
 Math.abs(new T.Vector3(...tangent).length()-1)<=1e-8&&
 new T.Vector3(...a.tangent).dot(new T.Vector3(...tangent))>=.999999;
function compileRegions(id:string,source:readonly Region[]){
 const lane=compileFixedRailLane("main",source.flatMap(r=>r.edges),.18,6,6,14);
 const byId=new Map(lane.edges.map(e=>[e.id,e]));
 const regions=source.map(r=>({id:r.id,s0:byId.get(r.edges[0].id)!.s0,s1:byId.get(r.edges[r.edges.length-1].id)!.s1}));
 const line:RailLine={schema:"windstars.rail.gameplay.v1",id,gaugeM:1.06,maxGrade:.18,
  routes:{main:lane,siding:lane},switchM:lane.lengthM,homeM:6};
 return {line,regions};
}
export function compileUndergroundBatch(q:Batch){
 if(q.schema!=="windstars.forge.underground-batch.v1"||q.portAuthority!==false||q.gaugeM!==1.06||
   q.regions.length<2||q.regions.length>8||new Set(q.regions.map(x=>x.id)).size!==q.regions.length||
   q.regions.some(r=>r.edges.length<1||r.edges.length>24))throw Error("Invalid sealed underground batch");
 const out=compileRegions(q.id,q.regions);
 if(!exactFrame(out.line.routes.main.at(0),q.expectedStart,q.expectedTangent))throw Error("Measured donor pin differs");
 return out;
}
// Compose work packages before mounting; reject mismatched ownership/frames
// before adding any colliders. Internal boundaries are not operational ports.
export function compileUndergroundChain(id:string,batches:readonly Batch[]){
 if(!id||batches.length<2||batches.length>3||new Set(batches.map(b=>b.id)).size!==batches.length)
  throw Error("Invalid isolated work package chain");
 const before=batches.map(compileUndergroundBatch);
 const all=batches.flatMap(b=>b.regions);
 if(new Set(all.map(r=>r.id)).size!==all.length)throw Error("Duplicated construction region");
 const joins:number[]=[];
 let total=0;
 for(let i=0;i<before.length;i++){
  const lane=before[i].line.routes.main;
  total+=lane.lengthM;
  if(i===before.length-1)break;
  const next=batches[i+1];
  if(next.donor!==batches[i].id||!exactFrame(lane.at(lane.lengthM),next.expectedStart,next.expectedTangent))
   throw Error("Isolated package joint ownership/frame mismatch");
  joins.push(total);
 }
 return {...compileRegions(id,all),joins};
}
export function installUndergroundBatch(q:Batch,phys:Physics,scene:T.Scene){
 return mountCompiled(compileUndergroundBatch(q),phys,scene);
}
export function installUndergroundChain(id:string,batches:readonly Batch[],phys:Physics,scene:T.Scene){
 const ready=compileUndergroundChain(id,batches);
 return {...mountCompiled(ready,phys,scene),joins:ready.joins};
}
function mountCompiled({line,regions}:ReturnType<typeof compileRegions>,phys:Physics,scene:T.Scene){
 const lane=line.routes.main;
 const root=new T.Group();root.name=line.id;scene.add(root);
 const steel=new Set<number>(),footing=new Set<number>(),roadbed=new Set<number>(),boxes=new Map<number,T.Matrix4[]>();
 const stamp=(p:T.Vector3,r:T.Quaternion,s:RailVec,color:number)=>{
  const c=phys.world.createCollider(R.ColliderDesc.cuboid(s[0]/2,s[1]/2,s[2]/2).setRotation(r).setTranslation(p.x,p.y,p.z));
  const list=boxes.get(color)??[];list.push(new T.Matrix4().compose(p,r,new T.Vector3(...s)));boxes.set(color,list);return c.handle;
 };
 mountRailTrack(line,[],()=>false,true,null,p=>{if(p.kind!=="support"){
   const c=stamp(p.position,p.rotation,p.size,p.color);if(p.kind==="steel")steel.add(c);
 }},root);
 const at=(s:number,x:number,y:number,size:RailVec,color:number)=>{
   const f=railFrame(lane.at(s));return stamp(f.p.clone().addScaledVector(f.right,x).addScaledVector(f.u,y),f.q,size,color);
 };
 for(const r of regions){
  const n=Math.ceil((r.s1-r.s0)/.35),ds=(r.s1-r.s0)/n;
  for(let i=0;i<n;i++){
   const s=r.s0+(i+.5)*ds;
   footing.add(at(s,0,-1.42,[ds+.13,.55,5.65],0x454951));
   roadbed.add(at(s,0,-.78,[ds+.14,.96,5.48],0x4c5256));
   at(s,0,-.372,[ds+.14,.13,2.35],0x61594d);
   for(const side of [-1,1])at(s,side*2.40,1.40,[ds+.25,3.60,.49],0x485050);
   at(s,0,3.58,[ds+.28,.58,5.10],0x40494b);
  }
 }
 const buffers=[0,lane.lengthM].map(s=>at(s,0,1.3,[.32,3.20,4.1],0x43494e));
 const g=new T.BoxGeometry(1,1,1);
 for(const [c,items] of boxes){
  const inst=new T.InstancedMesh(g,new T.MeshLambertMaterial({color:c}),items.length);
  items.forEach((m,i)=>inst.setMatrixAt(i,m));inst.computeBoundingSphere();root.add(inst);
 }
 phys.world.updateSceneQueries();
 return {line,regions,steel,footing,roadbed,buffers,partCount:[...boxes.values()].reduce((n,r)=>n+r.length,0)};
}
