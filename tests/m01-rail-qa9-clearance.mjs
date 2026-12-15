import assert from "node:assert/strict";
import {writeFileSync} from "node:fs";
import {withBrowser} from "./browser.mjs";

let result;
await withBrowser(async page=>{
 await page.goto("/__blank");
 result=await page.evaluate(async()=>{
  const {R,T}=await import("/tests/m01p-host-deps.ts");
  const {ridgeNetwork:n,keepNetworkWalkSide}=await import("/src/cartography/rail-network-recipe.ts");
  const {railFrame,mountRailCut,bogieOffsets}=await import("/src/cartography/rail-volume.ts");
  const {createServiceWalkway}=await import("/src/cartography/rail-walkway.ts");
  const {mountRailTrack}=await import("/src/cartography/rail-fixed-track.ts");
  await R.init();
  const V=T.Vector3,Q=T.Quaternion,world=new R.World({x:0,y:0,z:0}),root=new T.Group();
  const tags=new Map();
  const box=(kind,id,size,p,q=new Q())=>{
   const collider=world.createCollider(R.ColliderDesc.cuboid(...size.map(x=>x/2)).setTranslation(p.x,p.y,p.z).setRotation(q));
   tags.set(collider.handle,{kind,id});return collider;
  };
  const lanes=Object.values(n.paths),omit=id=>n.hidden.has(id),line=n.representative;
  const build=mountRailTrack(line,lanes,omit,true,n.merge,p=>box(p.kind,p.id,p.size,p.position,p.rotation),root);
  for(const m of root.children){
   if(m.name!==n.merge.id)continue;
   const g=m.geometry,c=world.createCollider(R.ColliderDesc.trimesh(g.getAttribute("position").array,new Uint32Array(g.index.array),R.TriMeshFlags.FIX_INTERNAL_EDGES));
   tags.set(c.handle,{kind:"bed",id:m.name});
  }
  const walk=createServiceWalkway(line,root,world,(_col,size,p,q)=>box("support","service-pier",size,p,q),()=>false,
    true,true,omit,lanes,(id,side,q)=>keepNetworkWalkSide(n,id,side,q));
  for(const c of walk.surfaces)tags.set(c.handle,{kind:"deck",id:"walkway.panel"});
  for(const [i,g] of mountRailCut(line,root,true,lanes).entries()){
   const c=world.createCollider(R.ColliderDesc.trimesh(g.vertices,g.indices,R.TriMeshFlags.FIX_INTERNAL_EDGES));
   tags.set(c.handle,{kind:i===0?"ground":"rock",id:i===0?"cut.terrain":"cut.rock."+i});
  }
  world.updateSceneQueries();
  // Conservative visible shell, low frame, fixed front/rear hardware plus
  // seated passenger. Rim/axle support is an independent tread-plane check.
  const envelopes=[
    ["hull",new R.Cuboid(1.345,.343,.823),new V(0,.728,0)],
    ["lower-frame",new R.Cuboid(1.13,.078,.45),new V(0,.424,0)],
    ["coupler",new R.Cuboid(.18,.12,.16),new V(-1.335,.511,0)],
    ["front-lamp",new R.Cuboid(.073,.15,.15),new V(1.229,.899,0)],
    ["seated-torso",new R.Cuboid(.32,.38,.34),new V(-.18,1.275,0)],
    ["head",new R.Ball(.265),new V(-.18,1.65,0)]
  ];
  const centre=(f)=>f.p.clone().addScaledVector(f.u,.728);
  const collision=(pose,types)=>{
   const hits=[];
   for(const [body,shape,local] of envelopes)
     world.intersectionsWithShape(local.clone().applyQuaternion(pose.q).add(pose.p),pose.q,shape,c=>{
       const t=tags.get(c.handle);if(t)hits.push({...t,body});return true;
     },undefined,undefined,undefined,undefined,c=>types.has(tags.get(c.handle)?.kind));
   return hits;
  };
  const categories=new Set(["steel","bed","tie","support","deck","ground","rock"]);
  const shown=new Set();
  let checked=0,totalIssues=0,wheelPoses=0,wheelUnsupported=0,wheelDelta=0,mergedRows=0,noFootRoad=0,footRoad=0;
  const issues=[],plans={},wheelMisses=[],noSafeDismount=[];
  const top=.206,networkMerge=n.merge;
  for(const [id,r] of Object.entries(n.paths)){
   const row={checked:0,hit:0,wheels:0,unsupported:0,foreAndAftPoses:0,edges:[]};
   for(const edge of r.edges){
    if(omit(edge.id))continue;
    row.edges.push(edge.id);shown.add(edge.id);
    const count=Math.ceil(edge.lengthM/.18);
    for(let i=0;i<=count;i++){
     const dm=edge.lengthM*i/count,s=edge.s0+dm,frame=railFrame(r.at(s));
     checked++;row.checked++;
     const hits=collision(frame,categories);
     if(hits.length){row.hit++;totalIssues++;if(issues.length<80)issues.push({leg:id,edge:edge.id,s:+s.toFixed(4),at:frame.p.toArray(),hits});}
     if(frame.p.x>=networkMerge?.at[0]-.03&&frame.p.x<=networkMerge?.pinchX+.03&&Math.abs(frame.p.z-networkMerge?.at[2])<3)
       mergedRows++;
     if(i%3===0){
      const exits=[-1,1].filter(d=>walk.landing(r.branch,s,d,r.at(s)));footRoad++;if(!exits.length){noFootRoad++;noSafeDismount.push({leg:id,edge:edge.id,s:+s.toFixed(4)});}
     }
     for(const sign of [-1,1]){
      row.foreAndAftPoses++;
      if(sign!==1)continue; // same path frame/chassis mapping in reverse
      for(const offset of bogieOffsets){
       if(s+offset<0||s+offset>r.lengthM)continue;
       const q=r.at(s+offset);
       if(omit(q.edgeId))continue;
       const a=railFrame(q);
       for(const side of [-1,1]){
        const p=a.p.clone().addScaledVector(a.right,side*line.gaugeM/2).addScaledVector(a.u,top+.17);
        const hit=world.castRayAndGetNormal(new R.Ray(p,a.u.clone().negate()),.34,true,
          undefined,undefined,undefined,undefined,c=>tags.get(c.handle)?.kind==="steel");
        wheelPoses++;row.wheels++;
        if(!hit){wheelUnsupported++;row.unsupported++;if(wheelMisses.length<16)wheelMisses.push([id,q.edgeId,+s.toFixed(3),side]);}
        else wheelDelta=Math.max(wheelDelta,Math.abs(hit.timeOfImpact-.17));
       }
      }
     }
    }
   }
   plans[id]=row;
  }
  const windows=[];
  for(let i=0;i<=96;i++){
   const s=39.90+2.4*i/96,frame=railFrame(n.paths.bypass.at(s));
   windows.push({s:+s.toFixed(4),physicalEdge:n.paths.bypass.at(s).edgeId,hit:collision(frame,categories),x:frame.p.x});
  }
  const photo=windows[48], matching=n.paths.ridge.edges.find(e=>e.id===photo.physicalEdge);
  const x=photo.x,sharedPainted=build.painted.filter(e=>e===photo.physicalEdge).length;
  // Deliberately push a service deck into the known reported position:
  // the same mesh-query pass must find a false wall / slab intrusion.
  const frame=railFrame(n.paths.bypass.at(41.1));
  const fake=box("deck","negative.injected.panel",[.74,.12,.75],centre(frame),frame.q);
  world.updateSceneQueries();
  const negative=collision(frame,categories).some(v=>v.id==="negative.injected.panel");
  world.removeCollider(fake,false);world.free();
  return {checked,totalIssues,issues,wheelPoses,wheelUnsupported,wheelDelta,wheelMisses,mergedRows,noFootRoad,footRoad,
    physicalEdges:shown.size,plans,build,noSafeDismount,envelopes:envelopes.map(e=>e[0]),photo:{...photo,sharedPainted,sharedBoth:!!matching&&matching.id==="ring.common.rejoin",
       samples:windows.length,affected:windows.filter(w=>w.hit.length>0).length},negative};
 });
});
const report={schema:"windstars.m01.qa9.fixed-scene-clearance.v1",scope:"actual shared geometry builders & Rapier shapes, 0.18m or finer fixed route samples; direction preserves exact train orientation. Lift and rotary states separately reported, not Android.",...result};
const raw=JSON.stringify(report,null,2)+"\n";
const out=process.env.M01_RAIL_QA_AUDIT;
if(out)writeFileSync(out,raw,{flag:"wx"});
console.log(JSON.stringify({checked:result.checked,totalIssues:result.totalIssues,wheels:result.wheelPoses,unsupported:result.wheelUnsupported,
  wheelDelta:result.wheelDelta,maxPhotoIssues:result.photo.affected,first:result.issues.slice(0,12),wheelMisses:result.wheelMisses,
  railsByLane:Object.fromEntries(Object.entries(result.plans).map(([k,v])=>[k,[v.checked,v.hit,v.wheels,v.unsupported]])),negative:result.negative}));
assert(result.photo.sharedPainted===1&&result.photo.sharedBoth&&result.photo.affected===0,"exact QA8 photo zone must contain one actual shared rail");
assert(result.wheelUnsupported===0&&result.wheelDelta<.009,"visible rails must support worst fully static wheel sampled positions");
assert(result.negative,"detect a mesh insert in the reported cart envelope");
assert.equal(result.totalIssues,0,"fixed scene physical envelope hit(s), inspect issue labels");
