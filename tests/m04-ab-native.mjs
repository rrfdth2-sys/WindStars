// Single shared R8 instance, real WorldCore, Three scene, original Rapier support.
// This checks representative stand points, not an L0 to L-1 route or a rendered frame.
import assert from "node:assert/strict";
import {readFileSync as read,writeFileSync} from "node:fs";
import {withHost} from "../tools/m04-a/native-host.mjs";
import {census,field,xyz,round} from "../tools/m04-a/survey.mjs";
import {hash,digest,json,inventory} from "../tools/m04-a/pins.mjs";
const [recovery,rails,web,out]=process.argv.slice(2);
assert(out,"RECOVERY RAIL_ATLAS AB_WEB NEW_RECEIPT");
const spec=json("checks/m04-ab/manifest.json"),built=inventory(web);
assert.deepEqual(built,json(web+".receipt.json").result);
assert.notEqual(built.sha256,spec.r8.sha256);
for(const [key,h] of Object.entries({...spec.host,...spec.modules}))assert.equal(hash(read(key)),h,key);
assert.equal(hash(read("vite.m02-world.config.ts")),spec.config.ab);
const plan=json("checks/m04-a/receipts/pair/habitat.plan.json");
assert.equal(digest(plan),spec.planSHA256);
assert.equal(digest(spec.sites),spec.sitesSHA256);
await withHost(recovery,rails,async base=>{
  const {scene,mod,phys,world,collection,T,nature,canvas}=base;
  const {mountHabitat}=await mod("cartography/m04-a-surface");
  const {mountRelief}=await mod("cartography/m04b-lamina.local");
  const {free,wet,point}=field(base);
  function owners(){
    const c=canvas.forgeColdReadOnly();assert(c.buffersEnabled&&c.retained===52211);
    return {colliders:phys.world.colliders.len(),bodies:phys.world.bodies.len(),blockers:nature.blockers.length,
      blockerHash:digest(nature.blockers),buffersEnabled:c.buffersEnabled,retained:c.retained,cold:c.cold,active:c.activeForge};
  }
  function stand(row){
    const p=new T.Vector3(...row.feet);
    assert(phys.canStand(p)&&free(p),"No free standing capsule "+row.id);
    assert.equal(world.layer(p),row.layer);
    assert(!(row.layer==="L0"?wet(p.x,p.y,p.z):base.waters.sample({x:p.x,y:p.y+.05,z:p.z},0,.1)));
    const gap=Math.abs(phys.surface(p.x,p.y,p.z)-p.y);
    assert(gap<.015,"Lost support "+row.id);
    return {feet:row.feet,layer:world.layer(p),gapM:round(gap,7),dry:true,canStand:true,capsuleFree:true};
  }
  const original=spec.targets.map(stand),guard=owners(),before=census(scene);
  const mine=mountRelief(scene,spec.sites),meadow=mountHabitat(scene,collection,plan);
  scene.updateMatrixWorld(true);
  const after=census(scene),added=Object.fromEntries(Object.keys(before).map(k=>[k,after[k]-before[k]]));
  assert.deepEqual(added,spec.expected);
  assert.deepEqual(owners(),guard);
  const pack=b=>[xyz(b.min),xyz(b.max)];
  const zones=spec.zones.map(z=>{
    const obj=scene.getObjectByName(z.tile);assert(obj,z.tile);
    const vertex=new T.Vector3(),matrix=new T.Matrix4(),worldMat=new T.Matrix4(),box=new T.Box3();
    obj.traverse(m=>{
      if(!m.isMesh)return;
      const pos=m.geometry.attributes.position;
      for(let i=0;i<(m.isInstancedMesh?m.count:1);i++){
        worldMat.copy(m.matrixWorld);
        if(m.isInstancedMesh){m.getMatrixAt(i,matrix);worldMat.multiply(matrix)}
        for(let j=0;j<pos.count;j++)box.expandByPoint(vertex.fromBufferAttribute(pos,j).applyMatrix4(worldMat));
      }
    });
    const actual=pack(box);
    assert(actual.flat().every((n,i)=>Math.abs(n-z.staticAABB.flat()[i])<.0001),"World bounds drift "+z.id);
    const envelope=new T.Box3(...z.envelope.map(p=>new T.Vector3(...p)));
    const patch=plan.islands.find(x=>x.site===z.id);
    for(const [x,y] of patch?.washes??[])envelope.expandByPoint(point(x,y));
    return {tile:z.tile,id:z.id,layer:z.layer,geometry:actual,inclExistingTintAndSurfaceCull:pack(envelope),
      pivot:xyz(obj.position),quaternion:obj.quaternion.toArray().map(v=>round(v,7)),scale:xyz(obj.scale),
      lodMetres:z.lod,assetRole:patch?"approved E09 herbs, shrubs, bloom and existing crown/rock/ground tint":"G04 dry wall relief only",
      collisionOwner:patch?"R8 terrain and plots":"R8 network/geology"};
  });
  const gaps=[];
  for(const [i,x] of zones.entries())for(const y of zones.slice(i+1)){
    const [a,b]=x.inclExistingTintAndSurfaceCull,[c,d]=y.inclExistingTintAndSurfaceCull;
    const gap=round(Math.hypot(...a.map((v,j)=>Math.max(0,v-d[j],c[j]-b[j]))));
    assert(gap>0);gaps.push({pair:[x.id,y.id],gapM:gap});
  }
  const targets=spec.targets.map((row,i)=>{
    const support=stand(row);assert.deepEqual(support,original[i]);
    const c=new T.PerspectiveCamera(row.fov,16/9,.07,120);
    c.position.fromArray(row.position);c.lookAt(...row.target);c.updateMatrixWorld();
    const below=row.layer!=="L0";
    base.lod(c,0,below);
    const stamp=owners();
    meadow.update(c,0,below);
    for(const {lod} of mine.tiles)lod.update(c);
    assert.deepEqual(owners(),stamp);
    const f=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse));
    const visible=zones.map(z=>{
      const tile=scene.getObjectByName(z.tile);let eligible=0,triangles=0;
      tile.traverseVisible(m=>{
        if(m.isMesh&&(!m.frustumCulled||f.intersectsObject(m))){
          eligible++;triangles+=(m.geometry.index?.count??m.geometry.attributes.position.count)/3*(m.isInstancedMesh?m.count:1);
        }
      });
      if(z.layer!==row.layer)assert.equal(eligible,0);
      if(z.id===row.id)assert(eligible>0,"Target outside frustum");
      return {id:z.id,eligible,triangles};
    });
    return {id:row.id,eye:row.position,aim:row.target,fov:row.fov,support,visible,physicsPreservedOnVisualUpdate:true};
  });
  const atEnd=owners();
  meadow.dispose();mine.dispose();
  assert.deepEqual(owners(),atEnd);
  const restored=census(scene);
  assert.deepEqual(restored,before);
  const receipt={status:"PASS",world:spec.world,lane:spec.lane,refs:spec.refs,build:built,
    scope:"Single native R8 scene, approved data and runtime modules. CPU frustum only. No traversal between floors.",
    before,after,added,guard,zones,gaps,targets,detachRestored:true,physicsPreservedOnAttachAndDetach:true,
    renderPasses:"NOT RUN",screenshots:"NOT RUN",frameIntervals:"NOT RUN",android:"NOT RUN",signing:"NOT RUN"};
  writeFileSync(out,JSON.stringify(receipt,null,2)+"\n",{flag:"wx"});
  console.log(receipt.status,added,targets.map(t=>[t.id,t.support.gapM,t.visible.map(v=>v.eligible)]));
});
