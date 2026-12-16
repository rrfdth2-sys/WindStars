import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import type {Physics} from "../physics";
import raw from "../../studio/examples/m02/jade-s43-return-west-runoff.candidate.json";
import {height,path,trail} from "../land";
import {waters} from "./water/map";
import {readPineInspection} from "../world/scenery";
import {prepareReturnMeshes,mountReturnMeshes} from "./m02-return-shared-mesh";

const V=T.Vector3,Q=T.Quaternion;
const fail=(why:string):never=>{throw Error("West runoff production: "+why);};
const g=raw.geometry;
const toVec=(p:number[])=>new V(p[0],p[1],p[2]);
const colors:Record<string,number>={"continuous-gravity-sleeve":0x787876,"shallow-gutter-invert":0x655b53,"founded-shallow-energy-basin":0x6b6258};
type Stop={id:string;xyz:number[];physical:boolean};
function readWater(x:number,z:number){
 const v=waters.surface(x,z,10.35);
 return [v?.body.id??null,v?.surfaceY??null,v?.bedY??null,v?.depth??null];
}
type XYZ=readonly number[];
// Same proof as the western terrain overlay: part-local native welding does
// not permit a missing/changed vertex, order or differently oriented triangle.
function proveShared(m:T.Mesh,c:R.Collider){
 const a=m.geometry.attributes.position.array,index=m.geometry.index,verts=c.vertices(),inds=c.indices(),o=c.translation();
 if(!index||!verts||!inds||index.count!==inds.length)return fail("physical indices absent "+m.name);
 const ix=index!,v=verts!,n=inds!,dict=new Map<string,number[]>();
 const off=[o.x,o.y,o.z],tag=(a:XYZ)=>a.map(v=>Math.floor(v/.001)).join(",");
 const center=(part:number,native:boolean)=>[0,1,2].map(k=>{
   let sum=0;
   for(let j=0;j<3;j++)sum+=native?v[n[part*3+j]*3+k]+off[k]:a[ix.getX(part*3+j)*3+k];
   return sum/3;
 });
 for(let j=0;j<n.length/3;j++){const k=tag(center(j,true)),q=dict.get(k)??[];q.push(j);dict.set(k,q);}
 const own=new Set<number>();
 for(let i=0;i<ix.count/3;i++){
   const ce=center(i,false),base=ce.map(x=>Math.floor(x/.001));let chosen=-1;
   for(const dx of [-1,0,1])for(const dy of [-1,0,1])for(const dz of [-1,0,1]){
     const options=dict.get([base[0]+dx,base[1]+dy,base[2]+dz].join(","))??[];
     for(const j of options)if(!own.has(j)&&chosen<0)
       for(let r=0;r<3&&chosen<0;r++){
         let ok=true;
         for(let k=0;k<9;k++){
           const vertex=Math.floor(k/3),axis=k%3,three=a[ix.getX(i*3+vertex)*3+axis],
             native=v[n[j*3+(vertex+r)%3]*3+axis]+off[axis];
           if(Math.abs(native-three)>.00008){ok=false;break;}
         }
         if(ok)chosen=j;
       }
   }
   if(chosen<0)fail("native/render oriented face disagreement "+m.name+" "+i);
   own.add(chosen);
 }
 return own.size;
}
export async function mountClosedWestRunoff(phys:Physics,scene:T.Scene,canvas:HTMLCanvasElement,stops:readonly Stop[]){
 if(import.meta.env.VITE_WS_U01_WEST_RUNOFF!=="1"||g.connectedS4!==false||g.routeGrant!==false||
    g.parts.length!==333||stops.length!==3||!stops.every(s=>s.physical))faGuard();
 function faGuard(){fail("dry closed construction prerequisites");}
 const {world}=phys,beforeBody=new V().copy(phys.body.translation()),oldCenter=phys.center.split(",").map(Number);
 const restore=oldCenter.length===2&&oldCenter.every(Number.isFinite)?new V(oldCenter[0]*32+16,beforeBody.y,oldCenter[1]*32+16):beforeBody;
 const plants=JSON.stringify(readPineInspection()),source=raw.proof.gutterPlusAprons;
 const points=source.flatMap(section=>section.apron.downstream.map(p=>[p.x,p.z]));
 const samples=points.map(([x,z])=>({x,z,terrain:height(x,z),distanceRoad:path(x,z),trail:trail(z),water:readWater(x,z)}));
 const hashInput=JSON.stringify(samples);
 const stopRefs=stops.map(s=>{
   const x=toVec(s.xyz);const matches:R.Collider[]=[];
   world.forEachCollider(c=>{if(c.shapeType()===R.ShapeType.Cuboid&&c.isEnabled()&&!c.isSensor()&&new V().copy(c.translation()).distanceTo(x)<.001)matches.push(c);});
   if(matches.length!==1)fail("missing exact prior stop "+s.id);
   return matches[0];
 });
 const batch=prepareReturnMeshes(g.parts.map(p=>{
   if(typeof p.role!=="string"||p.vertices.some(v=>v.length!==3||v.some(x=>!Number.isFinite(x))))fail("invalid civil mesh "+p.id);
   return {id:p.id,positions:p.vertices.flat(),indices:p.indices,color:colors[p.role]??0x776a5e};
 }));
 if(g.parts.some(p=>!p.id.startsWith("m02.return.west-runoff.")))fail("unexpected asset identity");
 const set=mountReturnMeshes(scene,world,batch,true);
 const roleCounts:Record<string,number>={};let pairedTriangles=0;
 for(const m of set.root.children){
   if(!(m instanceof T.Mesh))fail("non-physical render mesh");
   const c=set.colliders.get(m.name)??fail("missing actual runoff physical element "+m.name),role=g.parts.find(p=>p.id===m.name)!.role;
   if(!c.isValid()||!c.isEnabled()||c.isSensor())fail("disabled runoff fixture");
   pairedTriangles+=proveShared(m as T.Mesh,c);roleCounts[role]=(roleCounts[role]??0)+1;
 }
 const ownedHandles=new Set([...set.colliders.values()].map(c=>c.handle));
 const basins:unknown[]=[],bore:unknown[]=[],oldSceneRays:unknown[]=[];
 try{
   for(const s of source){
     const a=g.parts.find(p=>p.id===s.apron.id)??fail("missing designed basin"),sub=set.colliders.get(a.id)!;
     const reference=a.vertices.reduce((c,n)=>c.add(toVec(n)),new V()).multiplyScalar(1/a.vertices.length);
     phys.stream(reference);world.updateSceneQueries();
     const terrainHandles=new Set([...phys.chunks.values()].flatMap(g=>g.length?[g[0].handle]:[]));
     const ray=(p:T.Vector3,at:Set<number>)=>world.castRay(new R.Ray(p.clone().add(new V(0,12,0)),new V(0,-1,0)),28,true,
        undefined,undefined,undefined,undefined,c=>at.has(c.handle));
     const base=ray(reference,terrainHandles)??fail("actual apron missing original receiving ground"),
       floor=ray(reference,new Set([sub.handle]))??fail("receiving physical apron absent");
     const terrainY=reference.y+12-base.timeOfImpact,apronY=reference.y+12-floor.timeOfImpact;
     if(apronY-terrainY<.01||apronY-terrainY>.45||readWater(reference.x,reference.z)[0]!==null)fail("receiving apron not seated on the dry unchanged old map");
     basins.push({id:s.id,box:reference.toArray(),terrainY,apronY});
     for(const z of s.apron.downstream){
       const hit=ray(new V(z.x,z.y,z.z),terrainHandles)??fail("missing downstream dry old-ground ray");
       oldSceneRays.push({id:s.id,x:z.x,z:z.z,y:z.y+12-hit.timeOfImpact,nearPath:path(z.x,z.z),oldS4:readWater(z.x,z.z)[0]});
     }
     const pipe=g.parts.find(p=>p.id==="m02.return.west-runoff."+s.id+".sleeve")??fail("prior sealed construction sleeve missing");
     const rings=s.liner.rings,per=pipe.vertices.length/rings;if(!Number.isInteger(per)||per!==32)fail("undocumented sleeve framing");
     const frames=Array.from({length:rings},(_,i)=>pipe.vertices.slice(per*i,per*(i+1)).reduce((q,v)=>q.add(toVec(v)),new V()).multiplyScalar(1/per));
     const overlaps:unknown[]=[];
     for(const k of [2,8,14,20,25]){
       const p=frames[k];phys.stream(p);world.updateSceneQueries();
       const c=world.intersectionWithShape(p,new Q(),new R.Ball(.027),undefined,undefined,undefined,undefined,x=>x.handle!==phys.capsule.handle&&x.isEnabled()&&!x.isSensor());
       if(c){
         let owner=[...set.colliders].find(([,x])=>x.handle===c.handle)?.[0]??"existing host collider";
         for(const [key,chunk] of phys.chunks)if(chunk.some(x=>x.handle===c.handle))owner=(chunk[0].handle===c.handle?"terrain.":"nature.")+key;
         overlaps.push({ring:k,center:p.toArray(),owner,nativeCurrent:ownedHandles.has(c.handle)});
       }
     }
     bore.push({id:s.id,ringsRead:5,overlaps,preexistingChassis:"unchanged"});
   }
 }finally{phys.stream(restore); world.updateSceneQueries();}
 const after=JSON.stringify(points.map(([x,z])=>({x,z,terrain:height(x,z),distanceRoad:path(x,z),trail:trail(z),water:readWater(x,z)})));
 if(after!==hashInput||plants!==JSON.stringify(readPineInspection())||beforeBody.distanceTo(new V().copy(phys.body.translation()))>0||
    stopRefs.some(c=>!c.isValid()||!c.isEnabled()||c.isSensor()))fail("old terrain, route, ecology or traffic stop altered");
 canvas.dataset.m02WestRunoff=JSON.stringify({result:"DRY STRUCTURAL MOUNT ONLY",count:set.colliders.size,pairedTriangles,roleCounts,basins,bore,oldSceneRays,
  protectedStockWayAndS4Unchanged:true,oldTreeAndStopsStillExact:true,rainfallInput:"NOT RUN — visual/weather selection is not an S4 mm/h runoff feed",continuousRain:"NOT RUN",
  downstreamFlow:"NOT RUN",connectedS4:false,routeGranted:false});
}
