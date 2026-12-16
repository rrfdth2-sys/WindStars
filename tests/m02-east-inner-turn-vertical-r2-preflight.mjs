import {readFileSync as read} from "node:fs";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
import {createServer} from "vite";
import {Vector3 as V} from "three";
const data=read(process.argv[2]),diff=read(process.argv[3]),digest=v=>createHash("sha256").update(v).digest("hex"),sr=JSON.parse(diff).geometry;
const J=JSON.parse(data),sec=J.sections.find(x=>x.id==="east-inner-turn"),orig=structuredClone(sec), relevant=J.sections.slice(-5).reverse();
const app=await createServer({configFile:false,logLevel:"error",appType:"custom",server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}});
try{
const {compileFixedRailLane}=await app.ssrLoadModule("/src/cartography/rail-line.ts");
const {railFrame,bogieOffsets}=await app.ssrLoadModule("/src/cartography/rail-volume.ts");
const R=(await import("../node_modules/@dimforge/rapier3d-compat/rapier.es.js")).default;await R.init();
const flip=es=>[...es].reverse().map(e=>({...e,points:[...e.points].reverse()}));
sec.edges=flip(sr.edges);sec.partGroups=[sr.parts.map(p=>({...p,positions:p.vertices.flat()}))];
const all=[];
for(const [rev,row] of [[1,orig],[2,sec]]){
 const set=relevant.map(r=>r.id===sec.id?row:r),lane=compileFixedRailLane("main",set.flatMap(r=>flip(r.edges)),.16,6,0);
 const old=new R.World({x:0,y:0,z:0}),ids=new Map(),rail=new Set();
 for(const m of set.flatMap(r=>r.partGroups.flat())){
  const f=Float32Array.from(m.positions),c=[0,0,0];for(let i=0;i<f.length;i++)c[i%3]+=f[i]/(f.length/3);
  if(rev===2&&/^(m02\.return\.s43-next\.head\.11\.|m02\.return\.s43\.outer\.head-0\.)/.test(m.id))c.splice(0,3,299,21,132);
  const part=old.createCollider(R.ColliderDesc.trimesh(f.map((x,i)=>x-c[i%3]),Uint32Array.from(m.indices),R.TriMeshFlags.FIX_INTERNAL_EDGES).setTranslation(...c));
  ids.set(part.handle,m.id);if(m.role==="running-head")rail.add(part.handle);
 }
 old.step();const bottom=.352,top=2.56,box=new R.Cuboid(1.70,(top-bottom)/2,1.145),up=new V(0,1,0),center=f=>new V(0,(top+bottom)/2,0).applyQuaternion(f.q).add(f.p);
 const checks={rays:0,failedRays:0,worstM:0,sweep:0,shapeHitCount:0,intersectionHitCount:0,shapeIDs:{},intersectionIDs:{},firstRayFailure:null};
 for(let a=.80;a<lane.lengthM-.80;a+=.005){
  const f=railFrame(lane.at(a)),q=center(f);
  for(const d of [-.26,.26]){
   if(a+d<0||a+d>lane.lengthM)continue;
   const g=railFrame(lane.at(a+d)),p=center(g),h=old.castShape(q,f.q,p.clone().sub(q),box,.022,1,true),over=old.intersectionWithShape(p,g.q,box);
   if(h){const id=ids.get(h.collider.handle);checks.shapeHitCount++;(checks.shapeIDs[id]??={count:0,first:{a,d,toi:h.time_of_impact},last:null}).count++;checks.shapeIDs[id].last={a,d};}
   if(over){const id=ids.get(over.handle);checks.intersectionHitCount++;checks.intersectionIDs[id]=(checks.intersectionIDs[id]??0)+1;}
   checks.sweep++;
  }
  for(const b of bogieOffsets)for(const sign of [-.53,.53]){
   const g=railFrame(lane.at(a+b)),q=g.p.clone().addScaledVector(g.right,sign).addScaledVector(up,.38);
   const h=old.castRayAndGetNormal(new R.Ray(q,{x:0,y:-1,z:0}),.29,true,undefined,undefined,undefined,undefined,c=>rail.has(c.handle));
   checks.rays++;if(!h||h.normal.y<.92||Math.abs(h.timeOfImpact-.174)>.024){checks.failedRays++;checks.firstRayFailure??={a,axle:b,side:sign,origin:q.toArray(),id:ids.get(h?.collider?.handle)};}
   if(h)checks.worstM=Math.max(checks.worstM,Math.abs(h.timeOfImpact-.174));
  }
 }
 all.push({rev,lengthM:lane.lengthM,checks,candidateMeshCount:ids.size});
}
console.log(JSON.stringify({scope:"All five exact immutable east engineering sections, only inner geometry exchanged; two lookahead directions; original props handled separately by their previous decisions; true production Web not run.",pins:[digest(data),digest(diff)],all},null,2));
}finally{await app.close();}
