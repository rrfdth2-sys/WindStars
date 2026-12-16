import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import raw from "../../studio/examples/m02/jade-s43-return-bridge-portal.candidate.json";
import {mountLocalTerrainOpenings} from "../land";
import {mountSampleStoneRelocation,sampleStoneObservation} from "../world/scenery";
import type {RailEdge,RailVec} from "./rail-line";
import {compileFixedRailLane} from "./rail-line";
import {railFrame} from "./rail-volume";
import type {RailRegionSpec} from "./rail-region";
import valley from "../../studio/examples/m02/jade-s43-return-west-valley.candidate.json";
import batch from "../../studio/examples/m02/jade-s43-return-batch-west.json";
import {compileReturnFit,auditReturnRunningHeads,type BuiltReturnRun} from "./m02-return-seam";
import {mountWorldRail,type WorldRailPlatform} from "./m02-world-ride";
import {prepareReturnMeshes,mountReturnMeshes,type ReturnMesh} from "./m02-return-shared-mesh";

type Host=Omit<Parameters<typeof mountWorldRail>[0],"spec"|"infrastructure">;
type Dock={id:string;sM:number;side:1|-1;center:RailVec;parts:ReturnMesh[];floorIds:string[]};
const dock=JSON.parse(import.meta.env.VITE_WS_M02_RETURN_DOCK??"null") as Dock|null;
const cut=import.meta.env.VITE_WS_M02_RETURN_RAW!=="1",westEnabled=import.meta.env.VITE_WS_M02_RETURN_WEST==="1",
 valleyEnabled=import.meta.env.VITE_WS_M02_RETURN_VALLEY==="1";
const id=raw.rail.id;
if(import.meta.env.VITE_WS_M02_RETURN_SAMPLE!=="1"||raw.schema!=="windstars.m02.return.forge-bridge-portal.v1"||
 raw.rail.portsClosed!==true||raw.cut.triangles.length!==61||raw.cut.sceneryMove.length!==1||!dock)
  throw Error("pinned independent closed bridge/tunnel sample required");
const pad=dock,resetTriangles=raw.cut.triangles.map(r=>[r.cell[0],r.cell[1],r.triangleIndex] as readonly [number,number,0|1]);
export function mountM02Landscape(){
  if(cut){
    mountLocalTerrainOpenings(resetTriangles);
    mountSampleStoneRelocation(raw.cut.sceneryMove[0]);
  }
}

const colors:Record<string,number>={"rail-deck":0x655649,"running-head":0x82939c,"masonry-lining":0x615653,"load-bearing-lining":0x51464a};
const replacement:ReturnMesh[]=[];
if(cut){
 const positions=raw.cut.triangles.flatMap(r=>r.replaceWith.flat(2));
 replacement.push({id:"m02.return.refitted-surface",positions,indices:Array.from({length:positions.length/3},(_,i)=>i),color:0x665a50});
}
const westBatch=batch.westBridge,valleyBatch=valley.bridge;
const valleyParts=valleyEnabled?valleyBatch.parts:[];
const westParts=westEnabled?westBatch.parts:[];
const parts=prepareReturnMeshes([...replacement,...[...raw.parts,...westParts,...valleyParts].map(p=>({id:p.id,positions:p.vertices.flat(),indices:p.indices.flat(),color:colors[p.role]??0x67574a})),...pad.parts]);
const portalEdge={id:id+".sample",points:raw.rail.controls as unknown as RailEdge["points"]};
const describe=(id:string,revision:number,sha:string,edges:readonly RailEdge[]):BuiltReturnRun=>({
 id,revision,gaugeM:1.06,geometrySha256:sha,mode:"ISOLATED_CONSTRUCTION",edges,
 ends:{start:id+".west",end:id+".east"},limits:{grade:.16,radiusM:6,bankDeg:0},
});
const own=describe(id,1,"4b0e43ec6f89c0cf0a7637ae661b09fb0becfd253231770b3aca33bf2a5341da",[portalEdge]);
const added=describe(westBatch.id,westBatch.revision,"3eae08026808b9051e1f5ad8a617ed39e56a3f3ac4c806d2cc7f747117fd05dd",westBatch.edges as unknown as RailEdge[]);
if(westEnabled&&(!cut||westBatch.portsClosed!==true||westBatch.sockets.some(s=>s.permission!==false)||
  westBatch.sockets[1].peerGeometryId!==own.ends.start||westBatch.sockets[1].id!==added.ends.end))
  throw Error("west return requires actual closed pinned steel");
const fit=westEnabled?compileReturnFit(added,own,[{id:added.ends.end,revision:added.revision,geometrySha256:added.geometrySha256},
 {id:own.ends.start,revision:own.revision,geometrySha256:own.geometrySha256}]):null;
const extra=describe(valleyBatch.id,valleyBatch.revision,"5facea3abb9ea64946a540da6fd9d4b7fe66306dc7f3f2965092069c7c8c50d7",valleyBatch.edges as unknown as RailEdge[]);
if(valleyEnabled&&(!westEnabled||valleyBatch.sockets.some(s=>s.permission!==false)||valleyBatch.sockets[1].id!==extra.ends.end||
  valleyBatch.sockets[1].peer!==added.ends.start||valleyBatch.sockets[0].id!==extra.ends.start))
 throw Error("west valley requires exact sealed second section and old Western span");
const valleyFit=valleyEnabled?compileReturnFit(extra,added,[{id:extra.ends.end,revision:extra.revision,geometrySha256:extra.geometrySha256},
 {id:added.ends.start,revision:added.revision,geometrySha256:added.geometrySha256}]):null;
const valleyM=valleyFit?.before.lengthM??0,addM=(fit?.before.lengthM??0)+valleyM;
const run:RailRegionSpec["runs"][number]={id,layer:"L0",gaugeM:raw.rail.gaugeM,direction:"both",maxGrade:.16,minRadiusM:6,
 edges:[...(valleyEnabled?extra.edges:[]),...(westEnabled?added.edges:[]),portalEdge]};
const lane=compileFixedRailLane("main",run.edges,run.maxGrade,run.minRadiusM,0);
const west:WorldRailPlatform={id:pad.id,title:"试车乘降台",sM:pad.sM+addM,side:pad.side,center:pad.center};
const spec:RailRegionSpec={
 schema:"windstars.rail.region.v1",id:id+".isolated",revision:1,world:"windstars",units:"m",north:"-Z",runs:[run],
 stops:[{id:west.id,title:west.title,runId:id,sM:west.sM}],lines:[{id:id+".test",title:"封闭桥隧试车",runs:[id]}],
 devices:[],ports:[],links:[],resources:[],
};

export async function openM02WorldRail(host:Host){
 const rock=sampleStoneObservation(),ref=raw.cut.sceneryMove[0],pose=cut?ref.next:ref.old;
 const vertical=cut?ref.native.toY:ref.native.fromY;
 if(!rock||Math.hypot(rock.visual[0]-pose[0],rock.visual[2]-pose[2])>1e-6||
   Math.abs(rock.proxy[2]-ref.native.radiusM)>1e-7||
   Math.hypot(rock.proxy[0]-pose[0],rock.proxy[1]-pose[2],rock.proxy[3]-vertical[0],rock.proxy[4]-vertical[1])>1e-6)
  throw Error("M02 stone 495 visual and collision-source pose mismatch");
 host.phys.stream(new T.Vector3(...pose as [number,number,number]));
 const chunk=host.phys.chunks.get(Math.floor(pose[0]/32)+","+Math.floor(pose[2]/32));
 const expectedMid=(vertical[0]+vertical[1])/2;
 const collider=chunk?.find(c=>Math.hypot(c.translation().x-pose[0],c.translation().y-expectedMid,c.translation().z-pose[2])<.00008&&
  c.shapeType()===R.ShapeType.Cylinder&&Math.abs(c.radius()-ref.native.radiusM)<.00008);
 if(!collider)throw Error("M02 original streamed stone collider not found");
 const {colliders}=mountReturnMeshes(host.scene,host.phys.world,parts);
 const mainTrack=["left-rail","right-rail"].map(p=>colliders.get(p)!);
 const nextTrack=westParts.filter(p=>p.role==="run-head").map(p=>colliders.get(p.id)!);
 const farTrack=valleyParts.filter(p=>p.role==="running-head").map(p=>colliders.get(p.id)!);
 const track=new Set([...mainTrack,...nextTrack,...farTrack]);
 const floors=new Map([[pad.id,new Set(pad.floorIds.map(p=>colliders.get(p)!))]]);
 if([...track,...floors.get(pad.id)!].some(c=>!c))throw Error("missing physical rail/dock");
 // The marked end barrier is actual Three geometry and a Rapier collider.
 // Keep the route cap beyond its planned approach stop so the real swept
 // obstruction gets detected first, not a hidden friction or teleport rule.
 const mountEnd=(m:number,side:string)=>{
  const frame=railFrame(lane.at(m)),center=frame.p.clone().addScaledVector(frame.u,.85);
  const physical=new T.Mesh(new T.BoxGeometry(.22,1.20,1.44),new T.MeshLambertMaterial({color:0xaa5738}));
  physical.name="m02.return.sample-locked-"+side;physical.position.copy(center);physical.quaternion.copy(frame.q);host.scene.add(physical);
  return host.phys.world.createCollider(R.ColliderDesc.cuboid(.11,.60,.72).setTranslation(center.x,center.y,center.z).setRotation(frame.q));
 };
 const cap=lane.lengthM-1.72,buffer=mountEnd(lane.lengthM-.19,"east");
 const westBuffer=fit?mountEnd(.19,"west"):undefined;
 host.phys.world.updateSceneQueries();
 const seams=[
  ...(fit?[{id:"west-to-portal",atM:addM,proof:()=>auditReturnRunningHeads(host.phys.world,fit,{before:nextTrack,after:mainTrack})}]:[]),
  ...(valleyFit?[{id:"valley-to-west",atM:valleyM,proof:()=>auditReturnRunningHeads(host.phys.world,valleyFit,{before:farTrack,after:nextTrack})}]:[])
 ];
 for(const seam of seams){
   const q=seam.proof();if(!q.proved)throw Error("return internal trial seam not seated "+seam.id+" "+JSON.stringify(q));
 }
 host.canvas.dataset.m02ReturnSample=JSON.stringify({id,cut,triangles:cut?resetTriangles.length:0,meshes:parts.length,cap,
  westCap:westBuffer?1.72:null,joinM:fit?addM:null,valleyJoinM:valleyFit?valleyM:null,expectedHeads:track.size,mechanicalExternalPorts:"CLOSED",closed:true,stone495:{visual:rock.visual,streamed:collider.translation()}});
 return mountWorldRail({...host,spec,infrastructure:{platforms:[west],floors},closedSample:{endM:cap,buffer,track,
  ...(westBuffer?{west:{endM:1.72,buffer:westBuffer}}:{}),seams,expectedHeads:2+(westEnabled?2:0)+(valleyEnabled?22:0)}});
}
