import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import type {Physics} from "../physics";
import {height} from "../land";
import {readPineInspection} from "../world/scenery";
import pineTrial from "../../studio/examples/m02/jade-s43-return-pine-490-transplant.candidate.json";
import spec from "./m02-west-rev2-inspection.json";
import {compileFixedRailLane,type RailEdge} from "./rail-line";
import {railFrame} from "./rail-volume";
import {mountReturnMeshes,prepareReturnMeshes,type ReturnMesh} from "./m02-return-shared-mesh";

type XYZ=[number,number,number];
type Part={id:string;role:string;vertices:XYZ[];indices:number[]};
type Slice={edges:RailEdge[];parts:Part[];lengthM:number;gaugeM:number;links?:unknown[]};
const V=T.Vector3;
const limited=512;
const pos=(c:R.Collider)=>new V().copy(c.translation());
const oldPine=new V(124.8978500366,11.6552534103,216.8082580566);
const movedPine=new V(...pineTrial.selected.collider as XYZ);
const oldBumper=new V(125.8486786,10.5047998,215.8357697);
const hash=(b:ArrayBuffer)=>crypto.subtle.digest("SHA-256",b).then(x=>Array.from(new Uint8Array(x),v=>v.toString(16).padStart(2,"0")).join(""));
const fail=(why:string):never=>{throw Error("West Rev2 inspection: "+why);};
const body=new R.Cuboid(1.70,(2.56-.352)/2,1.145);
function get(world:R.World,point:T.Vector3,shape:R.ShapeType){
 const found:R.Collider[]=[];
 world.forEachCollider(c=>{if(c.shapeType()===shape&&pos(c).distanceTo(point)<.001&&c.isEnabled()&&!c.isSensor())found.push(c);});
 return found;
}
/** The caller already mounted the untouched protected branch and its proven
 * removable stop. There is deliberately no rail registration or movement. */
export async function inspectM02WestRev2(phys:Physics,scene:T.Scene,canvas:HTMLCanvasElement){
 const {world}=phys,ids=new Set<string>();
 // Complete native-ready validation must happen before any scene attachment.
 const sections=await Promise.all(spec.map(async item=>{
   const r=await fetch("./v01f/west-inspect/"+item.id+".json",{redirect:"error",mode:"same-origin"});
   if(!r.ok)fail("missing exact part "+item.id);
   const raw=await r.arrayBuffer();
   if(raw.byteLength>720000||await hash(raw)!==item.sha256)fail("geometry hash or size mismatch "+item.id);
   const j=JSON.parse(new TextDecoder().decode(raw)),g=(j.geometry??j.bridge??j.rail) as Slice,p=(g?.parts??j.parts) as Part[];
   if(!g||g.gaugeM!==1.06||g.links?.length||!Array.isArray(p)||!p.length||p.length>1000)fail("unsupported section "+item.id);
   const edges=item.reverse?g.edges.slice().reverse().map(q=>({...q,points:q.points.slice().reverse() as unknown as typeof q.points})):g.edges;
   const track=compileFixedRailLane("main",edges,.16,6,0);
   if(Math.abs(track.lengthM-g.lengthM)>.001)fail("unmeasured path "+item.id);
   const batch=p.map((z):ReturnMesh=>{
     if(ids.has(z.id)||typeof z.role!=="string"||!z.vertices.every(v=>v.length===3&&v.every(Number.isFinite)))fail("mesh contract "+z.id);
     ids.add(z.id);return {id:z.id,positions:z.vertices.flat(),indices:z.indices,color:0x706253};
   });
   const groups:ReturnType<typeof prepareReturnMeshes>[]=[];
   for(let k=0;k<batch.length;k+=limited)groups.push(prepareReturnMeshes(batch.slice(k,k+limited)));
   return {item,track,groups,cuts:j.cut?.triangles?.length??j.geometry?.cut?.patch?.length??0};
 }));
 for(let k=1;k<sections.length;k++){
   const old=sections[k-1].track,prev=railFrame(old.at(old.lengthM)),next=railFrame(sections[k].track.at(0));
   if(prev.p.distanceTo(next.p)>.001||prev.f.dot(next.f)<.99985)fail("unjoined real frame "+k);
 }
 const positionBefore=new V().copy(phys.body.translation()),oldCenter=phys.center;
 const center=oldCenter.split(",").map(Number);
 const restore=center.length===2&&center.every(Number.isFinite)?new V(center[0]*32+16,positionBefore.y,center[1]*32+16):positionBefore;
 const priorTerrain=sections.flatMap(s=>[0,.5,1].map(x=>{const p=s.track.at(s.track.lengthM*x).position;return [p[0],p[2],height(p[0],p[2])];}));
 const mounted:{root:T.Group;colliders:Map<string,R.Collider>}[]=[],transient=new Set<number>();
 const never=()=>get(world,oldBumper,R.ShapeType.Cuboid);
 const oldGuard=never();if(oldGuard.length!==1)fail("original physical test bumper missing before inspection");
 let positive:unknown;
 try{
   for(const s of sections)for(const g of s.groups){
     if(s.item.id==="jade-bank-pine-gap")continue; // exact same steel already in the active proven Jade branch; no re-mount.
     const q=mountReturnMeshes(scene,world,g,true);mounted.push(q);
     for(const c of q.colliders.values())transient.add(c.handle);
   }
   if(transient.size<1800)fail("missing real mounted structure");
   const blocked:unknown[]=[],groundRays:unknown[]=[];
   let total=0;
   const oldObstacle=(c:R.Collider)=>!transient.has(c.handle)&&c.handle!==phys.capsule.handle&&c.isEnabled()&&!c.isSensor();
   for(const s of sections.filter(q=>["middle-jade-rock-span-rev2","jade-final-west-closure","jade-protected-short-bore-rev2","jade-bank-pine-gap"].includes(q.item.id))){
     // Only the distinct old-scene question: a few old-world samples, not
     // re-running the pre-existing 1668 detached geometry sweeps.
     for(const m of [.08,1.25,Math.min(s.track.lengthM-.2,3.3),s.track.lengthM*.5,s.track.lengthM-1.25]){
       const f=railFrame(s.track.at(m));
       phys.stream(f.p);world.updateSceneQueries();
       const hit=world.intersectionWithShape(f.p.clone().addScaledVector(f.u,(2.56+.352)/2),f.q,body,
         undefined,undefined,undefined,undefined,oldObstacle);
       total++;
       const terrainHandles=new Set([...phys.chunks.values()].flatMap(g=>g.length?[g[0].handle]:[]));
       const air=f.p.clone().add(new V(0,22,0));
       const floor=world.castRay(new R.Ray(air,new V(0,-1,0)),42,true,undefined,undefined,undefined,undefined,
        c=>terrainHandles.has(c.handle)&&c.isEnabled()&&!c.isSensor());
       if(!floor)fail("missing actual unchanged terrain ray "+s.item.id);
       const oldTerrainY=air.y-(floor??fail("missing physical terrain result")).timeOfImpact;
       groundRays.push({section:s.item.id,m,oldTerrainY,terrainAboveRailM:oldTerrainY-f.p.y,
         aboveActualChassisLowerM:oldTerrainY-f.p.y-.352,track:[f.p.x,f.p.y,f.p.z]});
       if(hit){
         let owner=hit.handle===oldGuard[0].handle?"m02.jade-bank.true-outer-stop":"existing-world-solid";
         for(const [key,group] of phys.chunks)if(group.some(c=>c.handle===hit.handle))owner=(group[0].handle===hit.handle?"terrain.":"nature.")+key;
         blocked.push({section:s.item.id,m,xyz:f.p.toArray(),owner,center:pos(hit).toArray(),kind:hit.shapeType()});
       }
     }
   }
   phys.stream(oldPine);world.updateSceneQueries();
   const moved=import.meta.env.VITE_WS_U01_WEST_PINE_TRANSPLANT==="1",trees=get(world,moved?movedPine:oldPine,R.ShapeType.Cylinder),
      rejected=get(world,moved?oldPine:movedPine,R.ShapeType.Cylinder),render=readPineInspection();
   if(trees.length!==1||rejected.length||never()[0]?.handle!==oldGuard[0].handle)fail("pinned single native tree or prior physical bumper lost");
   if(!render||render.model!==pineTrial.sameAsset.model||render.duplicatesAtOldRoot!==(moved?0:1)||
      !render.parts.some(q=>q.model==="CommonTree_1")||render.parts.some(q=>new V(...q.matrixRoot as XYZ).distanceTo(new V(...render.matrixRoot as XYZ))>.001)||
      Math.abs(trees[0].halfHeight()-pineTrial.sameAsset.colliderHalfHeightM)>.001||
      Math.abs(trees[0].radius()-pineTrial.sameAsset.colliderRadiusM)>.001)
      fail("actual rendered instance and native collider do not agree");
   positive={partsValidated:ids.size,mountedTransient:transient.size,total,blocked,groundRays,terrainSources:priorTerrain,
    pine:{center:pos(trees[0]).toArray(),chunk:"3,6",moved,duplicatesAtOtherSite:rejected.length,render},physicalOldBumper:pos(oldGuard[0]).toArray(),
    branchStillClosed:true,ownerReassigned:false,cutApplied:false,data:{sources:spec,cutTrianglesReviewedButNotApplied:sections.map(s=>[s.item.id,s.cuts])}};
 }finally{
   for(const g of mounted.reverse()){
     for(const c of g.colliders.values())world.removeCollider(c,false);
     g.root.removeFromParent();const mats=new Set<T.Material>();
     g.root.traverse(v=>{if(v instanceof T.Mesh){v.geometry.dispose();mats.add(v.material as T.Material);}});
     for(const m of mats)m.dispose();
   }
   phys.stream(restore);world.updateSceneQueries();
 }
 const after={
   replacementHandles:[...transient].filter(h=>world.getCollider(h)?.isValid()).length,
   originalTemporaryColliders:mounted.flatMap(x=>[...x.colliders.values()]).filter(c=>c.isValid()).length,
   renderGroups:mounted.filter(g=>g.root.parent).length,
   riderDistance:positionBefore.distanceTo(new V().copy(phys.body.translation())),
   originalStopRetained:never()[0]?.handle===oldGuard[0].handle,
   changedTerrain:priorTerrain.filter(([x,z,y])=>height(x,z)!==y).length
 };
 if(after.originalTemporaryColliders||after.renderGroups||after.riderDistance!==0||!after.originalStopRetained||after.changedTerrain)
   fail("temporary objects did not fully withdraw or stock state changed "+JSON.stringify(after));
 canvas.dataset.m02WestRev2Inspection=JSON.stringify({result:"PASS scoped mount and rollback; traffic HOLD",positive,withdrawn:transient.size,rollback:after,
   originalTerrainUnchanged:true,riderPoseUnchanged:true,trafficAuthorized:false});
}
