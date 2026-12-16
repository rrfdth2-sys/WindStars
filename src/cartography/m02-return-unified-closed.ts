import type * as T from "three";
import type R from "@dimforge/rapier3d-compat";
import {compileFixedRailLane,type RailEdge,type RailVec} from "./rail-line";
import {auditReturnRunningHeads,compileReturnFit,type BuiltReturnRun} from "./m02-return-seam";
import {prepareReturnMeshes,mountReturnMeshes,type ReturnMesh} from "./m02-return-shared-mesh";
import {prepareReturnTerrainParts} from "./m02-return-cut-contract";

type Group=readonly (ReturnMesh&{role:string})[];
type Section={id:string;root:string;edges:readonly RailEdge[];partGroups:readonly Group[]};
type Source={schema:string;topologySHA:string;mode:string;geoLengthM:number;endpoints:{west:RailVec;east:RailVec};
 routeGrant:boolean;linkIds:string[];physicalCaps:string[];cuts:Parameters<typeof prepareReturnTerrainParts>[0];
 sharedOrigins:{origin:RailVec;partIds:string[]};sections:Section[]};
export const closedReturnSourceSHA="ece9a83632874055b21f231c16c3babc636973ab26e451ef5a2c4ce927c5c70c";
const block=(s:string):never=>{throw Error("M02 return closed geometry: "+s);};
const head=new Set(["rail-head","running-head","run-head"]);
const cap=new Set(["closed-physical-engineering-stop","visible-and-collidable-sealed-bore-stop","real-closed-physical-stop"]);
/** Exact pinned cold input from Forge. Source, phase ordering and declared
 * patch owners must agree before anything is allowed to change a scene. */
export async function prepareUnifiedReturn(bytes:ArrayBuffer,height:(x:number,z:number)=>number){
 if(bytes.byteLength<800000||bytes.byteLength>6_000_000)block("unexpected archive byte count");
 const sha=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),x=>x.toString(16).padStart(2,"0")).join("");
 if(sha!==closedReturnSourceSHA)block("wrong isolated containment geometry");
 const j=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes)) as Source;
 if(j.schema!=="windstars.m02.return.closed-geometry.v1"||j.mode!=="CLOSED_NO_VEHICLE"||
   j.topologySHA!=="9a028c43ff9e5bbb08255b1dd4fb92ec993ae460af4f61c3a0695b6c4822c550"||
   j.routeGrant!==false||j.linkIds.length||j.sections.length!==30||j.cuts.length!==7||
   j.sharedOrigins.origin.join(",")!=="238,17,147"||j.sharedOrigins.partIds.length!==4)
   block("uncommissioned source identity, not an operating line");
 const physical=new Set<string>(),foundCaps=new Set<string>(),seenEdges=new Set<string>();
 const compiled=j.sections.map(s=>{
   const owner=s.id,heads:string[]=[];
   const groups=s.partGroups.map(parts=>{
     for(const p of parts){
       if(physical.has(p.id))block("duplicate physical component "+p.id);
       physical.add(p.id);if(cap.has(p.role))foundCaps.add(p.id);if(head.has(p.role))heads.push(p.id);
     }
     return prepareReturnMeshes(parts);
   });
   if(heads.length<2)block("missing actual steel "+owner);
   for(const e of s.edges){if(seenEdges.has(e.id))block("overlapping repeated edge "+e.id);seenEdges.add(e.id);}
   const run:BuiltReturnRun={id:"m02.return.unified."+owner,revision:1,geometrySha256:s.root,gaugeM:1.06,mode:"ISOLATED_CONSTRUCTION",
    ends:{start:"m02.return.unified."+owner+".start",end:"m02.return.unified."+owner+".end"},
    edges:s.edges,limits:{grade:.16,radiusM:6,bankDeg:0}};
   return {owner,groups,heads,run};
 });
 if(physical.size!==6441||foundCaps.size!==22||new Set(j.physicalCaps).size!==22||
   j.physicalCaps.some(id=>!foundCaps.has(id))||j.sharedOrigins.partIds.some(id=>!physical.has(id)))
   block("incomplete stable components or held barriers");
 const cuts=prepareReturnTerrainParts(j.cuts,height);
 if(cuts.cells!==445)block("the known seven terrain owners did not cover exactly 445 unique half-cells");
 const m=compileFixedRailLane("main",compiled.flatMap(s=>s.run.edges),.16,6,0);
 if(Math.abs(m.lengthM-j.geoLengthM)>.001||Math.abs(m.lengthM-482.17938632932186)>.001||
   !assertPoint(m.at(0).position,j.endpoints.west)||!assertPoint(m.at(m.lengthM).position,j.endpoints.east))
   block("old entrances not aligned with the actual track limits");
 const fits=compiled.slice(1).map((b,i)=>{
   const a=compiled[i].run;return compileReturnFit(a,b.run,[{id:a.ends.end,revision:a.revision,geometrySha256:a.geometrySha256},
    {id:b.run.ends.start,revision:b.run.revision,geometrySha256:b.run.geometrySha256}]);
 });
 return {sha,metres:m.lengthM,compiled,fits,caps:j.physicalCaps,cuts,endpoints:j.endpoints,
   refs:new Map(j.sharedOrigins.partIds.map(id=>[id,j.sharedOrigins.origin])),traffic:false as const};
}
function assertPoint(a:RailVec,b:RailVec){return Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])<.001;}

/** Mounts one set of real approved parts (including all engineering
 * barriers), then observes. It neither applies old-world cuts nor yields
 * a driver, a path registry, a cleared cap or a custody lease. */
export function mountUnifiedReturnClosed(scene:T.Scene,world:R.World,p:Awaited<ReturnType<typeof prepareUnifiedReturn>>){
 const objects=new Map<string,R.Collider>();
 for(const s of p.compiled)for(const group of s.groups){
   const m=mountReturnMeshes(scene,world,group,true,p.refs);
   for(const pair of m.colliders)objects.set(...pair);
 }
 const closed=p.caps.map(id=>{
   const q=objects.get(id);
   if(!q||!q.isValid()||!q.isEnabled()||q.isSensor()||world.getCollider(q.handle)!==q)
     return block("original closed trial fixture not present "+id);
   return id;
 });
 const readbacks=p.fits.map((f,i)=>{
   const a=p.compiled[i],b=p.compiled[i+1];
   const before=a.heads.map(id=>objects.get(id)!),after=b.heads.map(id=>objects.get(id)!);
   const q=auditReturnRunningHeads(world,f,{before,after});
   return {from:a.owner,to:b.owner,...q,negativeWhenMissingMate:!auditReturnRunningHeads(world,f,{before,after:[]}).proved};
 });
 return {sha:p.sha,metres:p.metres,physicalObjects:objects.size,heldFixtures:closed,seams:readbacks,
   terrainApplied:false,installed:false,authorized:false,realWorldDriver:false};
}
