// Optional exact running heads, backed only by the existing QA10 visible steel.
// Keep one collider per edge, not one body per sleeper or a hidden track slab.
import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import {prepareReturnMeshes} from "./m02-return-shared-mesh";
import {railFrame,railSteels,railHeadTopM,bogieOffsets} from "./rail-volume";
import type {RailLine} from "./rail-line";
import type {RailPart} from "./rail-fixed-track";

export function mountMeasuredRunningHeads(world:R.World,line:RailLine,parts:readonly RailPart[]){
 const lane=line.routes.main,head=railSteels.at(-1)!;
 const geometry=new T.BoxGeometry(1,1,1),position=geometry.getAttribute("position"),triangles=geometry.getIndex()!;
 const m=new T.Matrix4(),point=new T.Vector3();
 let pieces=0;
 const batch=prepareReturnMeshes(lane.edges.map(edge=>{
   const vertices:number[]=[],indices:number[]=[];
   for(const part of parts){
     if(part.id!==edge.id||part.kind!=="steel"||part.color!==head.color)continue;
     if(part.size[1]!==head.height||part.size[2]!==head.width)throw Error("M02 unexpected visible head section");
     const base=vertices.length/3;
     m.compose(part.position,part.rotation,new T.Vector3(...part.size));
     for(let i=0;i<position.count;i++){
       point.fromBufferAttribute(position,i).applyMatrix4(m);
       vertices.push(point.x,point.y,point.z);
     }
     for(let i=0;i<triangles.count;i++)indices.push(triangles.getX(i)+base);
     pieces++;
   }
   return {id:edge.id,positions:vertices,indices,color:head.color};
 }));
 geometry.dispose();
 const handles=new Set(batch.map(item=>world.createCollider(
    R.ColliderDesc.trimesh(item.positions,item.indices)).handle));
 world.updateSceneQueries();
 let checks=0,maxErrorM=0;
 const wheel=(s:number)=>{
   const frame=railFrame(lane.at(s));
   for(const sign of [-1,1]){
     const start=frame.p.clone().addScaledVector(frame.right,sign*line.gaugeM/2).addScaledVector(frame.u,.38);
     const query=new R.Ray(start,frame.u.clone().negate());
     const hit=world.castRayAndGetNormal(query,.29,true,undefined,undefined,undefined,undefined,
       c=>handles.has(c.handle)&&c.isEnabled()&&!c.isSensor());
     checks++;
     if(!hit||frame.u.dot(hit.normal)<.92)return false;
     const error=Math.abs(hit.timeOfImpact-(.38-railHeadTopM));
     maxErrorM=Math.max(maxErrorM,error);
     if(error>.024)return false;
   }
   return true;
 };
 // Prove both rails over the traversable extent before advertising the line.
 const from=lane.at(0),end=lane.lengthM;
 if(!from.edgeId||handles.size!==lane.edges.length)throw Error("M02 rail registration incomplete");
 const count=Math.ceil((end-.04)/.075);
 for(let i=0;i<=count;i++){
   const at=.02+(end-.04)*i/count;
   if(!wheel(at))throw Error("M02 running-head gap at "+at.toFixed(3)+" m");
 }
 const initial=checks;
 return {supports:(s:number)=>bogieOffsets.every(b=>s+b>=0&&s+b<=end&&wheel(s+b)),
   measurements:()=>({pieces,colliders:handles.size,preflight:initial,inMotion:checks-initial,maxErrorM})};
}

