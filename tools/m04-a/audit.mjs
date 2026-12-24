import {styleEvidence,sightEvidence} from "./sight.mjs";
import assert from "node:assert/strict";
import {writeFileSync as write,readFileSync as read} from "node:fs";
import {join} from "node:path";
import {field,census,sceneStamp,hostMesh,round,xyz,span} from "./survey.mjs";
import {digest,hash,json} from "./pins.mjs";
import {sites} from "./sites.mjs";
import {itinerary,walk} from "./walk.mjs";

const itineraryXZ=itinerary(true);
const distanceToWalk=(x,z)=>itineraryXZ.slice(1).reduce((d,b,i)=>Math.min(d,span(x,z,itineraryXZ[i],b)),Infinity);
const box=b=>[xyz(b.min),xyz(b.max)], names=o=>Object.keys(o);
const save=(path,value)=>write(path,JSON.stringify(value,null,2)+"\n",{flag:"wx",mode:0o600});
const rows=(path,value)=>write(path,"[\n"+value.map(x=>JSON.stringify(x)).join(",\n")+"\n]\n",{flag:"wx",mode:0o600});
export function sourceVersions() {
  return Object.fromEntries(["src/cartography/m04-a-surface.ts","studio/forge/m04-a-habitat.ts","src/world/scenery.ts",
    "src/world/bloom.ts","src/world/plots.json","src/render.ts","src/physics.ts","src/land.ts","src/resources/registry.ts",
    "src/cartography/layout.ts","src/resources/e09-data.json","src/resources/e10b-approved.json","studio/forge/scatter.ts"].map(p=>[p,hash(read(p))]));
}
function owners(base){
  const {phys,canvas,nature}=base,c=canvas.forgeColdReadOnly();
  assert(c.buffersEnabled&&c.retained===52211);
  return {bodies:phys.world.bodies.len(),colliders:phys.world.colliders.len(),blockers:nature.blockers.length,
    blockersSHA256:digest(nature.blockers),forge:{armed:c.armed,cold:c.cold,retained:c.retained,
      active:c.activeForge,buffersEnabled:c.buffersEnabled,hotReason:c.hotReason}};
}
function rawOwner(base) {
  const {scene}=base, attrs=new Set(), rows=[];
  scene.traverse(o=>{
    if(!o.isMesh || o.name.startsWith("m04-a/"))return;
    if(o.name.startsWith("cc0/") && o.isInstancedMesh) {
      rows.push([o.name,o.material.name,hash(o.instanceMatrix.array),o.instanceColor&&hash(o.instanceColor.array)]);
    }
    if(o.material.name==="valley-floor"&&o.geometry.attributes.color&&!attrs.has(o.geometry.attributes.color)) {
      const g=o.geometry;
      attrs.add(g.attributes.color);
      rows.push(["ground",hash(g.attributes.color.array),hash(g.attributes.position.array),hash(g.attributes.normal.array),
        g.index&&hash(g.index.array)]);
    }
  });
  return digest(rows);
}
const delta=(before,after)=>Object.fromEntries(names(before).map(k=>[k,after[k]-before[k]]));
export function cameraEvidence(base,layer,view,quality=0,below=false){
  const {scene,T}=base;
  const c=new T.PerspectiveCamera(view.fov,16/9,.07,950);
  c.position.fromArray(view.position);c.lookAt(...view.target);c.updateMatrixWorld(true);
  base.terrain(quality);base.lod(c,quality,below);layer.update(c,quality,below);
  const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse));
  let objects=0,triangles=0,instances=0;
  const tileObjects=[];
  for(const tile of layer.tiles){
    const last=objects;
    for(const b of tile.batches){
      const m=b.mesh;
      assert(m.frustumCulled);
      if(!tile.node.visible||!m.visible||!frustum.intersectsObject(m))continue;
      assert.equal(m.count,b.tiers[tile.level()].count);
      assert(m.boundingBox.equals(b.tiers[tile.level()].box)&&m.boundingSphere.equals(b.tiers[tile.level()].sphere));
      objects++;instances+=m.count;triangles+=m.count*m.geometry.index.count/3;
    }
    tileObjects.push(objects-last);
  }
  assert(layer.tiles.every(t=>t.node.parent===scene));
  return {levels:layer.tiles.map(t=>t.level()),objects,instances,triangles,tileObjects};
}
function cameraTests(base,layer,stamps) {
  const views=stamps.map((s,i)=>{
    const result=s.cameras.map(view=>cameraEvidence(base,layer,view));
    assert(result[1].levels[i]===0&&result[1].objects>=4,"Missing close-up");
    assert(result[5].objects===0,"Outside view still draws candidate");
    return {site:s.zone,views:result};
  });
  for(const tile of layer.tiles) {
    const target=tile.center.toArray();
    for(const q of [0,1,2,3])for(const [distance,index] of [[3,0],[16,1],[24,2],[32,q?2:3],[40,3],[11,0]]) {
      const camera={position:[target[0]+distance,target[1],target[2]],target,fov:50};
      cameraEvidence(base,layer,camera,q);assert.equal(tile.level(),index);
      assert.equal(cameraEvidence(base,layer,camera,q,true).objects,0);
      assert(layer.tiles.every(t=>t.level()===3&&t.batches.every(b=>!b.mesh.visible&&b.mesh.count===0)));
    }
  }
  base.terrain(0);
  return views;
}
function shaderEvidence(layer,T) {
  const shader={vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader,uniforms:{}};
  layer.mineral.onBeforeCompile(shader);
  assert(shader.fragmentShader.includes("vM04Slab")&&shader.fragmentShader.includes("outgoingLight*=mix(vec3(.52)"));
  assert.equal(shader.uniforms.m04Faces.value.filter(root=>root.w!==0).length,layer.tiles.length*2);
  return {status:"THREE hook expansion only",vertex:hash(shader.vertexShader),fragment:hash(shader.fragmentShader)};
}

function tileEvidence(base,tile,zone,patch) {
  const {T,phys,scene}=base, {height,ground,wet,free}=field(base);
  const items=[],log=[],union=new T.Box3(),unit=new T.Vector3(),pixel=new T.Vector3();
  const meshes=zone.anchors.slice(0,2).map(anchor=>hostMesh(scene,...anchor)[0].item);
  const caster=new T.Raycaster(),down=new T.Vector3(0,-1,0);
  const cameraFeet=zone.views.map(v=>v.eye), oldParts=new Set(), materials=new Set();
  scene.traverse(o=>{if(o.isMesh&&!o.name.startsWith("m04-a/")){oldParts.add(o.geometry);materials.add(o.material);}});
  const support={roots:0,clear:0,wet:0,inRock:0,unsupported:0,minUp:1,maxRapierErrorM:0,minStemEmbedM:Infinity,
    maxStemEmbedM:0,minRootToWalkM:Infinity,minBentEnvelopeToWalkM:Infinity,minStaticVertexToWalkM:Infinity,
    minCameraDistanceM:Infinity,vertices:0};
  const ownFloors=new Set();
  for(const p of patch.plants){
    const i=Math.floor(p.xyz[0]/52),j=Math.floor(p.xyz[2]/52);
    ownFloors.add(i+","+j);
  }
  const highDetail=[0,1,2,3].map(quality=>{
    base.terrain(quality);
    const clearance=[];
    scene.traverse(o=>{
      if(!o.isLOD||o.levels[0]?.object?.material?.name!=="valley-floor")return;
      const [x,,z]=o.position.toArray();
      if(!ownFloors.has((x-26)/52+","+(z-26)/52))return;
      const floorLOD=o.levels[1].distance;
      const worst=tile.center.distanceTo(o.position)+(quality===0?28:36);
      clearance.push({floor:xyz(o.position),floorLOD,marginM:round(floorLOD-worst)});
    });
    assert.equal(clearance.length,ownFloors.size);
    return {quality,clearance};
  });
  base.terrain(0);
  assert(highDetail.every(r=>r.clearance.every(c=>c.marginM>=0)),JSON.stringify(highDetail));
  const sums=[0,1,2,3].map(level=>({level,objects:0,triangles:0,instances:0}));
  for(const b of tile.batches) {
    const {mesh:m,stamps,tiers,padding}=b,n=m.geometry.index.count/3;
    const shape=m.geometry.attributes.position;
    assert(!m.castShadow&&m.receiveShadow&&oldParts.has(m.geometry)&&materials.has(m.material));
    assert.equal(m.count,stamps.length);
    const asset=stamps[0].kind, native=asset.startsWith("bloom");
    const id=native?"src/world/bloom.ts#"+asset:"qtn:nature:"+asset;
    const active=tiers.map(t=>t?.count??0), bounds=new T.Box3();
    for(let l=0;l<3;l++)if(active[l]){
      sums[l].objects++;sums[l].instances+=active[l];sums[l].triangles+=active[l]*n;
    }
    const batch=log.length;
    log.push({name:m.name,id,role:native?"existing meadow flower":"E09 L0 foliage",
      material:m.material.name||"bloom/wind+foot",program:m.material.customProgramCacheKey().slice(-38),
      bufferInstances:m.count,trianglesEach:n,active,marginM:round(padding),lodAABB:tiers.map(t=>t?box(t.box):null)});
    const mat=new T.Matrix4(),tint=new T.Color(),q=new T.Quaternion(),scale=new T.Vector3(),pos=new T.Vector3();
    for(let i=0;i<m.count;i++){
      m.getMatrixAt(i,mat);mat.premultiply(m.matrixWorld);m.getColorAt(i,tint);
      mat.decompose(pos,q,scale);
      const {x,y,z}=pos, stamp=stamps[i];
      const item=patch.plants.indexOf(stamp);
      assert(item>=0,"Instance must resolve to the measured plan");
      const r=Math.max(0,...scale.toArray().map(v=>Math.abs(v-stamp.s)));
      assert(r<.00001&&tint.getHex()===stamp.tint&&pos.distanceTo(unit.fromArray(stamp.xyz))<.00001);
      const first=b.mesh.name.endsWith("/0");
      const vbox=new T.Box3();let min=Infinity,max=-Infinity,reach=0;
      for(let j=0;j<shape.count;j++){
        pixel.fromBufferAttribute(shape,j).applyMatrix4(mat);
        vbox.expandByPoint(pixel);support.vertices++;
        const diff=pixel.y-height(pixel.x,pixel.z);
        min=Math.min(min,diff);max=Math.max(max,diff);
        const walk=distanceToWalk(pixel.x,pixel.z);
        support.minStaticVertexToWalkM=Math.min(support.minStaticVertexToWalkM,walk);
        const h=shape.getY(j),sway=native?1.105*h*h*stamp.s:Math.max(0,h)*.0189*stamp.s;
        reach=Math.max(reach,Math.hypot(x-pixel.x,z-pixel.z)+sway);
        for(let l=0;l<=stamp.through;l++) {
          const t=tiers[l];assert(t.count>i&&t.box.containsPoint(pixel)&&t.sphere.containsPoint(pixel),"LOD bounds");
          assert(t.sphere.distanceToPoint(pixel)+sway<1e-5,"Wind exceeds frustum bound");
        }
      }
      bounds.union(vbox);union.union(vbox);
      const distance=distanceToWalk(x,z);
      support.minBentEnvelopeToWalkM=Math.min(support.minBentEnvelopeToWalkM,distance-reach);
      if(!first) continue;
      const {p,err,normalY}=ground(x,z),stem=p.y-y;
      support.roots++;support.minUp=Math.min(support.minUp,normalY);
      support.minRootToWalkM=Math.min(support.minRootToWalkM,distance);
      support.minCameraDistanceM=Math.min(support.minCameraDistanceM,...cameraFeet.map(([u,v])=>Math.hypot(u-x,v-z)));
      support.minStemEmbedM=Math.min(support.minStemEmbedM,stem);support.maxStemEmbedM=Math.max(support.maxStemEmbedM,stem);
      support.maxRapierErrorM=Math.max(support.maxRapierErrorM,err);
      support.clear+=+(phys.canStand(p)&&free(p));support.wet+=+wet(x,p.y,z);
      if(min>=-.002 || max<=.04 || stem<=0) support.unsupported++;
      caster.set(unit.copy(p).addScaledVector(down,-8),down);
      const incursion=caster.intersectObjects(meshes,false).some(h=>h.point.y>=p.y+.02);
      support.inRock+=+incursion;
      items.push({index:item,batch,slot:i,xyz:xyz(pos),q:q.toArray().map(x=>round(x,7)),scale:xyz(scale),
        tint:tint.getHexString(),through:stamp.through,footY:round(p.y),spanY:[round(min),round(max)]});
    }
    log.at(-1).staticAABB=box(bounds);
  }
  assert.equal(support.roots,patch.plants.length);
  assert(support.wet===0&&support.unsupported===0&&support.inRock===0&&support.clear===support.roots,JSON.stringify(support));
  assert(support.minUp>.85&&support.maxRapierErrorM<.00004&&support.minBentEnvelopeToWalkM>=.7,JSON.stringify(support));
  assert(sums[0].objects<=6&&sums[0].triangles<=24500&&sums[1].triangles<sums[0].triangles&&sums[2].triangles<sums[1].triangles);
  return {id:zone.id,renderTile:tile.node.name,layer:"L0",bounds:zone.bounds,pivot:[0,0,0],scaleMode:"uniform",
    staticAABB:box(union),cullAABB:box(tile.box),highDetail,center:xyz(tile.center),lod:sums,batches:log,
    collisionOwner:"None for all additions. Native R8 terrain, trees and stones remain authoritative.",
    support:Object.fromEntries(Object.entries(support).map(([k,v])=>[k,round(v,8)])),items:items.sort((a,b)=>a.index-b.index)};
}

export async function certify(base,proof,baseline,out,cli=false) {
  const {scene,collection,T,mod}=base;
  const {plan}=proof;
  const e10b=json("src/resources/e10b-approved.json").rows;
  const excluded=e10b.filter(a=>!a.layers.includes("L0")).map(a=>({id:a.id,role:a.role,layers:a.layers}));
  assert.equal(excluded.length,5);
  assert(!proof.assets.some(a=>excluded.some(ex=>ex.id===a.id)),"Ineligible layer");
  const {mountHabitat}=await mod("cartography/m04-a-surface");
  const zones=plan.islands.map(p=>sites.find(z=>z.id===p.site));
  const originals=zones.map(z=>json(join(baseline,z.id+"-before.json")));
  const guard=owners(base),raw=rawOwner(base),before=census(scene);
  const slots=new Map();
  scene.traverse(o=>{if(o.isInstancedMesh&&o.material?.name==="Rocks")slots.set(o,o.material);});
  const layer=mountHabitat(scene,collection,plan);
  const stoneSlots=new Set([...layer.rocks].map(m=>slots.get(m))).size;
  assert([...layer.rocks].every(m=>m.material===layer.mineral));
  scene.updateMatrixWorld(true);
  const after=census(scene),added=delta(before,after);
  assert.deepEqual(owners(base),guard);
  assert.equal(added.materials,1);assert.equal(added.geometries,0);assert.equal(added.pointLights,0);
  assert.equal(added.triangles,proof.triangles);
  const shader=shaderEvidence(layer,T),cameras=cameraTests(base,layer,originals);
  layer.setVisual(false);
  for(const [mesh,slot] of slots)assert.equal(mesh.material,slot);
  assert.deepEqual(owners(base),guard);assert.deepEqual(census(scene),before);assert.equal(rawOwner(base),raw);
  layer.setVisual(true);
  for(const tile of layer.tiles)tile.update({position:tile.center},0,false);
  assert.deepEqual(census(scene),after);
  const again=owners(base);assert.deepEqual(again,guard);
  console.log("Mounted and restored",added,guard.forge);
  const tiles=layer.tiles.map((tile,i)=>tileEvidence(base,tile,zones[i],plan.islands[i]));
  console.log("Root, envelope and LOD",tiles.map(t=>[t.id,t.support,t.lod]));
  const style=styleEvidence(base,layer,plan,zones);
  const sight=sightEvidence(base,layer,originals,zones,cameraEvidence);
  console.log("Seams and local visibility",style.map(s=>[s.seamCopies,s.maxSeamDeltaBefore,s.maxSeamDeltaAfter]),
    sight.map(s=>s.tests.map(t=>t.clearTips)));
  for(const tile of layer.tiles)tile.update({position:tile.center},0,false);
  const grid=zones.map((zone,i)=>{
    const stamp=sceneStamp(base,zone),original=originals[i];
    for(const k of ["grid","groundAABB","route","cameras","rail","colliders","bodies"])
      assert.deepEqual(stamp[k],original[k],zone.id+" changed "+k);
    return {zone:zone.id,ground:stamp.groundAABB,grid:stamp.grid,colliders:stamp.colliders,bodies:stamp.bodies,
      rail:stamp.rail.surface,yard:stamp.rail.yardBerths};
  });
  console.log("Physical grid unchanged",grid.map(g=>g.grid.physicalSHA256));
  const originalWalk=json(join(baseline,"walk-before.json"));
  const walkCameras=originalWalk.passed.slice(0,-1).map((p,i)=>{
    const position=p.xyz.slice(),target=originalWalk.passed[i+1].xyz.slice();
    position[1]+=1.65;target[1]+=1.43;
    return cameraEvidence(base,layer,{position,target,fov:53});
  });
  const itineraryViews={samples:walkCameras.length,q:0,fov:53,eyeHeight:1.65,
    peaks:Object.fromEntries(["objects","instances","triangles"].map(k=>[k,Math.max(...walkCameras.map(r=>r[k]))])),
    countsSHA256:digest(walkCameras)};
  assert(itineraryViews.peaks.objects<=6*tiles.length);
  let route;
  {
    let min=Infinity;
    const rows=plan.islands.flatMap(p=>p.plants);
    const result=walk(base,true,(pos)=>{
      for(const {xyz:[x,,z]} of rows)min=Math.min(min,Math.hypot(x-pos.x,z-pos.z));
    });
    for(const k of ["sha256","sampledSHA256","fixedSteps","passed","endpoint","wall","dry","nonGroundedTicks","forge"])
      assert.deepEqual(result[k],originalWalk[k],"Movement trace changed "+k);
    route={status:result.status,fixedSteps:result.fixedSteps,hz:result.hz,sha256:result.sha256,
      endpoint:result.endpoint,minRootToActorM:round(min),sameAsOriginal:true,forge:result.forge};
    console.log("Walk matches unmodified R8",route);
  }
  layer.dispose();assert.equal(rawOwner(base),raw);
  for(const [mesh,slot] of slots)assert.equal(mesh.material,slot);
  const stamps=tiles.map(t=>{
    const {items,...rest}=t;
    const file=t.id+"-transforms.json";
    rows(join(out,file),items);
    return {...rest,transforms:file,sha256:digest(items)};
  });
  const result={world:plan.world,lane:plan.lane,layer:"L0",schema:plan.schema,status:"PASS_NATIVE_R8",
    stage:cli?"Forge surface-habitat":"Static prototype",recipe:proof.recipe,build:base.build,source:sourceVersions(),blender:"No new model. Existing E09 and native bloom.",
    test:cli?"npm run forge -- surface-habitat":"node tests/m04-a-proof.mjs",planSHA256:digest(plan),assets:proof.assets,excluded,
    bedrock:"Unmoved plots and proxies, see matching before receipts",cameraReference:"Before receipts in this order",
    before,after,added,ownersBefore:guard,ownersAfterReenable:again,
    rollback:{originalRGBAndTRS:raw,stoneSlots,allRockBatchesRestored:slots.size,rechecked:true},shader,grid,stamps,cameras,itineraryViews,route,
    sourceDeltaBytes:proof.sourceDeltaBytes,rejected:proof.rejected,
    lodM:{q0:[13,21,28],other:[13,21,36],underground:"culled"},
    notes:["Resource counts include invisible hosts and both old LODs. Per-view counts are native CPU frustum tests.",
      "Draw calls across passes, frame intervals, screenshots and Android NOT RUN. No physics owner in the visual layer."]};
  save(join(out,"sight.json"),{lane:"M04-A",world:plan.world,build:base.build,planSHA256:digest(plan),
    layer:"L0",test:"certify / tests/m04-a-sight.mjs",status:"PASS_NATIVE_LOCAL_RAYS",style,sight});
  save(join(out,"native.json"),result);
  save(join(out,"habitat.plan.json"),plan);
  return result;
}
