// Inspect five already mounted lots in this candidate. No asset ingestion or
// general archive. A contact proxy uses door interactivity and route distance,
// never unsupported claims about player telemetry.
import assert from 'node:assert/strict';
import {join,resolve} from 'node:path';
import {existsSync,readFileSync as read} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {T,R,inventory,inputs,source,assetRoot,repo,sha,json,round,host,fixture,save} from './host.mjs';
import {walk} from './walk.mjs';
const V=T.Vector3;
export const fmt=v=>v.toArray().map(round);
const pairs=b=>[fmt(b.min),fmt(b.max)];
const scopeFile=p=>join(source,p);
export const fingerprint=paths=>Object.fromEntries(paths.map(f=>[f,sha(read(scopeFile(f)))]));
export function metrics(root){
  const materials=new Set(),textures=new Set(),buffers=new Set(),objects=[];
  let draws=0,triangles=0,points=0,instances=0,instancedDraws=0,vertices=0;
  root.updateWorldMatrix(true,true);
  const world=new T.Box3(),local=new T.Box3(),inverse=root.matrixWorld.clone().invert(),pt=new V(),matrix=new T.Matrix4();
  root.traverseVisible(o=>{
    if(o.isPointLight)points++;
    if(!o.isMesh)return;
    const g=o.geometry,a=g.getAttribute('position'),idx=g.index,count=o.isInstancedMesh?o.count:1;
    objects.push(o);
    draws+=Array.isArray(o.material)?g.groups.length:1;
    triangles+=(idx?.count??a.count)*count/3;vertices+=a.count;
    for(const mat of [o.material].flat()){
      materials.add(mat);
      for(const t of Object.values(mat))if(t?.isTexture)textures.add(t);
    }
    for(const attr of [...Object.values(g.attributes),idx,o.instanceMatrix,o.instanceColor])if(attr)buffers.add(attr.array);
    if(o.isInstancedMesh){instances+=count;instancedDraws++}
    for(let n=0;n<count;n++){
      if(o.isInstancedMesh)o.getMatrixAt(n,matrix);else matrix.identity();
      matrix.premultiply(o.matrixWorld);
      for(let k=0;k<(idx?.count??a.count);k++){
        pt.fromBufferAttribute(a,idx?idx.getX(k):k).applyMatrix4(matrix);
        world.expandByPoint(pt);local.expandByPoint(pt.applyMatrix4(inverse));
      }
    }
  });
  const stats={draws,triangles,vertices,materials:materials.size,textureBindings:textures.size,instances,
    instancedDraws,pointLights:points,bufferBytes:[...buffers].reduce((a,v)=>a+v.byteLength,0),
    materialNames:[...materials].map(m=>m.name||m.type),localAABB:pairs(local),worldAABB:pairs(world)};
  return {stats,objects,local,world};
}
export function verifyPartition(root,objects){
  const dir=resolve(process.env.M04C_ARCHIVE||join(repo,'../Blender-Workspace-20261224'));
  const part='14_Creek',index=join(dir,'private/parts/'+part+'.jsonl');
  if(!existsSync(index))return {status:'NOT RUN',reason:'Optional Blender partition not provided'};
  const receipt=json(join(dir,'checks/world-parts.json')),declared=receipt.parts.find(p=>p.partition===part);
  const assay=json(join(dir,'checks/world-inventory.json'));
  assert(declared?.reopened&&assay.entrySHA256===receipt.source);
  const hits=read(index,'utf8').trim().split(/\r?\n/).filter(s=>s.includes(root.name)).map(s=>JSON.parse(s))
    .filter(x=>x.ancestors[0]?.name===root.name);
  if(!hits.length)return {status:'NO_MATCH',id:root.name};
  assert.equal(hits.length,objects.length);
  const seen=new Set(),rows=[],byMaterial=new Map(),byId=new Map();
  for(const o of objects){
    // Match by node path plus actual matrix, not Three's transient object ID.
    const label=[];for(let n=o;n&&n!==root.parent;n=n.parent)if(n.name)label.unshift(n.name);
    const cand=hits.filter(h=>!seen.has(h.id)&&h.label===label.join('/')).map(h=>({
      h,error:Math.max(...o.matrixWorld.elements.map((v,i)=>Math.abs(v-h.matrix[i])))}));
    // Closed fronts append several anonymous trim meshes at exactly the
    // same transform. The original two wood materials are shared with named
    // primitives; match those bindings in both directions before using IDs.
    const result=cand.filter(({h,error})=>error<1e-8&&h.materials.length===1&&
      (!byMaterial.has(o.material)||byMaterial.get(o.material)===h.materials[0])&&
      (!byId.has(h.materials[0])||byId.get(h.materials[0])===o.material));
    assert.equal(result.length,1,label.join('/'));
    const {h,error}=result[0];seen.add(h.id);
    byMaterial.set(o.material,h.materials[0]);byId.set(h.materials[0],o.material);
    rows.push({objectId:h.id,label:h.label,geometry:h.geometry,material:h.materials,maxMatrixDelta:error});
  }
  const matrix=hits[0].matrix;
  assert(new T.Matrix4().fromArray(matrix).equals(root.matrixWorld));
  return {status:'MATCH',partition:part,archiveRootId:hits[0].root,sourceBuild:receipt.source,
    partitionSHA256:declared.fileSHA256,sourceMatrixColumnMajor:matrix,rows};
}

function crossCheck(root,m,candidates){
  const car=m.SURFACE_PASSENGER_PROFILE;
  const slab=new T.Box3(new V(-.026,car.railHeadAboveFrameM,-car.halfSweepM),
    new V(.026,car.railHeadAboveFrameM+car.topSweepAboveRailM,car.halfSweepM));
  const parts=[];
  root.traverseVisible(o=>{
    if(!o.isMesh)return;
    const pos=o.geometry.attributes.position,idx=o.geometry.index;
    const p=Array.from({length:pos.count},(_,i)=>new V().fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld));
    parts.push({p,idx,mat:o.material.name});
  });
  let first=null,hits=0;
  const found=new Set(),tri=new T.Triangle();
  for(const [run,s,sample] of candidates){
    const frame=m.railFrame(sample),inverse=frame.q.clone().invert();
    let hit=false;
    for(const {p,idx,mat} of parts){
      const q=p.map(v=>v.clone().sub(frame.p).applyQuaternion(inverse));
      for(let i=0;i<(idx?.count??q.length);i+=3){
        tri.set(...[0,1,2].map(j=>q[idx?idx.getX(i+j):i+j]));
        if(!slab.intersectsTriangle(tri))continue;
        hit=true;found.add(mat);first??={run,sM:round(s),xyz:fmt(frame.p),material:mat,triangle:i/3};
        break;
      }
    }
    if(hit)hits++;
  }
  return {scope:'Baseline mesh vs conservative 1.28 m half-sweep from rail head to +2.60 m; no moving-car collision claim',
    testedStations:candidates.length,positiveStations:hits,materials:[...found],first};
}
export function clearance(f,root,local){
  const {m,cw,spec,farm}=f,[cx,,cz]=root.position.toArray();
  const radius=Math.hypot(...['x','z'].map(k=>Math.max(-local.min[k],local.max[k])));
  const roads=cw.ways.flatMap(w=>w.points.slice(1).map((q,i)=>({way:w.id,
    gap:m.onSpan(cx,cz,w.points[i],q).d-w.width/2-radius}))).sort((a,b)=>a.gap-b.gap);
  const lanes=[...spec.runs,...farm.map.runs,...json(join(inputs,'return.json')).sections];
  const s=json(scopeFile('studio/examples/m02/creekwind-return-foothill-s43.candidate.json'));
  lanes.push({id:s.stableDeviceCandidateId,edges:[{id:s.stableDeviceCandidateId+'.closed-test',points:s.candidate.controls}]});
  let samples=0,best=Infinity,nearest;
  const closeRuns=[];
  const pitch=.05;
  for(const run of lanes){
    const line=m.compileFixedRailLane('main',run.edges,.16,6,0);
    for(let i=0;i<=Math.ceil(line.lengthM/pitch);i++){
      const arc=Math.min(i*pitch,line.lengthM),xyz=line.at(arc).position;
      const gap=Math.hypot(xyz[0]-cx,xyz[2]-cz)-radius;
      if(gap<2)closeRuns.push([run.id,arc,line.at(arc)]);
      if(gap<best){best=gap;nearest={run:run.id,xyz:xyz.map(round),sM:round(arc)}}
      samples++;
    }
  }
  const sweep=m.SURFACE_PASSENGER_PROFILE.halfSweepM;
  const margin=best-pitch-sweep;
  const markers=[[291.7,113.43],[293.55,111.42],[294.65,108.91],[300.25,118.25]];
  const m03=Math.min(...markers.map(([x,z])=>Math.hypot(cx-x,cz-z)-radius-.5));
  const vegetation=Math.min(...m.instanceFeatures.filter(x=>x.kind==='model').flatMap(x=>
    x.points.map(([px,,pz])=>Math.hypot(cx-px,cz-pz)-radius)));
  // A violated broad-phase envelope is a HOLD. A second witness tests the
  // actual triangles in banked profile coordinates; it cannot lift that HOLD.
  const witness=closeRuns.length?crossCheck(root,m,closeRuns):null;
  assert(m03>5&&roads[0].gap>.1,'path/rail exclusion '+root.name+' '+JSON.stringify([margin,m03,roads[0]]));
  return {status:margin>1?'PASS_STATIC':'HOLD_CLOSED_RETURN_PROXIMITY',witness,conservativeRadiusM:round(radius),nearestPath:roads[0].way,pathEdgeM:round(roads[0].gap),
    pathSegments:roads.length,railSections:lanes.length,railPitchM:pitch,railSamples:samples,
    nearest,passengerHalfSweepM:sweep,railEnvelopeMarginM:round(margin),m03GapM:round(m03),plantOriginGapM:round(vegetation)};
}
export function bearing(f,h,tags=['foundation_plinth','entry_step_0']){
  const {m,phys}=f,probe=h.probe;
  const prior=new V().copy(phys.body.translation());
  phys.stream(probe.root.position);phys.world.updateSceneQueries();
  const active=new Set([...phys.chunks.values()].flat());
  const foundation=[];
  try{
    for(const [i,b] of probe.anchors.collision_boxes.entries()){
      if(!tags.includes(b.tag))continue;
      const X=Math.ceil((b.max[0]-b.min[0])/.25),Z=Math.ceil((b.max[2]-b.min[2])/.25);
      let embed=Infinity,free=Infinity,error=0,worst=0;
      for(let j=0;j<=X;j++)for(let k=0;k<=Z;k++){
        const point=probe.toWorld(new V(T.MathUtils.lerp(b.min[0],b.max[0],j/X),0,T.MathUtils.lerp(b.min[2],b.max[2],k/Z)));
        const field=m.height(point.x,point.z),ray=new R.Ray({x:point.x,y:field+1,z:point.z},{x:0,y:-1,z:0});
        const hit=phys.world.castRayAndGetNormal(ray,2,true,undefined,undefined,phys.capsule,undefined,c=>active.has(c));
        assert(hit&&active.has(hit.collider),'missing streamed support');
        const terrain=field+1-hit.timeOfImpact;
        embed=Math.min(embed,terrain-point.y-b.min[1]);free=Math.min(free,b.max[1]+point.y-terrain);
        error=Math.max(error,Math.abs(terrain-field));
        // Offset inward from the box edge to avoid exact-edge numerical ambiguity.
        const mid=new V().fromArray(b.min).lerp(new V().fromArray(b.max),.5);
        const target=point.clone().lerp(probe.toWorld(mid),.001);
        const t=probe.colliders[i].castRay(new R.Ray({x:target.x,y:point.y+b.max[1]+.1,z:target.z},{x:0,y:-1,z:0}),.2,true);
        assert(t>=0&&t<=.2);worst=Math.max(worst,Math.abs(t-.1));
      }
      assert(embed>.019&&free>.009&&error<.002&&worst<.0001);
      foundation.push({tag:b.tag,points:(X+1)*(Z+1),minEmbedM:round(embed),minFreeboardM:round(free),
        terrainMaxErrorM:round(error),colliderMaxErrorM:round(worst)});
    }
  }finally{phys.stream(prior);phys.world.updateSceneQueries()}
  assert.equal(foundation.length,tags.length);
  return foundation;
}
function roleReview(m){
  const e09=m.queryAssets({approvedOnly:true}),e10=json(scopeFile('src/resources/e10b-approved.json')).rows;
  assert.equal(e09.length,15);
  const rows=e10.map(({id,role,layers,source:s,model,dependencies,colliders})=>{
    for(const item of [model,...dependencies]){
      const bytes=read(join(assetRoot,'e10b-assets/objects',item.path));
      assert(bytes.length===item.bytes&&sha(bytes)===item.path.split('.')[0]);
    }
    assert(s.license==='CC0-1.0'&&s.sourceSha256&&s.archiveSha256&&!layers.includes('L0'));
    return {id,role,layers,owner:s.author,license:s.license,sourceSha256:s.sourceSha256,colliders:colliders.length};
  });
  return {e09Approved:e09.map(a=>a.name).sort(),e10b:rows,approvedL0RoofOrDoor:0,
    decision:'Reuse existing V01-B S101 house, wood, stone, glass and moving leaf. No new E09/E10-B admission. No character asset used as scenery.'};
}
export async function survey(){
  const m=await host({full:true}),f=await fixture(m,{full:true});
  const guide=json(scopeFile('checks/v01-f/e/layout.json'));
  const facades=json(scopeFile('studio/forge/rustic-fronts.json'));
  const rows=[];
  for(const p of guide.plots){
    const id=p.id,h=f.homes.find(u=>u.plot.id===id);
    const root=h?.probe.root??f.scene.getObjectByName('facade:'+id);
    const {stats,objects,local}=metrics(root);
    assert.deepEqual(root.position.toArray(),[p.x,p.anchorY,p.z]);
    assert(root.scale.equals(new V(1,1,1))&&Math.abs(root.rotation.y-T.MathUtils.degToRad(p.yaw))<1e-8||(
      h&&root.quaternion.angleTo(new T.Quaternion().setFromAxisAngle(new V(0,1,0),T.MathUtils.degToRad(p.yaw)))<1e-6));
    const c=clearance(f,root,local),facade=facades.rows.find(a=>a.plot===id);
    const own=h?{
      asset:h.probe.id,version:'V01-B S101 LOD0 + finishEaves',role:'private/HOLD native door dwelling',
      collision:{owner:'mountDwelling',count:h.probe.colliders.length,movingDoor:1},
      pivot:h.probe.anchors.door_anchors[0].hinge_pos,fit:h.probe.fit,
      foundation:bearing(f,h),archive:verifyPartition(root,objects)
    }:{
      asset:facade.asset,version:facade.grammar,role:'private/HOLD closed facade',
      collision:{owner:'mountDecorativeFronts'},pivot:[0,0,0]
    };
    rows.push({id,lane:'M04-C',layer:'L0',...own,root:root.name,sourceMatrix:root.matrixWorld.elements,
      transform:{position:root.position.toArray(),yawDeg:p.yaw,scale:root.scale.toArray()},
      tile:'14_Creek/'+id,route:p.to,metrics:stats,screen:c,
      contactProxy:{door:Number(!!h),pathDistanceM:round(c.pathEdgeM+c.conservativeRadiusM),
        stationXZDistanceM:round(Math.hypot(p.x-f.station.center[0],p.z-f.station.center[2]))}});
  }
  assert.equal(rows.find(r=>r.id==='cw-home').screen.status,'PASS_STATIC');
  const rapierBeforeWalk=sha(f.phys.world.takeSnapshot());
  const route= ['cw-home','cw-loft'].map(id=>walk(f,id));
  const rapierAfterWalk=sha(f.phys.world.takeSnapshot());
  const end=f.m.liveFoundations(f.world,f.cw).length;
  f.release();
  assert.equal(end,5);assert.equal(m.liveFoundations(f.world,f.cw).length,0);
  f.phys.world.free();
  const bridge=f.cw.ways.find(w=>w.id==='cw-brook-span');
  const routes=route.map(({waypoints,...rest})=>rest);
  return {status:'PASS_NATIVE_BASELINE',world:'windstars',build:'M02 private unified field + sealed Forge',lane:'M04-C',
    inputs:inventory,versions:{node:process.version,three:T.REVISION,rapier:R.version()},
    source:fingerprint(['src/physics.ts','src/game.ts','src/main.ts','studio/forge/rustic-lots.ts','studio/forge/rustic-probe.ts',
      'studio/forge/settlement-trial.ts','checks/v01-f/e/layout.json','studio/forge/rustic-probe.json','src/resources/e10b-approved.json']),
    scope:'Native WorldCore, existing landscape and assets, scenery, two local earthworks, all five Creekwind plots, no train dispatch. Geometry stats are per visible submesh before frustum/render passes.',
    station:f.station,bridge:{id:bridge.id,entry:bridge.points[0],exit:bridge.points.at(-1),status:'protected, no changes'},
    r4:m.districts.find(d=>d.id==='jade-valley').structures.find(a=>a.id==='jade-home-2').at,
    assets:roleReview(m),rows,routes,rapierBeforeWalk,rapierAfterWalk,browser:'NOT RUN',android:'NOT RUN'};
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1])){
  const report=await survey();
  if(process.argv[2])save(process.argv[2],report);
  console.log(JSON.stringify({status:report.status,rows:report.rows.map(r=>[r.id,r.metrics.triangles,r.metrics.draws,r.screen.pathEdgeM,
    r.screen.railEnvelopeMarginM,r.archive?.status,r.archive?.rows?.length]),routes:report.routes.map(r=>[r.id,r.ticks,r.distanceM,r.trajectorySHA256])}));
}
