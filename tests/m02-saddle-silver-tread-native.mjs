/** Forensic only: recheck the one transient tread point against its exact
 * visible heads. Real wheel shape, no locus relocation or thresholds changed.
 * Not an acceptance of a production fallback. */
import {readFileSync as read,writeFileSync as write} from "node:fs";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
import * as T from "three";
import {createServer} from "vite";
import {createRequire} from "node:module";
import {dirname,join} from "node:path";
const [out,action]=process.argv.slice(2),base="checks/m02/saddle-silver/",
 steel=read("studio/examples/m02/saddle-silver-intertie-steel.candidate.json"),run=JSON.parse(read(base+"intertie-native.json")),
 S=JSON.parse(steel),sha=x=>createHash("sha256").update(x).digest("hex");
assert.equal(sha(steel),run.source);assert(run.discontinuous?.s);
const es=join(dirname(createRequire(import.meta.url).resolve("@dimforge/rapier3d-compat")),"rapier.es.js");
const v=await createServer({configFile:false,logLevel:"error",appType:"custom",resolve:{alias:{"@dimforge/rapier3d-compat":es}},
 server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}});
try{
 const at=n=>v.ssrLoadModule("/src/cartography/"+n+".ts");
 const [{compileFixedRailLane},{mountRailTrack},{railFrame,railSteels,railHeadTopM,wheelRadiusM},{mountMeasuredRunningHeads}]=
   await Promise.all(["rail-line","rail-fixed-track","rail-volume","m02-measured-heads"].map(at));
 const R=(await v.ssrLoadModule(es)).default;await R.init();
 const lane=compileFixedRailLane("main",S.edges.slice(0,S.innerSplitIndex),.16,6,0);
 // The native receipt starts at the exact last South Saddle station, 3.6m
 // before the new seam. A 0.78m bogie offset is already in the held sample.
 const point=run.discontinuous,d=point.s+point.x-(run.first+3.6),V=T.Vector3,
   world=new R.World({x:0,y:-9.81,z:0}),scene=new T.Scene(),stockParts=[];
 const line={schema:"windstars.rail.gameplay.v1",id:"m02.intertie.head-forensics",gaugeM:1.06,maxGrade:.16,
  homeM:3.6,switchM:0,routes:{main:lane,siding:lane}};
 mountRailTrack(line,[],()=>false,true,null,p=>{if(p.kind==="steel"&&p.color===railSteels.at(-1).color)stockParts.push(p)},scene);
 mountMeasuredRunningHeads(world,line,stockParts);
 const f0=railFrame(lane.at(d)),O=f0.p.clone().addScaledVector(f0.right,point.z).addScaledVector(f0.u,.38);
 assert(O.distanceTo(new V(...point.pose))<1e-7);
 const near=stockParts.flatMap((p,i)=>p.position.distanceTo(O)<.55?[{index:i,p}]:[]);
 assert(near.length>=2&&near.length<=8);
 const local=new R.World({x:0,y:-9.81,z:0});
 const type=near.map(({index,p})=>{
   // Independently observe the exact constituent visible cuboid. A local
   // shape from another position or using a changed cross section is rejected.
   const k=local.createCollider(R.ColliderDesc.cuboid(p.size[0]/2,p.size[1]/2,p.size[2]/2)
      .setTranslation(...p.position.toArray()).setRotation(p.rotation));
   return {index,p,k};
 });
 local.updateSceneQueries();
 const W=new R.Cylinder(.0655,wheelRadiusM),axle=new T.Quaternion().setFromAxisAngle(new V(1,0,0),Math.PI/2);
 const observe=(Wld,s,filter)=>{
   const f=railFrame(lane.at(s)),o=f.p.clone().addScaledVector(f.right,point.z).addScaledVector(f.u,.38),
      q=f.q.clone().multiply(axle),dir=f.u.clone().negate();
   const r=Wld.castRayAndGetNormal(new R.Ray(o,dir),.29,true,undefined,undefined,undefined,undefined,filter);
   const shape=Wld.castShape(o.clone().addScaledVector(f.u,wheelRadiusM),q,dir,W,0,.29,true,
      undefined,undefined,undefined,undefined,filter);
   const reading=(d,n,feature)=>({d,normal:[n.x,n.y,n.z],normalDot:f.u.dot(n),feature});
   const ok=(r)=>r&&Math.abs(r.d-(.38-railHeadTopM))<=.024&&r.normalDot>=.92;
   const p=r?reading(r.timeOfImpact,r.normal,[r.featureType,r.featureId]):null,
      w=shape?reading(shape.time_of_impact,shape.normal1):null;
   return {ray:p,foot:w,rayOK:!!ok(p),footOK:!!ok(w)};
 };
 const measuredBefore=[];
 world.forEachCollider(c=>measuredBefore.push(c));
 assert(measuredBefore.length===lane.edges.length);
 const owner=lane.edges.findIndex(x=>x.id==="m02.saddle.silver.join.e12");
 assert(owner>=0&&type.every(x=>x.p.id===lane.edges[owner].id));
 const measurements=[],detail=[];
 for(let i=-2000;i<=2000;i++){
    const s=d+i*1e-6,full=observe(world,s);
    if(!full.rayOK)measurements.push({s,full});
 }
 for(const delta of [-.09,-.03,-.002,0,.002,.03,.09]){
    const s=d+delta,full=observe(world,s),native=type.map(({index,p,k})=>({
      index,edge:p.id,stockSize:[...p.size],partsCenter:p.position.toArray(),...observe(local,s,c=>c.handle===k.handle)
    }));
    detail.push({delta,s,full,native});
 }
 const two=detail.find(x=>x.delta===0),direct=two.native.filter(x=>x.rayOK&&x.footOK);
 const fore=type.filter(x=>x.p.position.clone().sub(O).dot(f0.f)>0),aft=type.filter(x=>x.p.position.clone().sub(O).dot(f0.f)<=0);
 assert(fore.length&&aft.length);
 const negate=[];
 for(const [label,group] of [["remove-exact-before",aft],["remove-exact-after",fore]]){
   for(const e of group)e.k.setEnabled(false);
   local.updateSceneQueries();
   const absent=obsAt(group);
   assert(absent.every(x=>!x.footOK&&!x.rayOK));
   negate.push({label,asserted:absent.length});
   for(const e of group)e.k.setEnabled(true);local.updateSceneQueries();
 }
 function obsAt(g){return g.map(e=>observe(local,d,c=>c.isEnabled()&&c.handle===e.k.handle));}
 let repair=null;
 if(action==="continuous-e12"){
   const {continuousHeadAtEdge}=await v.ssrLoadModule("/studio/forge/m02-continuous-head.ts");
   const {mountReturnMeshes,prepareReturnMeshes}=await at("m02-return-shared-mesh");
   const edge=lane.edges[owner];
   const stockCollider=measuredBefore[owner];
   assert(stockCollider.vertices().length>50);
   const beforeGeom=new Map(measuredBefore.map(c=>[c.handle,sha(Buffer.from(c.vertices().buffer))]));
   const batch=continuousHeadAtEdge(edge,line.gaugeM,"m02.intertie.commission.e12");
   const made=mountReturnMeshes(scene,world,prepareReturnMeshes(batch),true);
   const originalStillValid=stockCollider.isValid();assert(originalStillValid);
   world.removeCollider(stockCollider,false);world.updateSceneQueries();
   assert.equal(world.colliders.len(),measuredBefore.length+1);
   for(const c of measuredBefore)if(c!==stockCollider)assert.equal(sha(Buffer.from(c.vertices().buffer)),beforeGeom.get(c.handle));
   const [left,right]=[...made.colliders.values()];
   const all=[];
   for(let i=-2000;i<=2000;i++){
      const s=d+i*1e-6,p=observe(world,s);
      if(!p.rayOK||!p.footOK)all.push({s,p});
   }
   const neighbors=[];
   for(const end of [edge.s0,edge.s1])for(let k=-36;k<=36;k++){
       const s=end+k*.005,p=observe(world,s);
       if(!p.rayOK||!p.footOK)neighbors.push({s,p});
   }
   const sample=observe(world,d);
   assert(sample.rayOK&&sample.footOK&&all.length===0&&neighbors.length===0,JSON.stringify({sample,first:all[0],neighbors:neighbors.slice(0,5)}));
   right.setEnabled(false);world.updateSceneQueries();
   const absent=observe(world,d);assert(!absent.rayOK&&!absent.footOK,"donor stock/foreign/opposite rail cannot pass as this head");
   right.setEnabled(true);world.updateSceneQueries();assert(observe(world,d).rayOK);
   const splitProof={
      owner:edge.id,current:sample,restoredCount:4001,neighborPoints:146,neighborMiss:0,
      bothMeshes:batch.map(m=>[m.id,m.positions.length/3,m.indices.length/3]),
      stockRenderPartsToReplace:stockParts.filter(p=>p.id===edge.id).length,formerHeadRemoved:true,
      wrongSideRetained:!!left.isEnabled(),absentRightRejected:!absent.rayOK&&!absent.footOK,
      originalOtherHeadMeshesUnchanged:measuredBefore.length-1,geometrySHA:sha(JSON.stringify(batch))
   };
   write(out.replace(/\.json$/,".geometry.json"),JSON.stringify(batch)+"\n",{flag:"wx"});
   repair=splitProof;
 }
 const data={schema:"windstars.m02.intertie.tread-local.v1",rapier:R.version(),steel:sha(steel),replayed:point,
   exactTrackM:d,projectedPoseM:O.toArray(),axis:"same bank/grade normal; not upworld",footRadiusM:.16,footHalfWidthM:.0655,
   points:4001,singleHeadCuboids:type.length,rayAnomalies:measurements.length,first:measurements[0]??null,
   last:measurements.at(-1)??null,exact:two.full,exactIndependent:direct.map(r=>r.index),
   negative:negate,detail,repair,productionAdmission:false,web:"NOT RUN"};
 write(out,JSON.stringify(data,null,2)+"\n",{flag:"wx"});
 console.log(JSON.stringify({...data,detail:undefined}));
 local.free();world.free();
}finally{await v.close();}
