import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import {compileFixedRailLane,type RailEdge,type RailVec,type RailLine} from "./rail-line";
import {railFrame} from "./rail-volume";
import {auditReturnRunningHeads,compileReturnFit,type BuiltReturnRun} from "./m02-return-seam";
import {prepareReturnMeshes,mountReturnMeshes,type ReturnMesh} from "./m02-return-shared-mesh";
import {prepareReturnTerrainParts} from "./m02-return-cut-contract";

type Group=readonly (ReturnMesh&{role:string})[];
type Section={id:string;root:string;edges:readonly RailEdge[];partGroups:readonly Group[]};
type SharedOrigin={origin:RailVec;partIds:string[]};
type Source={pineWeldSHA?:string;schema:string;topologySHA:string;mode:string;geoLengthM:number;endpoints:{west:RailVec;east:RailVec};
 routeGrant:boolean;linkIds:string[];physicalCaps:string[];cuts:Parameters<typeof prepareReturnTerrainParts>[0];
 sharedOrigins:SharedOrigin;eastProfileSharedOrigin?:SharedOrigin;sections:Section[]};
type Lane=RailLine["routes"]["main"];
type OldMouth={lane:Lane;positionM:number;oldDirection:1|-1;heads:readonly R.Collider[];cap:R.Collider};
function approach(port:OldMouth):Lane{
 const {lane,positionM,oldDirection}=port,len=.78;
 return {...lane,lengthM:len,at:s=>{
   const q=lane.at(positionM+oldDirection*(s-len));
   return oldDirection===1?q:{...q,tangent:[-q.tangent[0],-q.tangent[1],-q.tangent[2]],bankRad:-q.bankRad};
 }};
}
export const closedReturnSourceSHA="ece9a83632874055b21f231c16c3babc636973ab26e451ef5a2c4ce927c5c70c";
export const closedReturnR2SourceSHA="ce333baa5fb565369404baa2b4c8e422e024e1c2f29bb7b5abdf04a68b5e820f";
export const closedReturnWeldSHA="33c3546382de0fc80de75d4b37e500555c8a88d14a4898dff21b6969fe6b0868";
const coherentFrame:RailVec=[192,16,192];
const eastProfileIDs=[
 "m02.return.s43-next.head.11.-0.53","m02.return.s43-next.head.11.0.53",
 "m02.return.s43.outer.head-0.-0.53","m02.return.s43.outer.head-0.0.53"
];
const block=(s:string):never=>{throw Error("M02 return closed geometry: "+s);};
const head=new Set(["rail-head","running-head","run-head"]);
const cap=new Set(["closed-physical-engineering-stop","visible-and-collidable-sealed-bore-stop","real-closed-physical-stop"]);
/** Exact pinned cold input from Forge. Source, phase ordering and declared
 * patch owners must agree before anything is allowed to change a scene. */
export async function prepareUnifiedReturn(bytes:ArrayBuffer,height:(x:number,z:number)=>number){
 if(bytes.byteLength<800000||bytes.byteLength>6_000_000)block("unexpected archive byte count");
 const sha=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),x=>x.toString(16).padStart(2,"0")).join("");
 const welded=sha===closedReturnWeldSHA,profileR2=welded||sha===closedReturnR2SourceSHA;
 if(!profileR2&&sha!==closedReturnSourceSHA)block("wrong isolated containment geometry");
 const j=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes)) as Source;
 if(j.schema!=="windstars.m02.return.closed-geometry.v1"||j.mode!=="CLOSED_NO_VEHICLE"||
   j.topologySHA!=="9a028c43ff9e5bbb08255b1dd4fb92ec993ae460af4f61c3a0695b6c4822c550"||
   j.routeGrant!==false||j.linkIds.length||j.sections.length!==30||j.cuts.length!==7||
   j.sharedOrigins.origin.join(",")!=="238,17,147"||j.sharedOrigins.partIds.length!==4)
   block("uncommissioned source identity, not an operating line");
 const east=j.eastProfileSharedOrigin;
 if(profileR2?(!east||east.origin.join(",")!=="299,21,132"||
   east.partIds.join(",")!==eastProfileIDs.join(",")||
   j.sections.find(s=>s.id==="east-inner-turn")?.root!=="9ef43d0c647a043beec5403c04afa7cd696ada00bffcf49d37ac841fe1fed88a"):!!east)
   block("invalid independent steel origin or east physical identity");
 // In the exact east profile retain both original parts at each Rev3
 // face but quantize their positions in a single integer-metre frame.
 // Do not change any vertex, steel ownership, ray, or threshold.
 const rev3=j.sections.find(q=>q.id==="rev3-true-shape");
 const rev3Names=Array.from({length:27},(_,i)=>[-.53,.53].map(side=>
   "m02.return.s43.cw-ring-rev3.head"+i+"."+side)).flat();
 if(profileR2&&(!rev3||rev3.root!=="6269ae0a1f6fe97f62c2e3fe63ca0c407310a2807d2cec982eb3832b1b46cc21"||
   rev3.partGroups.flat().filter(p=>p.role==="running-head").map(p=>p.id).join(",")!==rev3Names.join(",")))
   block("unverified Rev3 steel topology");
 const rev3Reference:SharedOrigin={origin:[321,22,105],partIds:rev3Names};
 const refs=new Map<string,RailVec>();
 for(const group of [j.sharedOrigins,...(east?[east,rev3Reference]:[])])
   for(const id of group.partIds){if(refs.has(id))block("duplicate steel origin owner "+id);refs.set(id,group.origin);}

 if(welded?j.pineWeldSHA!=="a7b98b4cf5be5c669e669e410c620f9c66cfe47f2616acf56c937dd97230c82a":!!j.pineWeldSHA)
   block("incorrect pine steel witness identity");
 const physical=new Set<string>(),foundCaps=new Set<string>(),seenEdges=new Set<string>();
 const compiled=j.sections.map(s=>{
   const owner=s.id,heads:string[]=[];
   const groups=s.partGroups.map(parts=>{
     for(const p of parts){
       if(physical.has(p.id))block("duplicate physical component "+p.id);
       physical.add(p.id);if(cap.has(p.role))foundCaps.add(p.id);if(head.has(p.role)){
         heads.push(p.id);
         if(welded){
           if(p.positions.some((x,i)=>Math.fround(Math.fround(x)-coherentFrame[i%3])+coherentFrame[i%3]!==Math.fround(x)))
             block("precision frame would change a verified world vertex "+p.id);
           refs.set(p.id,coherentFrame);
         }
       }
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
 if(physical.size!==(welded?6439:6441)||foundCaps.size!==22||new Set(j.physicalCaps).size!==22||
   j.physicalCaps.some(id=>!foundCaps.has(id))||[...refs.keys()].some(id=>!physical.has(id)))
   block("incomplete stable components or held barriers");
 const cuts=prepareReturnTerrainParts(j.cuts,height);
 if(cuts.cells!==445)block("the known seven terrain owners did not cover exactly 445 unique half-cells");
 const m=compileFixedRailLane("main",compiled.flatMap(s=>s.run.edges),.16,6,0);
 if(Math.abs(m.lengthM-j.geoLengthM)>.001||Math.abs(m.lengthM-(profileR2?482.18048337040034:482.17938632932186))>.000001||
   !assertPoint(m.at(0).position,j.endpoints.west)||!assertPoint(m.at(m.lengthM).position,j.endpoints.east))
   block("old entrances not aligned with the actual track limits");
 const fits=compiled.slice(1).map((b,i)=>{
   const a=compiled[i].run;return compileReturnFit(a,b.run,[{id:a.ends.end,revision:a.revision,geometrySha256:a.geometrySha256},
    {id:b.run.ends.start,revision:b.run.revision,geometrySha256:b.run.geometrySha256}]);
 });
 return {sha,metres:m.lengthM,compiled,fits,caps:j.physicalCaps,cuts,endpoints:j.endpoints,
   refs,welded,traffic:false as const};
}
function assertPoint(a:RailVec,b:RailVec){return Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])<.001;}

/** Mounts one set of real approved parts (including all engineering
 * barriers), then observes. It neither applies old-world cuts nor yields
 * a driver, a path registry, a cleared cap or a custody lease. */
export function mountUnifiedReturnClosed(scene:T.Scene,world:R.World,p:Awaited<ReturnType<typeof prepareUnifiedReturn>>){
 const objects=new Map<string,R.Collider>(),authoredVisualCaps=new Map<string,T.Object3D>(),byHandle=new Map<number,string>();
 for(const s of p.compiled)for(const group of s.groups){
   const m=mountReturnMeshes(scene,world,group,true,p.refs,p.welded);
   for(const pair of m.colliders){objects.set(...pair);byHandle.set(pair[1].handle,pair[0]);}
   for(const mesh of m.root.children)if(p.caps.includes(mesh.name))authoredVisualCaps.set(mesh.name,mesh);
 }
 const closed=p.caps.map(id=>{
   const q=objects.get(id);
   if(!q||!q.isValid()||!q.isEnabled()||q.isSensor()||world.getCollider(q.handle)!==q)
     return block("original closed trial fixture not present "+id);
   return id;
 });
 const proveJoint=(i:number)=>{
   const a=p.compiled[i],b=p.compiled[i+1],f=p.fits[i];
   const before=a.heads.map(id=>objects.get(id)!),after=b.heads.map(id=>objects.get(id)!);
   const q=auditReturnRunningHeads(world,f,{before,after});
   return {from:a.owner,to:b.owner,...q,negativeWhenMissingMate:!auditReturnRunningHeads(world,f,{before,after:[]}).proved};
 };
 const readbacks=p.fits.map((_,i)=>proveJoint(i));
 const jointOffsets:number[]=[];let acc=0;
 for(const f of p.fits){acc+=f.before.lengthM;jointOffsets.push(p.metres-acc);}
 const routeTrack=new Set(p.compiled.flatMap(s=>s.heads).map(id=>objects.get(id)!));
 const measured=compileFixedRailLane("main",p.compiled.flatMap(s=>s.run.edges),.16,6,0);
 const jointProofs=p.welded?[
   ...[-.53,.53].map(side=>({m:19.22564735864496,side,owners:Array(2).fill("m02.return.jade-bank-pine-gap.steel.continuous-10-11."+side) as [string,string]})),
   {m:77.81783657446256,side:-.53,owners:["m02.return.fold-final.head.16.0.53","m02.return.fold-final.head.17.0.53"] as [string,string]},
   {m:227.8408947830677,side:-.53,owners:["left-rail","m02.mid-east-outlet.head.0.-0.53"] as [string,string]},
   {m:227.8408947830677,side:.53,owners:["right-rail","m02.mid-east-outlet.head.0.0.53"] as [string,string]},
 ]:[];
 const wheelProof=new R.Cylinder(.0655,.16),wheelAxle=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),Math.PI/2);
 function localWitness(at:number,side:number){
   const setup=jointProofs.find(q=>q.side===side&&Math.abs(q.m-at)<=.00007);if(!setup)return false;
   const w=(s:number)=>{const f=railFrame(measured.at(s));return {f,p:f.p.clone().addScaledVector(f.right,side)};};
   const y=new T.Vector3(0,1,0),d=y.clone().negate(),{f,p}=w(at);
   for(const [i,id] of setup.owners.entries()){
     const c=objects.get(id);
     if(!c||!routeTrack.has(c)||!c.isValid()||!c.isEnabled()||c.isSensor()||world.getCollider(c.handle)!==c)return false;
     const owns=(x:R.Collider)=>x.handle===c.handle;
     const origin=w(at+(i===0?-.002:.002)).p.addScaledVector(y,.38);
     const face=world.castRayAndGetNormal(new R.Ray(origin,d),.29,true,undefined,undefined,undefined,undefined,owns);
     if(!face||face.normal.y<.92||Math.abs(face.timeOfImpact-.174)>.024)return false;
     const hit=world.castShape(p.clone().addScaledVector(f.u,.54),f.q.clone().multiply(wheelAxle),d,wheelProof,0,.29,true,undefined,undefined,undefined,undefined,owns);
     if(!hit||hit.normal1.y<.92||Math.abs(hit.time_of_impact-.174)>.024)return false;
   }
   return true;
 }
 function witnessReturningWheels(m:number){
   let samples=0,maxM=0;
   const y=new T.Vector3(0,1,0),down=y.clone().negate();
   for(const axle of [-.78,.78])for(const side of [-.53,.53]){
      const q=m+axle;
      // The actual old mouths have distinct owners and their own live 16
      // probes. Never ask a new owner to impersonate either old rail.
      if(q<0||q>p.metres)continue;
      const f=railFrame(measured.at(p.metres-q)),origin=f.p.clone().addScaledVector(f.right,side).addScaledVector(y,.38);
      const hit=world.castRayAndGetNormal(new R.Ray(origin,down),.29,true,undefined,undefined,undefined,undefined,c=>routeTrack.has(c));
      samples++;
      const error=hit?Math.abs(hit.timeOfImpact-.174):Infinity;
      if(hit?(hit.normal.y<.92||error>.024):!localWitness(p.metres-q,side))return {ready:false,samples,maxM,atM:q,side,xyz:origin.toArray(),
        owner:hit?byHandle.get(hit.collider.handle):null,missing:!hit};
      if(Number.isFinite(error))maxM=Math.max(maxM,error);
   }
   return {ready:true,samples,maxM};
 }
 function watchReturning(a:number,b:number){
   const near=jointOffsets.flatMap((m,i)=>Math.max(a,b)>=m-1.72&&Math.min(a,b)<=m+1.72?[i]:[]);
   return near.map(i=>({...proveJoint(i),positionM:jointOffsets[i]}));
 }
 // The callback is sampled at the physical transaction, after old caps,
 // all bodies, both mouths, source digest and every native seam were checked.
 // No guessed collision handles and no sensors may stand in for a buffer.
 function releaseIsolatedInterior(check:()=>boolean){
   if(import.meta.env.VITE_WS_U01_RETURN_MOUTH_PILOT!=="lap"||!check())return null;
   const selected=closed.map(id=>({id,col:objects.get(id),mesh:authoredVisualCaps.get(id)}));
   if(selected.length!==22||selected.some(q=>!q.col||!q.col.isValid()||!q.col.isEnabled()||q.col.isSensor()||
       !q.mesh?.parent||world.getCollider(q.col.handle)!==q.col)||p.fits.some((_,i)=>!proveJoint(i).proved)||!check())return null;
   for(const q of selected){world.removeCollider(q.col!,false);q.mesh!.removeFromParent();}
   world.updateSceneQueries();
   return selected.map(q=>q.id);
 }
 function commissionedSpan(side:"jade"|"s43"){
   const first=side==="jade",source=first?p.compiled[0]:p.compiled.at(-1)!;
   const raw=first?p.fits[0].before:p.fits.at(-1)!.after;
   const after:Lane=first?raw:{...raw,at:s=>{
      const q=raw.at(raw.lengthM-s);
      return {...q,tangent:[-q.tangent[0],-q.tangent[1],-q.tangent[2]],bankRad:-q.bankRad};
   }};
   return {after,heads:source.heads.map(id=>objects.get(id)!)};
 }
 function inspectOldMouth(side:"jade"|"s43",port:OldMouth,requireOldCap=true){
   const capInstalled=port.cap.isValid()&&port.cap.isEnabled()&&!port.cap.isSensor()&&world.getCollider(port.cap.handle)===port.cap;
   if(requireOldCap&&!capInstalled) return block("the old working port must remain physically closed");
   const {after,heads:afterHeads}=commissionedSpan(side);
   const before=approach(port),a=railFrame(before.at(before.lengthM)),b=railFrame(after.at(0));
   const fit={before,after,gapM:a.p.distanceTo(b.p),tangentDot:a.f.dot(b.f),rollDot:a.u.dot(b.u)};
   if(fit.gapM>.001||fit.tangentDot<.99985||fit.rollDot<.99985)return block("old physical port frame no longer mates with same pin "+side);
   const native=auditReturnRunningHeads(world,fit,{before:port.heads,after:afterHeads});
   const missingOld=!auditReturnRunningHeads(world,fit,{before:[],after:afterHeads}).proved;
   const missingNew=!auditReturnRunningHeads(world,fit,{before:port.heads,after:[]}).proved;
   const probe=railFrame(before.at(before.lengthM-.60)),direction=probe.f;
   const capRay=capInstalled?world.castRay(new R.Ray(probe.p.clone().addScaledVector(probe.u,side==="jade"?.65:.51),
     direction),1.6,true,undefined,undefined,undefined,undefined,c=>c.handle===port.cap.handle):null;
   return {side,xyz:b.p.toArray(),gapM:fit.gapM,tangentDot:fit.tangentDot,rollDot:fit.rollDot,native,missingOld,missingNew,
     nearCap:capRay?.collider.handle===port.cap.handle,held:capInstalled,authority:false as const};
 }
 return {sha:p.sha,metres:p.metres,physicalObjects:objects.size,heldFixtures:closed,seams:readbacks,inspectOldMouth,commissionedSpan,watchReturning,witnessReturningWheels,releaseIsolatedInterior,name:(c:R.Collider)=>byHandle.get(c.handle),
   terrainApplied:false,installed:false,authorized:false,realWorldDriver:false};
}
