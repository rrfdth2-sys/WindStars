// The published Forge geometry is not a movement authority. This assembler
// deliberately installs closed physical stages only, even when their rails fit.
import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import type {RailEdge,RailVec} from "./rail-line";
import {compileFixedRailLane} from "./rail-line";
import {railFrame} from "./rail-volume";
import {auditReturnRunningHeads,compileReturnFit,type BuiltReturnRun,type ReturnFit} from "./m02-return-seam";
import {mountReturnMeshes,prepareReturnMeshes,type ReturnMesh,type ReturnSharedOrigins} from "./m02-return-shared-mesh";

type Port={id:string;position:RailVec;tangent:RailVec;lockedClosed:true;cap:string};
type Cut={cell:[number,number];triangleIndex:0|1;replaceWith:RailVec[][]};
type Part={id:string;role:string;vertices:number[][];indices:number[]|number[][]};
type RawSegment={
 id:string;revision:number;horizontalRange:[number,number];ports:[Port,Port];
 edges:RailEdge[];parts:Part[];lengthM:number;gaugeM:number;
};
type Expected={id:string;revision:number;horizontalRange:readonly [number,number]};
type Lane=ReturnType<typeof compileFixedRailLane>;
type Compiled={raw:RawSegment;lane:Lane;run:BuiltReturnRun;steel:readonly string[];mesh:ReturnType<typeof prepareReturnMeshes>};
const CAP="visible-and-collidable-sealed-bore-stop";
const fields={sample:"67bce9df85788f83d8b9683dc9ccfe59c17e25ef262c529c6c387c96fcd55795",field:"5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4",
 signedTouchEngineeringBrowser:"a1dcde9cf7f49274f68da3f922bb20324111d7792da42fc504429e889e8f40b2"};
export const firstNorthBatch:readonly Expected[]=[
 {id:"m02.north.return.ridge-prefix",revision:1,horizontalRange:[0,7]},
 {id:"m02.north.return.south-bore-approach",revision:1,horizontalRange:[7,14]},
 {id:"m02.north.return.north-road-exit-bore",revision:1,horizontalRange:[34.5,45.5]},
 {id:"m02.north.return.north-dry-ridge-bore",revision:1,horizontalRange:[45.5,56.5]},
];
const bad=(why:string):never=>{throw Error("M02 north closed batch: "+why);};
const id=(v:unknown):v is string=>typeof v==="string"&&/^[a-z0-9][a-z0-9_.-]{2,95}$/.test(v);
const hash=(v:string)=>/^[a-f0-9]{64}$/.test(v);
const point=(v:unknown):v is RailVec=>Array.isArray(v)&&v.length===3&&v.every(x=>Number.isFinite(x)&&Math.abs(x)<=1600);
const gap=(a:RailVec,b:RailVec)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
const dot=(a:RailVec,b:RailVec)=>a.reduce((n,x,k)=>n+x*b[k],0);
const matched=(a:Port,b:Port)=>gap(a.position,b.position)<=.001&&dot(a.tangent,b.tangent)<-.99985;
const colors:Record<string,number>={ "running-head":0x81929c,"rail-seat":0x6a5141,
 [CAP]:0xb56f47,"supported-closed-crown":0x595951 };
const style=(p:Part):ReturnMesh=>({id:p.id,positions:p.vertices.flat(),indices:p.indices.flat(),color:colors[p.role]??0x686157});

/** A repeated identical source cut is compiled once, a divergent cut fails.
 * The owner applies only a separately authorized world patch. Both physics
 * and rendering consume this same list of replacement triangles. */
export function compileNorthBatchCuts(input:readonly Cut[]){
 if(!Array.isArray(input)||input.length>1024)bad("cut list invalid");
 const cells=new Map<string,Cut>();
 for(const row of input){
   if(!Array.isArray(row?.cell)||row.cell.length!==2||row.cell.some(x=>!Number.isSafeInteger(x)||Math.abs(x)>1600)||
      (row.triangleIndex!==0&&row.triangleIndex!==1)||!Array.isArray(row.replaceWith)||
      row.replaceWith.length>48||row.replaceWith.some(t=>!Array.isArray(t)||t.length!==3||!t.every(point)))
     bad("invalid exact original half-cell or replacement vertices");
   const key=[...row.cell,row.triangleIndex].join(",");
   const prior=cells.get(key);
   if(prior&&JSON.stringify(prior.replaceWith)!==JSON.stringify(row.replaceWith))bad("conflicting same source half-cell: "+key);
   if(!prior)cells.set(key,row);
 }
 const vertices=[...cells.values()].flatMap(t=>t.replaceWith.flat(2));
 const mesh=vertices.length?prepareReturnMeshes([{id:"m02.north.batch.refitted-terrain",positions:vertices,
  indices:Array.from({length:vertices.length/3},(_,j)=>j),color:0x746451}]):[];
 return {cells:[...cells.values()].map(t=>[...t.cell,t.triangleIndex] as [number,number,0|1]),mesh};
}
const pineNorthBatch:readonly Expected[]=[
 {id:"m02.north.return.old-pine-lined-underpass",revision:1,horizontalRange:[56.5,63]},
 {id:"m02.north.return.old-pine-north-exit-bore",revision:1,horizontalRange:[63,68]},
];
export function compileNorthPineBatch(input:unknown,sha:string){
 if(sha!=="de59faea7ca3807e446881b45f65275c492ad406cc42148949ea82394454fae2")bad("wrong protected-pine source");
 return compileNorthClosedBatch(input,sha,pineNorthBatch,"windstars.m02.north.bore-pine-phase.candidate.v1");
}
export function compileNorthClosedBatch(input:unknown,sha:string,expected:readonly Expected[]=firstNorthBatch,schema="windstars.m02.north.bore-phase1.candidate.v1"){
 const j=input as {schema?:unknown;sources?:Record<string,unknown>;geometry?:{segments?:RawSegment[];terrainDiff?:Cut[];networkLinks?:unknown[];
   heldUntilActualAssemblyAndDrainage?:unknown;physicalNewGeometryM?:number}};
 const g=j?.geometry;
 if(!hash(sha)||j?.schema!==schema||!j.sources||
    Object.entries(fields).some(([k,v])=>j.sources?.[k]!==v)||!g||g.heldUntilActualAssemblyAndDrainage!==true||
    !Array.isArray(g.networkLinks)||g.networkLinks.length||!Array.isArray(g.segments)||!Array.isArray(g.terrainDiff)||
    expected.length<1||expected.length>8||g.segments.length!==expected.length)
   return bad("pinned isolated package or exact required count missing; no partial installation");
 const parts=new Set<string>(),geometryKeys=new Set<string>(),edgeIds=new Set<string>(),ids=new Set<string>(),ports=new Map<string,Port[]>(),pieces:Compiled[]=[];
 let metres=0,lastM=-Infinity;
 for(const [n,raw] of g.segments.entries()){
   const pin=expected[n];
   if(!raw||!id(raw.id)||ids.has(raw.id)||raw.id!==pin.id||raw.revision!==pin.revision||
      !Number.isSafeInteger(raw.revision)||raw.revision<1||raw.gaugeM!==1.06||
      !Array.isArray(raw.horizontalRange)||raw.horizontalRange.length!==2||!raw.horizontalRange.every(Number.isFinite)||
      raw.horizontalRange[0]!==pin.horizontalRange[0]||raw.horizontalRange[1]!==pin.horizontalRange[1]||
      raw.horizontalRange[0]<lastM||raw.horizontalRange[1]-raw.horizontalRange[0]<=0||raw.horizontalRange[1]-raw.horizontalRange[0]>36||
      !Array.isArray(raw.edges)||!raw.edges.length||!Array.isArray(raw.parts)||!Array.isArray(raw.ports)||raw.ports.length!==2||
      !Number.isFinite(raw.lengthM)||raw.lengthM<=0||raw.lengthM>38)
      return bad("missing, unordered or invalid exact staged segment "+n);
   ids.add(raw.id);lastM=raw.horizontalRange[1];
   for(const e of raw.edges){
     if(!id(e?.id)||edgeIds.has(e.id)||!Array.isArray(e.points)||e.points.length!==4||!e.points.every(point))bad("invalid/duplicated real steel centerline");
     edgeIds.add(e.id);
   }
   const mesh=prepareReturnMeshes(raw.parts.map(p=>{
     if(!id(p?.id)||parts.has(p.id)||!p.id.startsWith(raw.id+".")||!id(p.role)||
       !Array.isArray(p.vertices)||!p.vertices.every(point)||!Array.isArray(p.indices))
       bad("bad or duplicated owned real construction part "+p?.id);
     const mesh=style(p);
     // Equivalent ordered Float32 geometry under two names is still the
     // same host surface; do not stack colliders to fake a continuous weld.
     const key=JSON.stringify([mesh.positions.map(Math.fround),mesh.indices]);
     if(geometryKeys.has(key))bad("duplicated same-world physical mesh: "+p.id);
     geometryKeys.add(key);parts.add(p.id);return mesh;
   }));
   const lane=compileFixedRailLane("main",raw.edges,.16,6,0);
   if(Math.abs(lane.lengthM-raw.lengthM)>.02)bad("claimed/compiled running steel length mismatch "+raw.id);
   for(const [i,p] of raw.ports.entries()){
     if(!id(p?.id)||!point(p.position)||!point(p.tangent)||p.lockedClosed!==true||
       !raw.parts.some(x=>x.id===p.cap&&x.role===CAP)||Math.abs(Math.hypot(...p.tangent)-1)>.00005)
       bad("missing exact solid physical port or cap");
     const frame=lane.at(i===0?0:lane.lengthM),sign=i===0?-1:1;
     if(gap(p.position,frame.position)>.001||sign*dot(p.tangent,frame.tangent)<.99985)bad("socket detached from canonical running steel");
     const same=ports.get(p.id)??[];same.push(p);ports.set(p.id,same);
   }
   if(raw.ports[0].id===raw.ports[1].id||raw.ports[0].cap===raw.ports[1].cap||
      raw.parts.filter(p=>p.role===CAP).length!==2)bad("each staged segment needs two distinct solid caps");
   const steel=raw.parts.filter(p=>p.role==="running-head").map(x=>x.id);
   if(steel.length<2)bad("no real twin rail heads");
   const run:BuiltReturnRun={id:raw.id,revision:raw.revision,geometrySha256:sha,gaugeM:1.06,
      mode:"ISOLATED_CONSTRUCTION",edges:raw.edges,ends:{start:raw.id+".in",end:raw.id+".out"},limits:{grade:.16,radiusM:6,bankDeg:0}};
   pieces.push({raw,lane,run,steel,mesh});metres+=lane.lengthM;
 }
 for(const [name,end] of ports)if(end.length>2||end.length===2&&!matched(end[0],end[1]))bad("duplicate incompatible stable socket "+name);
 if(!Number.isFinite(g.physicalNewGeometryM)||Math.abs(metres-g.physicalNewGeometryM!)>.04)bad("batch metres do not match compiled steel");
 const joins:{id:string;before:Compiled;after:Compiled;fit:ReturnFit;held:"BOTH_PHYSICAL_CAPS_RETAINED"}[]=[];
 for(let i=1;i<pieces.length;i++){
   const before=pieces[i-1],after=pieces[i],a=before.raw.ports[1],b=after.raw.ports[0];
   if(before.raw.horizontalRange[1]!==after.raw.horizontalRange[0]){
     if(a.id===b.id)bad("shared socket claimed across unbuilt interval");
     continue; // e.g. the 20.5m commissioned prototype, not a fabricated connection.
   }
   if(a.id!==b.id||!matched(a,b))bad("adjacent construction does not share the exact stable socket");
   const fit=compileReturnFit(before.run,after.run,
     [{id:before.run.ends.end,revision:before.run.revision,geometrySha256:sha},{id:after.run.ends.start,revision:after.run.revision,geometrySha256:sha}]);
   joins.push({id:a.id,before,after,fit,held:"BOTH_PHYSICAL_CAPS_RETAINED"});
 }
 const cuts=compileNorthBatchCuts(g.terrainDiff);
 return {sha,pieces,joins,cuts,metres,entered:false as const,routeLinks:0 as const,requiredOldCapsRetained:true as const};
}

export function auditNorthExistingBoundary(plan:ReturnType<typeof compileNorthClosedBatch>,ends:readonly [Port,Port]){
 // Distinct names are allowed for the older physical sockets; both
 // exact world positions/directions and both distinct cap owners must agree.
 const left=plan.pieces.find(x=>x.raw.horizontalRange[1]===14)?.raw.ports[1];
 const right=plan.pieces.find(x=>x.raw.horizontalRange[0]===34.5)?.raw.ports[0];
 if(!left||!right||ends.some((p,i)=>p.lockedClosed!==true||!id(p.cap)||!matched(i===0?left:right,p))||
    left.cap===ends[0].cap||right.cap===ends[1].cap)return bad("prototype boundary/cap witness mismatch");
 return [left,right].map((p,j)=>({staged:p.id,original:ends[j].id,coincidentM:gap(p.position,ends[j].position),
  originalCap:ends[j].cap,stagedCap:p.cap,clearToEnter:false as const}));
}
export const ridgeWeldSHA="97497b3e65de73a3797a95454e6a8037ae0c842bdd87454da9b9ae785a50e0dd";
export function applyNorthRidgeWeld(plan:ReturnType<typeof compileNorthClosedBatch>,input:unknown){
 const w=input as {schema:string;sources:Record<string,string>;geometry:{
  segmentId:string;omitSourcePartIds:string[];addParts:Part[];terrainDiff:unknown[];gaugeM:number;
  unchangedRailLane:string[];closedStopsRemain:boolean;outerMaterialIndicesAndTopProfilesRetained:boolean;
  sharedRebase:{origin:readonly [number,number,number];partIds:string[]}}};
 const g=w?.geometry,s=plan.pieces[0],omit=new Set(g?.omitSourcePartIds);
 const added=["m02.north.return.ridge-prefix.head.welded.left","m02.north.return.ridge-prefix.head.welded.right"];
 const rebaseIds=["m02.mid-ridge-east.head.20.-0.53","m02.mid-ridge-east.head.20.0.53",...added];
 if(!g||w.schema!=="windstars.m02.north.ridge-prefix-head-weld.v1"||w.sources.base!==plan.sha||
   w.sources.splice!=="5e70841957b272c2a191ffabfc5bca8f6ae98b054458065c30365a70b8138a93"||
   w.sources.predecessor!=="6bddb54e1feefca8ebd6c7bc1d77f8cdcf2c82f8d8491fee76c01a95077cdc45"||
   g.segmentId!==s.raw.id||g.terrainDiff.length||g.gaugeM!==s.raw.gaugeM||!g.closedStopsRemain||!g.outerMaterialIndicesAndTopProfilesRetained||
   g.unchangedRailLane.join(",")!==s.raw.edges.map(e=>e.id).join(",")||
   omit.size!==24||s.steel.length!==24||s.steel.some(x=>!omit.has(x))||
   g.addParts.length!==2||g.addParts.some((p,j)=>p.id!==added[j]||p.role!=="running-head")||
   g.sharedRebase.origin.join(",")!=="238,17,147"||g.sharedRebase.partIds.join(",")!==rebaseIds.join(","))
   return bad("weld must replace only the exact in-segment steel with independent shared-frame boundary owners");
 const parts=[...s.raw.parts.filter(a=>!omit.has(a.id)),...g.addParts];
 const first:Compiled={...s,raw:{...s.raw,parts},mesh:prepareReturnMeshes(parts.map(style)),steel:added};
 const updated={...plan,pieces:[first,...plan.pieces.slice(1)],joins:plan.joins.map(j=>({...j,
   before:j.before===s?first:j.before,after:j.after===s?first:j.after}))};
 const shared:ReturnSharedOrigins=new Map(rebaseIds.map(k=>[k,g.sharedRebase.origin]));
 return {batch:updated,shared,removed:[...omit],newSteel:added,origin:g.sharedRebase.origin};
}
export function mountNorthClosedBatch(scene:T.Scene,world:R.World,plan:ReturnType<typeof compileNorthClosedBatch>,shared?:ReturnSharedOrigins){
 // No new cuts are authorized for this dry four-segment intake. Future
 // exact cut authorization must precede terrain construction, not be inferred.
 if(plan.cuts.cells.length)bad("new ground opening requires a separately pinned host authorization");
 const mounts=plan.pieces.map(p=>[p.raw.id,mountReturnMeshes(scene,world,p.mesh,true,shared)] as const);
 const sets=new Map(mounts.map(([id,m])=>[id,m.colliders]));
 const down=new T.Vector3(0,-1,0);
 const caps=plan.pieces.flatMap(p=>p.raw.ports.map((port,i)=>{
   const exact=sets.get(p.raw.id)?.get(port.cap);
   if(!exact?.isValid()||!exact.isEnabled()||exact.isSensor()||world.getCollider(exact.handle)!==exact)
     return bad("missing physical closed port after installation: "+port.id);
   const f=railFrame(p.lane.at(i===0?.9:p.lane.lengthM-.9));
   const hit=world.castRay(new R.Ray(f.p.clone().addScaledVector(f.u,.8),f.f.clone().multiplyScalar(i===0?-1:1)),
     1.4,true,undefined,undefined,undefined,undefined,c=>c.handle===exact.handle);
   if(!hit||hit.collider.handle!==exact.handle)return bad("physical cap does not intersect its own rail end: "+port.cap);
   for(const side of [-.53,.53]){
     const root=f.p.clone().addScaledVector(f.right,side).addScaledVector(f.u,.38);
     const steel=world.castRay(new R.Ray(root,down),.29,true,undefined,undefined,undefined,undefined,
        c=>p.steel.some(name=>sets.get(p.raw.id)?.get(name)===c));
     if(!steel||Math.abs(steel.timeOfImpact-.174)>.024)bad("native rail head missing before sealed socket");
   }
   return {port:port.id,cap:port.cap,freeM:hit.timeOfImpact,clearToEnter:false as const};
 }));
 const joins=plan.joins.map(j=>{
   const owned=(p:Compiled)=>p.steel.map(x=>sets.get(p.raw.id)?.get(x)!);
   const read=auditReturnRunningHeads(world,j.fit,{before:owned(j.before),after:owned(j.after)});
   if(!read.proved)bad("native steel varies across staged seam: "+j.id+" "+read.reason);
   return {id:j.id,read,clearToEnter:false as const};
 });
 return {source:plan.sha,metres:plan.metres,mounted:plan.pieces.length,parts:plan.pieces.reduce((n,p)=>n+p.mesh.length,0),
  caps,joins,routeLinks:0 as const,traffic:"HOLD" as const,entered:false as const,mounts};
}
