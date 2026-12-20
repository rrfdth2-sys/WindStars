// The only opening here is from one isolated engineering section into another.
// No public sockets are registered; both outer closures remain physically solid.
import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import {compileFixedRailLane,type RailEdge,type RailVec} from "./rail-line";
import {railFrame} from "./rail-volume";
import {auditReturnRunningHeads,compileReturnFit,type BuiltReturnRun} from "./m02-return-seam";
import {compileNorthBatchCuts,type compileNorthClosedBatch,type mountNorthClosedBatch} from "./m02-north-batch";
import {mountReturnMeshes,prepareReturnMeshes,type ReturnMesh,type ReturnSharedOrigins} from "./m02-return-shared-mesh";

type Batch=ReturnType<typeof compileNorthClosedBatch>;
type Mounted=ReturnType<typeof mountReturnMeshes>;
type Part={id:string;role:string;vertices:number[][];indices:number[]|number[][]};
type FixedPort={id:string;position:number[];tangent:number[];lockedClosed:boolean};
type Old={geometry:{id:string;revision:number;gaugeM:number;edges:RailEdge[];lengthM:number;
 parts:Part[];links:unknown[];cut:{patch:Parameters<typeof compileNorthBatchCuts>[0];sceneryMove:unknown[]};sockets:FixedPort[]}};
type Splice={schema:string;source:Record<string,string>;geometry:{
 id:string;routeAuthority:boolean;closedExternalCap:string;interiorFixtureCapOmissionsOnly:string[];
 predecessorReplacement:{edge:RailEdge;parts:{id:string;action:string;replacement?:Part}[];
 retainedWithoutModification:number;sourceCutPatch:string;terrainDiff:unknown[];approvedSurfaceMoved:boolean}};
 proof:{originalLengthM:number;removedTailM:number;lengthWithExistingCoreAndRetainedRidgeM:number;spliceChainage:number[];
 realPositive:{sweeps:number;hits:Record<string,unknown>};oldUntrimmedNegative:{hits:Record<string,number>}}};
const bad=(m:string):never=>{throw Error("M02 isolated North splice: "+m);};
const oldDigest="6bddb54e1feefca8ebd6c7bc1d77f8cdcf2c82f8d8491fee76c01a95077cdc45";
export const northSpliceSHA="5e70841957b272c2a191ffabfc5bca8f6ae98b054458065c30365a70b8138a93";
const near=(a:readonly number[],b:readonly number[])=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])<.001;
const colors:Record<string,number>={"running-head":0x81929c,"rail-seat":0x6a5141};
const guardId="m02.north.assembled.south-physical-guard";
export function compileNorthSplice(oldInput:unknown,input:unknown,batch:Batch,center:{
  id:string;edges:readonly RailEdge[];steel:readonly string[];caps:readonly string[];sha:string;
}){
 const old=(oldInput as Old)?.geometry,p=input as Splice,s=p?.geometry,q=s?.predecessorReplacement;
 if(!old||!q||p.schema!=="windstars.m02.north.phase1.reversible-splice.v1"||p.source.preciseBatch!==batch.sha||
  p.source.oldRidge!==oldDigest||p.source.center!==center.sha||p.source.wall!=="0e8bac45b75eca3d2decdfae2b43e5f86ceaf7e69ab4888fa8b8a81f5b2147ae"||
  p.source.platform!=="ac7b0af6be48a6a16913deea1ebf85c5421b3226b877eef6e10235ed06259974"||
  p.source.shaft!=="b047b513f3d077bcfe599e070b984d323dd9af43545631cd6f8f467b4e2e4fe7"||
  s.routeAuthority!==false||old.gaugeM!==1.06||old.revision!==1||old.links.length||old.cut.sceneryMove.length||
  old.sockets.length!==2||old.sockets.some(x=>!x.lockedClosed)||old.edges.length!==1||
  !near(old.edges[0].points[0],q.edge.points[0])||q.edge.id!==old.edges[0].id||
  q.terrainDiff.length||q.sourceCutPatch!=="retain byte-for-byte"||q.approvedSurfaceMoved!==false||
  q.retainedWithoutModification!==157||q.parts.length!==96||batch.pieces.length!==4||batch.cuts.cells.length||
  p.proof.realPositive.sweeps!==360||Object.keys(p.proof.realPositive.hits).length)
   return bad("exact source contract or no-change requirements failed");
 const edits=new Map(q.parts.map(e=>[e.id,e])),allIds=new Set(old.parts.map(x=>x.id));
 if(edits.size!==96||allIds.size!==253||[...edits.keys()].some(id=>!allIds.has(id))||
   q.parts.filter(x=>x.action==="isolate-suffix").length!==88||
   q.parts.filter(x=>x.action==="trim-at-handoff-plane").length!==8)
   return bad("isolated old tail must remove exactly the measured 88 suffix pieces and trim eight");
 const oldParts=old.parts.flatMap(x=>{
   const edit=edits.get(x.id);
   if(!edit)return [x];
   if(edit.action==="isolate-suffix"){if(edit.replacement)bad("removed suffix cannot emit substitute solid");return [];}
   const next=edit.replacement;
   if(!next||next.id!==x.id||next.role!==x.role)return bad("trim must keep the same part identity and role "+x.id);
   return [next];
 });
 const cuts=compileNorthBatchCuts(old.cut.patch);
 if(cuts.cells.length!==22||cuts.mesh.length!==1)bad("retained old surface cut revision mismatch");
 const oldMeshes=prepareReturnMeshes(oldParts.map<ReturnMesh>(x=>({id:x.id,positions:x.vertices.flat(),indices:x.indices.flat(),
  color:colors[x.role]??0x686157})));
 const oldSteel=oldParts.filter(x=>x.role==="rail-head").map(x=>x.id);
 if(oldSteel.length<2||center.steel.length!==64||center.caps.length!==2)bad("old ridge and center steel/cap ownership required");
 const before:BuiltReturnRun={id:old.id,revision:old.revision,geometrySha256:oldDigest,gaugeM:1.06,mode:"ISOLATED_CONSTRUCTION",
  ends:{start:old.id+".in",end:old.id+".out"},edges:[q.edge],limits:{grade:.16,radiusM:6,bankDeg:0}};
 const core:BuiltReturnRun={id:center.id,revision:1,geometrySha256:center.sha,gaugeM:1.06,mode:"ISOLATED_CONSTRUCTION",
  ends:{start:center.id+".in",end:center.id+".out"},edges:center.edges,limits:{grade:.16,radiusM:6,bankDeg:0}};
 const [a,b,c,d]=batch.pieces;
 const order=[before,a.run,b.run,core,c.run,d.run];
 const steel=[oldSteel,a.steel,b.steel,center.steel,c.steel,d.steel];
 const inner=[a.raw.ports[0].cap,a.raw.ports[1].cap,b.raw.ports[0].cap,b.raw.ports[1].cap,
  ...center.caps,c.raw.ports[0].cap,c.raw.ports[1].cap,d.raw.ports[0].cap];
 const outer=[guardId,d.raw.ports[1].cap] as const;
 if(s.closedExternalCap!==outer[1]||s.interiorFixtureCapOmissionsOnly.length!==inner.length||
  new Set(s.interiorFixtureCapOmissionsOnly).size!==inner.length||inner.some(x=>!s.interiorFixtureCapOmissionsOnly.includes(x)))
   bad("candidate-only internal cap list must match the exact nine physical fixtures");
 const fits=order.slice(0,-1).map((from,j)=>{ const to=order[j+1];return {
  id:"m02.north.assembled.join."+j,from:from.id,to:to.id,
  fit:compileReturnFit(from,to,[{id:from.ends.end,revision:from.revision,geometrySha256:from.geometrySha256},
       {id:to.ends.start,revision:to.revision,geometrySha256:to.geometrySha256}])};});
 let metres=0;
 const joins=fits.map((x,j)=>{
   metres+=x.fit.before.lengthM;
   if(Math.abs(metres-p.proof.spliceChainage[j])>.016)bad("edited seam not on actual planned steel");
   return {...x,atM:metres,j};
 });
 const last=metres+fits.at(-1)!.fit.after.lengthM,edges=order.flatMap(x=>x.edges),lane=compileFixedRailLane("main",edges,.16,6,0);
 if(Math.abs(last-lane.lengthM)>.015||Math.abs(lane.lengthM-p.proof.lengthWithExistingCoreAndRetainedRidgeM)>.016)
   bad("assembled lane length drift");
 return {old,oldMeshes:[...oldMeshes,...cuts.mesh],cuts:cuts.cells,oldSteel,oldId:old.id,oldLength:fits[0].fit.before.lengthM,
   exitPiece:d,centerId:center.id,shift:joins[2].atM,joins,steel,edges,lane,inner,outer,total:lane.lengthM};
}

export function extendNorthOccupied(base:ReturnType<typeof compileNorthSplice>,pine:Batch){
 if(pine.cuts.cells.length||pine.pieces.length!==2||pine.joins.length!==1)bad("pine phases must remain exactly two dry segments");
 const [a,b]=pine.pieces,tail=base.exitPiece;
 const oldPort=tail.raw.ports[1],newPort=a.raw.ports[0];
 if(oldPort.id!==newPort.id||oldPort.cap!==base.outer[1])bad("pine stage must begin at the actual old north end");
 const fit=compileReturnFit(tail.run,a.run,[
  {id:tail.run.ends.end,revision:tail.run.revision,geometrySha256:tail.run.geometrySha256},
  {id:a.run.ends.start,revision:a.run.revision,geometrySha256:a.run.geometrySha256}]);
 const joins=[...base.joins,{id:newPort.id,from:tail.run.id,to:a.run.id,fit,atM:base.total,j:base.joins.length},
  {id:pine.joins[0].id,from:a.run.id,to:b.run.id,fit:pine.joins[0].fit,atM:base.total+a.lane.lengthM,j:base.joins.length+1}];
 const edges=[...base.edges,...a.run.edges,...b.run.edges],lane=compileFixedRailLane("main",edges,.16,6,0);
 if(Math.abs(lane.lengthM-base.total-pine.metres)>.015)bad("extended length drift");
 return {...base,edges,lane,total:lane.lengthM,joins,steel:[...base.steel,a.steel,b.steel],exitPiece:b,
   inner:[...base.inner,oldPort.cap,a.raw.ports[0].cap,a.raw.ports[1].cap,b.raw.ports[0].cap],
   outer:[base.outer[0],b.raw.ports[1].cap] as const};
}

/** Mount everything sealed first. The caller installs the original prototype
 * and physical batch caps, and only removes nine QA stops after all native
 * steel/cap readbacks are positive. Never filter a cap from a motion query. */
export function mountNorthOccupiedTest(scene:T.Scene,world:R.World,compiled:ReturnType<typeof compileNorthSplice>,
 batch:ReturnType<typeof mountNorthClosedBatch>,center:Mounted,shared?:ReturnSharedOrigins,pine?:ReturnType<typeof mountNorthClosedBatch>){
 const old=mountReturnMeshes(scene,world,compiled.oldMeshes,true,shared);
 if(shared&&[...shared.keys()].filter(k=>k.startsWith(compiled.oldId+".")).some(k=>!old.colliders.get(k)))
   bad("shared reference does not own its two real retained old rails");
 const fixtures=new Map([[compiled.oldId,old],[compiled.centerId,center],...batch.mounts,...(pine?.mounts??[])]);
 const guardFrame=railFrame(compiled.lane.at(.19));
 const guardCenter=guardFrame.p.clone().addScaledVector(guardFrame.u,.85);
 const capMesh=new T.Mesh(new T.BoxGeometry(.22,1.20,1.44),new T.MeshLambertMaterial({color:0xb56f47}));
 capMesh.name=guardId;capMesh.position.copy(guardCenter);capMesh.quaternion.copy(guardFrame.q);old.root.add(capMesh);
 const guard=world.createCollider(R.ColliderDesc.cuboid(.11,.60,.72).setTranslation(guardCenter.x,guardCenter.y,guardCenter.z).setRotation(guardFrame.q));
 old.colliders.set(guardId,guard);
 world.updateSceneQueries();
 const capEntries=new Map<string,{col:R.Collider;mesh:T.Object3D;table:Map<string,R.Collider>}>();
 for(const item of [...compiled.inner,...compiled.outer]){
   const hits=[...fixtures.values()].flatMap(m=>{
     const col=m.colliders.get(item),mesh=m.root.children.find(o=>o.name===item);
     return col&&mesh?[{col,mesh,table:m.colliders}]:[];
   });
   if(hits.length!==1)return bad("an expected real cap is missing or duplicated "+item);
   const entry=hits[0];
   if(!entry.col.isValid()||!entry.col.isEnabled()||entry.col.isSensor()||world.getCollider(entry.col.handle)!==entry.col)
     return bad("expected exact solid fixture is not live "+item);
   capEntries.set(item,entry);
 }
 const [south,north]=compiled.outer.map(name=>capEntries.get(name)!.col);
 const exterior=()=>[south,north].map((col,i)=>{
   const f=railFrame(compiled.lane.at(i===0?.9:compiled.total-.9));
   const hit=world.castRay(new R.Ray(f.p.clone().addScaledVector(f.u,.8),f.f.clone().multiplyScalar(i===0?-1:1)),
    1.4,true,undefined,undefined,undefined,undefined,c=>c.handle===col.handle);
   return {id:compiled.outer[i],clearM:hit?.timeOfImpact??null,live:!!hit&&hit.collider.handle===col.handle&&col.isEnabled()&&!col.isSensor()};
 });
 const steelFor=(id:string,n:number)=>compiled.steel[n].map(x=>fixtures.get(id)?.colliders.get(x)!);
 const seams=compiled.joins.map(x=>{
   const active=()=>auditReturnRunningHeads(world,x.fit,{before:steelFor(x.from,x.j),after:steelFor(x.to,x.j+1)});
   return {id:x.id,atM:x.atM,proof:active};
 });
 const evidence=seams.map(s=>({id:s.id,atM:s.atM,...s.proof()})),ends=exterior();
 if(evidence.some(q=>!q.proved)||ends.some(e=>!e.live))
    return bad("all live twin-head fits and both actual outer stops must pass before withdrawing inner test caps");
 // Each fixture was positively found with its visible mesh and native handle.
 // No default source is altered; these are disposable engineering stop fixtures.
 for(const id of compiled.inner){
   const x=capEntries.get(id)!;world.removeCollider(x.col,false);x.mesh.removeFromParent();x.table.delete(id);
 }
 world.updateSceneQueries();
 const expected=seams.map(s=>({id:s.id,atM:s.atM,...s.proof()}));
 if(expected.some(q=>!q.proved)||exterior().some(e=>!e.live))bad("native seams or outer barriers not retained after tidy withdrawal");
 const owners=compiled.joins.map(x=>x.from).concat(compiled.joins.at(-1)!.to);
 const track=new Set(owners.flatMap((owner,j)=>steelFor(owner,j)));
 const objects=new Map([...fixtures.values()].flatMap(m=>[...m.colliders]));
 if(track.size!==compiled.steel.flat().length)bad("expected native rail heads are not separately held in the new assembled corridor");
 return {south,north,track,seams,objects,evidence:expected,outer:ends,withdrawnQaStops:[...compiled.inner],lane:compiled.lane};
}
