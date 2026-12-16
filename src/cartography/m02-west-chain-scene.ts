import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import {height,mountWestChainTerrainOpenings} from "../land";
import type {Physics} from "../physics";
import {mountSampleStoneRelocation,sampleStoneObservation,readPineInspection} from "../world/scenery";
import approved from "../../studio/examples/m02/jade-s43-return-west-chain-rev2-batch.hold.json";
import westBatch from "../../studio/examples/m02/jade-s43-return-batch-west.json";
import portal from "../../studio/examples/m02/jade-s43-return-bridge-portal.candidate.json";
import bank0 from "../../studio/examples/m02/jade-s43-return-jade-bank-south.candidate.json";
import bank1 from "../../studio/examples/m02/jade-s43-return-jade-bank-south-outer.candidate.json";
import pins from "./m02-west-rev2-inspection.json";
import {prepareReturnMeshes,mountReturnMeshes,type ReturnMesh} from "./m02-return-shared-mesh";
import {compileFixedRailLane,type RailEdge} from "./rail-line";
import {railFrame} from "./rail-volume";

const mode=import.meta.env.VITE_WS_U01_WEST_CHAIN??"",armed=mode==="cut";
type XYZ=readonly [number,number,number];
type Index=readonly [x:number,z:number,side:0|1];
type Patch={cell:number[];triangleIndex:number;replaceWith:number[][][]};
type Part={id:string;role:string;vertices:number[][];indices:number[]};
type Slice={edges:readonly RailEdge[];parts:readonly Part[];gaugeM:number;links?:unknown[];cut?:{patch:Patch[]}};
type Section={id:string;parts:ReturnMesh[];lane:ReturnType<typeof compileFixedRailLane>;patches:Patch[];skipOld:boolean};
const V=T.Vector3,fa=(s:string):never=>{throw Error("West cold construction: "+s);},ek=(x:number,z:number,k:number)=>x+","+z+":"+k;
const digest=async(b:ArrayBuffer)=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",b)),x=>x.toString(16).padStart(2,"0")).join("");
const colors:Record<string,number>={"rail-head":0x8d9ca3,"running-head":0x8d9ca3,"run-head":0x8d9ca3,"physical-crown":0x635b54};
const names:Record<string,string>={
 "jade-bank-pine-gap":"jade-bank-pine-gap","jade-buffer-bore":"jade-protected-short-bore-rev2","subgap-closure":"jade-final-west-closure",
 "deep-hollow":"jade-fold-hollow","supported-fold":"jade-fold-bend","dry-approach":"jade-fold-approach","stone.311-span":"middle-jade-rock-span-rev2","west-valley":"return-west-valley"
};
let prepared:{sections:Section[];expected:Map<string,string>;grouped:Index[][];replacement:ReturnMesh[];maxResidual:number}|undefined;
export async function prepareWestChain(){
 if(prepared||!["cut","baseline"].includes(mode)||approved.authorization.enableDispatch||approved.authorization.loopCount!==0||
   approved.authorization.links.length||approved.authorization.defaultMutation)fa("closed Rev2 manifest required");
 const ids=new Set<string>(),expected=new Map(approved.cut.manifest as [string,string][]),actual=new Map<string,string>();
 if(expected.size!==approved.cut.uniqueIndexCount||expected.size!==134)fa("inconsistent exact source manifest");
 const patchLists:Index[][]=[],replacement:ReturnMesh[]=[],sections:Section[]=[];
 let maxResidual=0;
 for(const item of approved.readOrder){
  if(item.open)fa("unapproved open section "+item.id);
  let source:unknown;
  const id=item.id;
  if(id==="jade-bank-south")source=bank0;
  else if(id==="jade-bank-south-outer")source=bank1;
  else if(id==="original-dock-portal")source=portal;
  else if(id==="west-bridge")source=westBatch;
  else{
   const material=pins.find(q=>q.id===names[id]);
   if(!material||material.sha256!==item.sha256)fa("no exact material pin "+id);
   const r=await fetch("./v01f/west-inspect/"+material!.id+".json",{redirect:"error",mode:"same-origin"});
   if(!r.ok)fa("missing exact civil asset "+id);
   const raw=await r.arrayBuffer();
   if(raw.byteLength>720000||await digest(raw)!==item.sha256)fa("changed payload "+id);
   source=JSON.parse(new TextDecoder().decode(raw));
  }
  const j=source as {geometry?:Slice;bridge?:Slice;westBridge?:Slice;rail?:Slice&{controls?:RailEdge["points"]};parts?:Part[];cut?:{triangles:Patch[]}};
  const shape=(j.geometry??j.bridge??j.westBridge??j.rail)??fa("no structural geometry "+id);
  const pts=(j.rail?.controls?[{id:"m02.return.original-dock.real-rail",points:j.rail.controls}]:shape.edges) as RailEdge[];
  const edges=item.reverse?pts.slice().reverse().map(x=>({...x,points:x.points.slice().reverse() as unknown as RailEdge["points"]})):pts;
  const lane=compileFixedRailLane("main",edges,.16,6,0);
  if(shape.gaugeM!==approved.gaugeM||shape.links?.length||Math.abs(lane.lengthM-item.lengthM)>.001)fa("geometry/topology mismatch "+id);
  const patches=j.cut?.triangles??shape.cut?.patch??[];
  const group:Index[]=[];
  for(const patch of patches){
    const [x,z]=patch.cell,k=patch.triangleIndex,tag=ek(x,z,k),signature=JSON.stringify(patch.replaceWith);
    if(patch.cell.length!==2||!Number.isSafeInteger(x)||!Number.isSafeInteger(z)||(k!==0&&k!==1)||expected.get(tag)!==id)fa("unapproved half-cell "+tag);
    if(actual.has(tag)){if(actual.get(tag)!==signature)fa("conflicting same half-cell "+tag);continue;}
    actual.set(tag,signature);group.push([x,z,k as 0|1]);
    const A=height(x,z),B=height(x,z+1),C=height(x+1,z),D=height(x+1,z+1);
    let area=0;
    for(const triangle of patch.replaceWith){
      if(triangle.length!==3||triangle.some(q=>q.length!==3||q.some(y=>!Number.isFinite(y))))fa("invalid replacement triangle "+tag);
      const [p,q,r]=triangle,w=(q[0]-p[0])*(r[2]-p[2])-(q[2]-p[2])*(r[0]-p[0]);
      if(w>=-1e-10)fa("replacement reverses original upward frame "+tag);
      area-=w/2;
      for(const [a,y,b] of triangle){
        const u=a-x,v=b-z;
        if(u< -1e-7||u>1+1e-7||v< -1e-7||v>1+1e-7||(k===0?u+v>1+1e-7:u+v<1-1e-7))fa("patch spills into adjacent terrain "+tag);
        const base=k===0?A+(C-A)*u+(B-A)*v:D+(B-D)*(1-u)+(C-D)*(1-v);
        maxResidual=Math.max(maxResidual,Math.abs(y-base));
      }
    }
    if(area>.50001)fa("patch adds excess surface "+tag);
    if(patch.replaceWith.length){
      const positions=patch.replaceWith.flat(2);
      replacement.push({id:"m02.west.patch."+x+"."+z+"."+k,positions,indices:Array.from({length:positions.length/3},(_,i)=>i),color:0x706457});
    }
  }
  if(group.length)patchLists.push(group);
  const parts=(shape.parts??j.parts??fa("missing parts "+id)).map(p=>{
    if(ids.has(p.id)||typeof p.role!=="string"||!p.vertices.every(v=>v.length===3&&v.every(Number.isFinite)))fa("bad mesh or duplicate identity "+p.id);
    ids.add(p.id);return {id:p.id,positions:p.vertices.flat(),indices:p.indices,color:colors[p.role]??0x68594f};
  });
  if(parts.length!==item.meshCount)fa("incomplete registered bundle "+id);
  sections.push({id,parts,lane,patches,skipOld:sections.length<3});
 }
 if(actual.size!==expected.size||patchLists.length!==3||maxResidual>.003)
   fa("pre-reviewed source triangle no longer matches terrain; maxY="+maxResidual+" actual="+actual.size);
 for(let i=1;i<sections.length;i++){
  const before=sections[i-1].lane,p=railFrame(before.at(before.lengthM)),q=railFrame(sections[i].lane.at(0));
  if(p.p.distanceTo(q.p)>.001||p.f.dot(q.f)<.99985)fa("native closed pair gap "+i);
 }
 // Fully prevalidate before changing the shared terrain mask. Call the same
 // half-cell machinery as the previously accepted portal experiment.
 for(const s of sections)for(let k=0;k<s.parts.length;k+=400)prepareReturnMeshes(s.parts.slice(k,k+400));
 prepareReturnMeshes(replacement);
 prepared={sections,expected,grouped:patchLists,replacement,maxResidual};
 if(armed){
   mountWestChainTerrainOpenings(patchLists);
   mountSampleStoneRelocation(portal.cut.sceneryMove[0]);
 }
}
function checkIndex(vertices:ArrayLike<number>,ix:ArrayLike<number>,has:Set<string>){
 for(let k=0;k<ix.length;k+=3){
   const points=[ix[k],ix[k+1],ix[k+2]].map(i=>[vertices[i*3],vertices[i*3+2]]);
   if(points.some(q=>q.some(x=>Math.abs(x-Math.round(x))>1e-5)))continue;
   const x=Math.round(Math.min(...points.map(q=>q[0]))),z=Math.round(Math.min(...points.map(q=>q[1])));
   if(Math.max(...points.map(q=>q[0]))-x>1.00001||Math.max(...points.map(q=>q[1]))-z>1.00001)continue;
   const part=points.some(([x0,z0])=>Math.abs(x0-x)+Math.abs(z0-z)<1e-5)?0:1;
   has.add(ek(x,z,part));
 }
}
export async function mountClosedWestChain(phys:Physics,scene:T.Scene,canvas:HTMLCanvasElement){
 const p=prepared??fa("cold terrain registration not ready"),{world}=phys;
 const former=new V().copy(phys.body.translation()),center=phys.center.split(",").map(Number);
 const restore=center.length===2&&center.every(Number.isFinite)?new V(center[0]*32+16,former.y,center[1]*32+16):former;
 const source=p.grouped.flat(),desired=new Set(p.expected.keys()),stockRender=new Set<string>(),relevantFar=new Set<string>();
 function isTerrain(a:T.Object3D):a is T.Mesh{
   return a instanceof T.Mesh&&!Array.isArray(a.material)&&a.material.name==="valley-floor";
 }
 scene.traverse(m=>{
   if(!isTerrain(m)||!m.geometry.index)return;
   const target=m.parent instanceof T.LOD&&m.parent.levels[1]?.object===m?relevantFar:stockRender;
   checkIndex(m.geometry.attributes.position.array,m.geometry.index.array,target);
 });
 for(const key of desired)if(stockRender.has(key)===armed||armed&&relevantFar.has(key))fa("render replaced wrong original half "+key);
 const paired=source.filter(([x,z,k])=>!desired.has(ek(x,z,1-k)));
 if(paired.some(([x,z,k])=>!stockRender.has(ek(x,z,1-k))))fa("untouched adjacent render half lost");
 const neighborSources=new Set<string>();
 const watchedChunks=new Set<string>();
 let baselineRays=0;
 const oldStone=sampleStoneObservation()??fa("native old stone not registered");
 const expectedStone=armed?portal.cut.sceneryMove[0].next:portal.cut.sceneryMove[0].old;
 if(Math.hypot(oldStone.visual[0]-expectedStone[0],oldStone.visual[2]-expectedStone[2])>.001)fa("wrong protected stone placement");
 const bumper=approved.stops.keepInstalledJadeFront.preservedBox.xyz as unknown as XYZ;
 const nativeStop=()=>{let c:R.Collider|undefined;world.forEachCollider(q=>{if(q.shapeType()===R.ShapeType.Cuboid
     &&new V().copy(q.translation()).distanceTo(new V(...bumper))<.001&&q.isEnabled()&&!q.isSensor())c=q;});return c;};
 const keep=nativeStop()??fa("actual Jade safety stop missing");
 let stoneNative:number[]|undefined;
 try{
   for(const [x,z] of source){
     const key=Math.floor(x/32)+","+Math.floor(z/32);
     if(watchedChunks.has(key))continue;
     watchedChunks.add(key);phys.stream(new V(x+.4,0,z+.4));world.updateSceneQueries();
     const stock=phys.chunks.get(key)?.[0]??fa("no original physical terrain chunk "+key);
     if(armed){
       const vs=stock.vertices(),ix=stock.indices();
       if(!vs||!ix)fa("affected collision chunks must retain exact half-cell faces");
       checkIndex(vs!,ix!,neighborSources);
     }else{
       for(const [X,Z,K] of source.filter(q=>Math.floor(q[0]/32)+","+Math.floor(q[1]/32)===key)){
         const c=K===0?.23:.77,top=height(X,Z)+20;
         const ray=world.castRay(new R.Ray(new V(X+c,top,Z+c),new V(0,-1,0)),42,true,
           undefined,undefined,undefined,undefined,q=>q.handle===stock.handle);
         if(!ray)fa("default original half has no native surface "+ek(X,Z,K));
         baselineRays++;
       }
     }
   }
   if(armed&&(source.some(([x,z,k])=>neighborSources.has(ek(x,z,k)))||
     paired.some(([x,z,k])=>!neighborSources.has(ek(x,z,1-k)))))fa("actual collider mask differs from render terrain");
   phys.stream(new V(...expectedStone as unknown as XYZ));world.updateSceneQueries();
   const [lo,hi]=armed?portal.cut.sceneryMove[0].native.toY:portal.cut.sceneryMove[0].native.fromY;
   let match=0;
   world.forEachCollider(c=>{
     const t=c.translation();if(c.shapeType()===R.ShapeType.Cylinder&&Math.hypot(t.x-expectedStone[0],t.z-expectedStone[2],t.y-(lo+hi)*.5)<.001){
       match++;stoneNative=[t.x,t.y,t.z];
     }
   });
   if(match!==1)fa("physical original-scenery stone missing/duplicated");
 }finally{phys.stream(restore);world.updateSceneQueries();}
 if(keep!==nativeStop()||former.distanceTo(new V().copy(phys.body.translation()))>0)fa("old authority or avatar altered");
 const all=p.sections.filter(s=>!s.skipOld).flatMap(s=>s.parts);
 let loaded=0,replacements=0,meshFingerprint=0;
 const stopReads=[{id:"jade",xyz:new V().copy(keep.translation()).toArray(),physical:keep.isValid()&&keep.isEnabled()&&!keep.isSensor()}];
 if(armed){
   for(let k=0;k<all.length;k+=400)loaded+=mountReturnMeshes(scene,world,prepareReturnMeshes(all.slice(k,k+400)),true).colliders.size;
   const pairs=mountReturnMeshes(scene,world,prepareReturnMeshes(p.replacement),true);
   const xyz=new V();
   for(const item of pairs.root.children){
     const m=item as T.Mesh,c=pairs.colliders.get(m.name),a=m.geometry.attributes.position.array;
     if(!c||!c.isValid()||c.isSensor()||!c.isEnabled())fa("missing exact physical replacement "+item.name);
     const vs=c!.vertices(),ar=c!.indices(),shift=xyz.copy(c!.translation());
     if(!vs||!ar||ar.length!==m.geometry.index!.count)fa("replacement triangle count mismatch "+item.name);
     // Rapier may weld duplicate positions in each indexed mesh. Compare
     // physical world triangles (including oriented winding), not buffer
     // indices that are incidental to the weld layout.
     const index=m.geometry.index!,n=ar!.length/3,seen=new Set<number>();
     for(let i=0;i<n;i++){
       let match=-1;
       for(let j=0;j<n&&match<0;j++)if(!seen.has(j))
         for(let r=0;r<3&&match<0;r++){
           let ok=true;
           for(let vertex=0;vertex<3&&ok;vertex++)for(let k=0;k<3;k++){
             const real=vs![ar![j*3+((vertex+r)%3)]*3+k]+shift.getComponent(k),visual=a[index.getX(i*3+vertex)*3+k];
             if(Math.abs(real-visual)>.00008){ok=false;break;}
           }
           if(ok)match=j;
         }
       if(match<0)fa("unmatched oriented Three/Rapier triangle "+item.name+" "+i);
       seen.add(match);
     }
     replacements++;meshFingerprint+=ar!.length/3;
   }
   // Keep the original experiment's exact solid closures, independent of
   // the retained Jade front stop. This candidate creates no station or run.
   const west=p.sections.find(s=>s.id==="west-valley")!.lane,east=p.sections.at(-1)!.lane;
   for(const [id,f] of [["west",railFrame(west.at(.19))],["east",railFrame(east.at(east.lengthM-.19))]] as const){
     const at=f.p.clone().addScaledVector(f.u,.85);
     const m=new T.Mesh(new T.BoxGeometry(.22,1.20,1.44),new T.MeshLambertMaterial({color:0xaa5738}));
     m.name="m02.return.sample-locked-"+id;m.position.copy(at);m.quaternion.copy(f.q);scene.add(m);
     const box=world.createCollider(R.ColliderDesc.cuboid(.11,.60,.72).setTranslation(...at.toArray()).setRotation(f.q));
     if(!box.isValid()||!box.isEnabled()||box.isSensor()||new V().copy(box.translation()).distanceTo(at)>.001)fa("physical end closure failed "+id);
     stopReads.push({id,xyz:new V().copy(box.translation()).toArray(),physical:true});

   }
   world.updateSceneQueries();
 }
 if(armed&&["1","2"].includes(import.meta.env.VITE_WS_U01_WEST_RUNOFF??"")){
   const {mountClosedWestRunoff}=await import("./m02-west-runoff-scene");
   await mountClosedWestRunoff(phys,scene,canvas,stopReads);
 }
 const pine=readPineInspection();
 if(!pine||pine.instance!=="plots.plants[490]"||pine.model!=="CommonTree_1"||
    pine.duplicatesAtOldRoot!==(armed?0:1)||!pine.parts.length)fa("single surveyed tree render missing");
 canvas.dataset.m02WestColdChain=JSON.stringify({mode,partsMounted:loaded,actualRenderRemoved:armed?desired.size:0,actualNativeRemoved:armed?desired.size:0,
   originalExpected:desired.size,oldAdjacentRetained:paired.length,patchMeshCount:replacements,matchingTriangles:meshFingerprint,
   baselineNativeRays:baselineRays,exactOldStone:{render:oldStone.visual,native:stoneNative},oldBumper:keep.translation(),pine,
   maxResidualM:p.maxResidual,restoredOrdinaryPose:true,trafficAuthorized:false,rain:"NOT RUN",stops:stopReads.length,stopReads});
}
