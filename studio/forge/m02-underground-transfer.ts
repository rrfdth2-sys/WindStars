import {railBoundarySuccessors,type RegionalRailIndex} from "../../src/cartography/rail-region";
import {wayEdges,wayGoals,wayNodes,type WayNode} from "../../src/cartography/wayfinding";

/** A real walking alternative beside a sealed rail port. Intentionally not a
 * RailBoundarySpec, and never converted to a zero-length/imaginary rail edge. */
export type UndergroundTransfer = Readonly<{
 schema:"windstars.forge.underground-transfer.v1";scope:"isolated-world-candidate";
 id:string;layer:"L-2";kind:"legacy-dry-walk";
 source:Readonly<{regionId:string;runId:string;portId:string;revision:number;gaugeM:number;fingerprint:string;stationId:string}>;
 destination:Readonly<{anchorId:string;nodeId:string}>;
 walkNodes:readonly string[];
 limits:Readonly<{maximumWalkGrade:number;minimumRockCoverM:number;maximumContactErrorM:number}>;
 rail:Readonly<{state:"SEALED";authorized:false;targetPort:null;newEdges:readonly never[]}>;
}>;
const fail=(z:string):never=>{throw Error("M02 underground transfer: "+z);};
const ident=(s:string)=>typeof s==="string"&&/^[a-z][a-z0-9.-]{0,97}$/.test(s);
export function verifyUndergroundTransfer(a:UndergroundTransfer,index:RegionalRailIndex){
 if(!a||a.schema!=="windstars.forge.underground-transfer.v1"||a.scope!=="isolated-world-candidate"||
  !ident(a.id)||a.layer!=="L-2"||a.kind!=="legacy-dry-walk"||
  a.rail?.state!=="SEALED"||a.rail.authorized!==false||a.rail.targetPort!==null||
  !Array.isArray(a.rail.newEdges)||a.rail.newEdges.length!==0)
    return fail("NOT_RAIL_AUTHORITY");
 if(a.limits?.maximumWalkGrade!==.22||a.limits?.minimumRockCoverM!==6.5||a.limits?.maximumContactErrorM!==.05)
    return fail("LEGACY_LIMITS");
 const {source:s,destination:d}=a;
 const region=index.regions.find(r=>r.id===s?.regionId&&r.revision===s.revision),
  port=region?.ports.find(p=>p.portId===s?.portId&&p.runId===s.runId&&p.fingerprint===s.fingerprint),
  stop=region?.stopAnchors.find(q=>q.id===s?.stationId&&q.runId===s.runId);
 if(!port||!stop||port.layer!==a.layer||stop.layer!==a.layer||port.gaugeM!==s.gaugeM||s.gaugeM!==1.06||
    index.links.some(l=>l.from.portId===port.portId||l.to.portId===port.portId))
   return fail("STALE_OR_CONNECTED_SOURCE_RAIL_PORT");
 const graph=wayGoals.find(g=>g.id===d?.anchorId&&g.node===d.nodeId&&g.kind==="main");
 if(!graph||!Array.isArray(a.walkNodes)||a.walkNodes.length<2||a.walkNodes.length>12||
   a.walkNodes.at(-1)!==graph.node||new Set(a.walkNodes).size!==a.walkNodes.length)
   return fail("UNVERIFIED_OLD_DRY_DESTINATION");
 const nodes=a.walkNodes.map(id=>{
  if(typeof id!=="string"||!Object.hasOwn(wayNodes,id))return fail("UNVERIFIED_OLD_DRY_NODE");
  const q=wayNodes[id as WayNode];
  if(q.layer!==a.layer)return fail("LAYER_MISMATCH");
  return Object.freeze({id,title:q.title,position:Object.freeze([q.x,q.y,q.z] as const)});
 });
 let meters=0;
 const first=nodes[0].position;
 if(Math.hypot(first[0]-stop.position[0],first[1]-stop.position[1],first[2]-stop.position[2])<1.0||
   Math.hypot(first[0]-stop.position[0],first[1]-stop.position[1],first[2]-stop.position[2])>8.5)
   return fail("OLD_WALK_IS_NOT_AT_THE_STATION_APPROACH");
 for(let i=1;i<nodes.length;i++){
  const x=nodes[i-1],y=nodes[i],e=wayEdges.find(p=>
   (p.a===x.id&&p.b===y.id||p.b===x.id&&p.a===y.id)&&p.kind==="main");
  const rise=Math.abs(y.position[1]-x.position[1]);
  if(!e||!Number.isFinite(e.length)||e.length<.1||rise>.22*Math.hypot(y.position[0]-x.position[0],y.position[2]-x.position[2]))
    return fail("OLD_WALK_SEGMENT_DISCONTINUITY");
  meters+=e.length;
 }
 const denied=railBoundarySuccessors(index,port.regionId,port.runId,{
  indexFingerprint:index.fingerprint,indexGeneration:index.generation,regionReady:()=>true,permitsBoundary:()=>true
 }).length;
 // A permissive navigation host still cannot grant a nonexistent edge.
 if(denied!==0)return fail("IMPLICIT_RAIL_EDGE");
 return Object.freeze({id:a.id,layer:a.layer,railState:"SEALED" as const,indexFingerprint:index.fingerprint,
   port,stop,walkNodes:Object.freeze(nodes),walkMeters:meters,railSuccessors:0,
   destination:Object.freeze({anchorId:d.anchorId,nodeId:d.nodeId})});
}
