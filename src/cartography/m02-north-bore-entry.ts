import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import base from "../../studio/examples/m02/jade-s43-return-north-cw-main-underpass.candidate.json";
import shaft from "../../studio/examples/m02/jade-s43-return-north-cw-main-inspection.candidate.json";
import relief from "../../studio/examples/m02/jade-s43-return-north-cw-main-wall-relief.candidate.json";
import clearanceBay from "../../studio/examples/m02/jade-s43-return-north-cw-main-platform-clearance.candidate.json";
import {height,mountLocalTerrainOpenings,mountNorthAssemblyOpenings} from "../land";
import {applyNorthRidgeWeld,auditNorthExistingBoundary,compileNorthClosedBatch,compileNorthPineBatch,mountNorthClosedBatch} from "./m02-north-batch";
import {compileNorthSplice,extendNorthOccupied,mountNorthOccupiedTest} from "./m02-north-assembled";
import {compileFixedRailLane,type RailEdge,type RailVec} from "./rail-line";
import {railFrame} from "./rail-volume";
import type {RailRegionSpec} from "./rail-region";
import {mountWorldRail,type WorldRailPlatform} from "./m02-world-ride";
import {mountReturnMeshes,prepareReturnMeshes} from "./m02-return-shared-mesh";

type Host=Omit<Parameters<typeof mountWorldRail>[0],"spec"|"infrastructure">;
const g=base.geometry,i=shaft.geometry,bay=i.berth;
const northSample=import.meta.env.VITE_WS_M02_NORTH_BORE==="1";
const cleanIds=new Set(i.removePartIds);
const walls=import.meta.env.VITE_WS_M02_NORTH_WALL_RELIEF==="1";
const replace=new Map(relief.geometry.replacements.map(p=>[p.id,p]));
const wallIds=[4,5,6,7].map(j=>"m02.north.cw-main.underpass.right."+j);
if(walls&&(replace.size!==4||wallIds.some(id=>!replace.has(id)||!g.parts.some(p=>p.id===id&&p.role===replace.get(id)!.role))||
 relief.geometry.terrainDiff.length||relief.geometry.removeRailParts.length||relief.geometry.connectedWater!==false||relief.geometry.authority!==false))
 throw Error("North relief must only replace the four existing native right-wall panels");
const bayRelief=import.meta.env.VITE_WS_M02_NORTH_BAY_RELIEF==="1";
const plate=clearanceBay.geometry.replacements[0];
if(bayRelief&&(!walls||clearanceBay.geometry.replacements.length!==1||plate.id!==bay.floorIds[0]||
  !i.parts.some(p=>p.id===plate.id&&p.role===plate.role)||
  JSON.stringify(bay)!==JSON.stringify(clearanceBay.geometry.platformBerth)||
  clearanceBay.geometry.terrainDiff.length||clearanceBay.geometry.railGeometryModified!==false||clearanceBay.geometry.routeGrant!==false))
 throw Error("North bay relief must preserve the actual station and its sole owned floor");
const raw=[...g.parts.filter(p=>!cleanIds.has(p.id)).map(p=>walls?replace.get(p.id)??p:p),
  ...i.parts.map(p=>bayRelief&&p.id===plate.id?plate:p)];
const openings=i.terrainDiff.map(r=>[...r.cell,r.triangleIndex] as [number,number,0|1]);
const exactOpenings=new Set(openings.map(p=>p.join(",")));
const stopIds=g.parts.filter(p=>p.role==="visible-and-collidable-sealed-bore-stop").map(p=>p.id);
const colors:Record<string,number>={"running-head":0x81929c,"rail-seat":0x6a5141,
  "visible-and-collidable-sealed-bore-stop":0xb56f47,"supported-closed-crown-under-old-road":0x595951};
if(!northSample||g.gaugeM!==1.06||g.links.length||g.terrainDiff.length||g.roadDiff.length||
  !g.sockets.every(q=>q.lockedClosed)||g.sockets.length!==2||i.publicStation!==false||i.routeLinks.length||
  !i.railStopsRetained||raw.length!==460||exactOpenings.size!==44||openings.length!==44||cleanIds.size!==10||
  cleanIds.size!==g.parts.filter(p=>cleanIds.has(p.id)).length||
  g.parts.some(p=>cleanIds.has(p.id)&&!p.id.includes(".left.")&&!p.id.includes(".back-left."))||
  stopIds.length!==2||stopIds.some(id=>cleanIds.has(id)||raw.filter(p=>p.id===id).length!==1)||
  bay.floorIds.length!==1||!bay.noTeleport)
 throw Error("North underpass requires the exact closed bore and bounded physical inspection entrance");
const triangles=i.terrainDiff.flatMap(t=>t.replaceWith.flat(2));
const meshes=prepareReturnMeshes([...raw.map(p=>({id:p.id,positions:p.vertices.flat(),indices:p.indices.flat(),color:colors[p.role]??0x686157})),
 {id:"m02.north.cw-main.shaft.refitted-surface",positions:triangles,indices:Array.from({length:triangles.length/3},(_,k)=>k),color:0x746451}]);
const rail=g.edges as unknown as RailEdge[], lane=compileFixedRailLane("main",rail,.16,6,0);
if(Math.abs(lane.lengthM-g.lengthM)>.001||g.sockets.some((p,j)=>{
 const a=lane.at(j===0?0:lane.lengthM),sign=j===0?-1:1;
 return Math.hypot(...p.position.map((v,k)=>v-a.position[k]))>.001||
    p.tangent.reduce((sum,v,k)=>sum+sign*v*a.tangent[k],0)<.99995;
}))throw Error("North sealed physical ports do not match the canonical one-line geometry");
const batchInput=import.meta.env.VITE_WS_M02_NORTH_BATCH_DATA;
const rawStaging=batchInput?compileNorthClosedBatch(JSON.parse(batchInput),import.meta.env.VITE_WS_M02_NORTH_BATCH_SHA):null;
const weldInput=import.meta.env.VITE_WS_M02_NORTH_WELD_DATA;
const weld=rawStaging&&weldInput?applyNorthRidgeWeld(rawStaging,JSON.parse(weldInput)):null;
const staging=weld?.batch??rawStaging;
const oldPorts=g.sockets.map((v,j)=>({...v,position:v.position as unknown as RailVec,tangent:v.tangent as unknown as RailVec,
 lockedClosed:v.lockedClosed as true,cap:stopIds[j]})) as unknown as Parameters<typeof auditNorthExistingBoundary>[1];
const prototypeConnection=staging?auditNorthExistingBoundary(staging,oldPorts):null;
const spliceInput=import.meta.env.VITE_WS_M02_NORTH_SPLICE_DATA;
if(spliceInput&&(!staging||!walls||!bayRelief))throw Error("An occupied North assembly requires the proven dry center, four stages and exact splice");
const baseAssembly=spliceInput&&staging?compileNorthSplice(JSON.parse(import.meta.env.VITE_WS_M02_NORTH_OLD_RIDGE),JSON.parse(spliceInput),staging,
 {id:g.id,edges:rail,steel:raw.filter(p=>p.role==="running-head").map(p=>p.id),caps:stopIds,
 sha:"67bce9df85788f83d8b9683dc9ccfe59c17e25ef262c529c6c387c96fcd55795"}):null;
const pineInput=import.meta.env.VITE_WS_M02_NORTH_PINE_DATA;
if(pineInput&&(!baseAssembly||!weld))throw Error("Pine continuation requires original sealed and welded assembly");
const pine=baseAssembly&&pineInput?compileNorthPineBatch(JSON.parse(pineInput),import.meta.env.VITE_WS_M02_NORTH_PINE_SHA):null;
const assembly=baseAssembly&&pine?extendNorthOccupied(baseAssembly,pine):baseAssembly;
const platform:WorldRailPlatform={id:bay.id,title:"工程检修泊位 · 非公共站",sM:bay.sM+(assembly?.shift??0),
 side:bay.side as -1,center:bay.center as unknown as RailVec};
const id=g.id+".sample";
const spec:RailRegionSpec={schema:"windstars.rail.region.v1",id,revision:1,world:"windstars",units:"m",north:"-Z",
 runs:[{id:g.id,layer:"L0",gaugeM:1.06,direction:"both",maxGrade:.16,minRadiusM:6,edges:assembly?.edges??rail}],
 stops:[{id:bay.id,title:platform.title,runId:g.id,sM:platform.sM}],
 lines:[{id:id+".lab",title:"封闭北绕工程试车",runs:[g.id]}],ports:[],links:[],devices:[],resources:[]};

export function mountM02Landscape(){
  if(assembly)mountNorthAssemblyOpenings(openings,assembly.cuts);
  else mountLocalTerrainOpenings(openings);
}
export async function openM02WorldRail(host:Host){
 const {world}=host.phys;
 const down=new T.Vector3(0,-1,0);
 // Actual original above-ground lane readback (old lane stays > 4m clear).
 const oldRoad=Array.from({length:13},(_,j)=>{
   const x=251.5+j*.75,z=132.006+Math.max(0,(x-251.5))*.0495,y=height(x,z);
   return {x,y,z};
 });
 const beforePosition=new T.Vector3(...[host.phys.body.translation().x,host.phys.body.translation().y,host.phys.body.translation().z] as [number,number,number]);
 const point=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
 host.phys.stream(point(255.9,24.6,132.2));
 world.updateSceneQueries();
 const probeRoad=()=>oldRoad.map(({x,y,z})=>{
   const q=world.castRay(new R.Ray(point(x,y+.52,z),down),.82,true,undefined,undefined,host.phys.capsule);
   return q?.timeOfImpact??null;
 });
 const roadBefore=probeRoad();
 const installed=mountReturnMeshes(host.scene,world,meshes,true),owned=installed.colliders;
 const track=new Set(raw.filter(p=>p.role==="running-head").map(p=>owned.get(p.id)!));
 const south=owned.get(stopIds[0]),north=owned.get(stopIds[1]),bottom=owned.get(bay.floorIds[0]);
 if(!south||!north||!bottom||track.size!==64||[...track].some(c=>!c?.isValid()||c.isSensor()||!c.isEnabled())||owned.size!==461)
   throw Error("Missing actual construction support, closed bulkhead or steel");
 const stage=staging?mountNorthClosedBatch(host.scene,world,staging,weld?.shared):null;
 const roadAfter=probeRoad();
 if(roadAfter.some((v,j)=>v===null||roadBefore[j]===null||Math.abs(v-roadBefore[j]!)>.00005))
   throw Error("Original cw-main ground was changed or obstructed by the inspection works");
 // Positive independent physical witnesses: the expected closed bulkhead at
 // each end is seen in its own native world, not inferred from route limit.
 const physicalStops=[south,north].map((c,j)=>{
   const f=railFrame(lane.at(j===0?.9:lane.lengthM-.9));
   const v=f.f.clone().multiplyScalar(j===0?-1:1);
   const h=world.castRay(new R.Ray(f.p.clone().addScaledVector(f.u,.8),v),1.4,true,
      undefined,undefined,undefined,undefined,q=>q.handle===c.handle);
   if(!h||h.collider.handle!==c.handle)throw Error("Northern bore physical blocker missing");
   return {id:stopIds[j],clearM:h.timeOfImpact};
 });
 if(stage){const {mounts,...report}=stage;
   host.canvas.dataset.m02NorthClosedBatch=JSON.stringify({...report,prototypeConnection});
 }
 const mountedPine=pine?mountNorthClosedBatch(host.scene,world,pine):null;
 const occupied=assembly&&stage?mountNorthOccupiedTest(host.scene,world,assembly,stage,installed,weld?.shared,mountedPine??undefined):null;
 const finalRoad=probeRoad();
 if(finalRoad.some((v,j)=>v===null||roadBefore[j]===null||Math.abs(v-roadBefore[j]!)>.00005))
   throw Error("North assembled closed test must preserve the actual original road surface");
 if(occupied)host.canvas.dataset.m02NorthAssembled=JSON.stringify({sha:import.meta.env.VITE_WS_M02_NORTH_SPLICE_SHA,
  metres:occupied.lane.lengthM,exactNewSteelM:staging!.metres,joins:occupied.evidence,ext:occupied.outer,
  withdrawnQaStops:occupied.withdrawnQaStops,oldRetainedM:assembly!.oldLength,oldCutHalves:assembly!.cuts.length,
  actualBerthM:platform.sM,pine:pine?{sha:pine.sha,metres:pine.metres,parts:mountedPine!.parts}:null,externalLinks:0,public:false,
  weld:weld?{sha:import.meta.env.VITE_WS_M02_NORTH_WELD_SHA,sharedOrigin:weld.origin,owners:[...weld.shared.keys()],
    replacedHeads:weld.removed.length,realNewSteel:weld.newSteel}:null});
 host.phys.stream(beforePosition);world.updateSceneQueries();
 host.canvas.dataset.m02NorthBore=JSON.stringify({geometryM:occupied?.lane.lengthM??lane.lengthM,meshCount:occupied?.objects.size??owned.size,
  closedNative:occupied?.outer??physicalStops,roadRays:roadAfter.length,oldRoadMaxDifferenceM:Math.max(...roadAfter.map((v,j)=>Math.abs(v!-roadBefore[j]!))),
  openings:openings.length,links:0,publicStation:false,engineeringBerth:bay.id,wallRelief:walls?wallIds:[],bayRelief:bayRelief?plate.id:null});
 const names=new Map([...(occupied?.objects??owned)].map(([id,c])=>[c.handle,id]));
 const clearance={forward:0,reverse:0,bayForward:0,bayReverse:0,passageForward:0,passageReverse:0,
   expectedStops:0,unexpected:0,unprovedSteel:0,events:new Map<string,{count:number;a:number;b:number;kind:string}>()};
 const observe=(a:number,b:number,kind:string,c?:R.Collider)=>{
   const dir=b>=a;
   if(kind==="clear"){
     clearance[dir?"forward":"reverse"]++;
     if(Math.max(a,b)>=5.30+(assembly?.shift??0)&&Math.min(a,b)<=5.99+(assembly?.shift??0))clearance[dir?"passageForward":"passageReverse"]++;
     if(Math.max(a,b)>=platform.sM-1.70&&Math.min(a,b)<=platform.sM+1.70)clearance[dir?"bayForward":"bayReverse"]++;
     return;
   }
   if(c&&(c.handle===(occupied?.south??south).handle||c.handle===(occupied?.north??north).handle)){clearance.expectedStops++;return;}
   if(kind==="steel")clearance.unprovedSteel++;
   clearance.unexpected++;
   const name=(c?names.get(c.handle):null)??(c?"native-shape-"+c.shapeType():kind);
   const entry=clearance.events.get(name);if(entry)entry.count++;else clearance.events.set(name,{count:1,a,b,kind});
 };
 const audit=()=>({...clearance,events:[...clearance.events.entries()]});
 return mountWorldRail({...host,spec,infrastructure:{platforms:[platform],floors:new Map([[bay.id,new Set([bottom])]])},
   closedSample:{endM:(occupied?.lane.lengthM??lane.lengthM)-1.72,buffer:occupied?.north??north,
     track:occupied?.track??track,expectedHeads:occupied?.track.size??64,
     west:{endM:1.72,buffer:occupied?.south??south},seams:occupied?.seams??[],...(walls?{observe,audit}:{})}});
}
