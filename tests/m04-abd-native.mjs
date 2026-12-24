// Incremental D-only compatibility proof inside the six-site host. No route replay.
import assert from "node:assert/strict";
import {readFileSync as read,writeFileSync} from "node:fs";
import {withHost} from "../tools/m04-a/native-host.mjs";
import {census,xyz} from "../tools/m04-a/survey.mjs";
import {hash,digest,json,inventory} from "../tools/m04-a/pins.mjs";
const [recovery,rails,web,out]=process.argv.slice(2);
assert(out,"RECOVERY RAIL_ATLAS ABD_WEB NEW_RECEIPT");
const spec=json("checks/m04-ab/manifest.json"),built=inventory(web);
assert.deepEqual(built,json(web+".receipt.json").result);
for(const [key,h] of Object.entries({...spec.host,...spec.modules}))assert.equal(hash(read(key)),h,key);
assert.equal(hash(read("vite.m02-world.config.ts")),spec.config.ab);
const plan=json("checks/m04-a/receipts/pair/habitat.plan.json");
assert.equal(digest(plan),spec.planSHA256);assert.equal(digest(spec.sites),spec.sitesSHA256);
await withHost(recovery,rails,async base=>{
  const {scene,collection,land,phys,world,T,canvas,game,handle,lod,mod}=base;
  const {mountRelief}=await mod("cartography/m04b-lamina.local");
  const {mountHabitat}=await mod("cartography/m04-a-surface");
  const {mountRidge}=await mod("preview/m04-d/ridge");
  const owners=()=>{
    const c=canvas.forgeColdReadOnly();assert(c.buffersEnabled&&c.retained===52211);
    return {bodies:phys.world.bodies.len(),colliders:phys.world.colliders.len(),blockers:digest(base.nature.blockers),
      cold:c.cold,active:c.activeForge,buffers:c.buffersEnabled,held:c.retained};
  };
  const original=owners(),before=census(scene);
  const mine=mountRelief(scene,spec.sites),meadow=mountHabitat(scene,collection,plan),ab=census(scene);
  const delta=(a,b)=>Object.fromEntries(Object.keys(a).map(k=>[k,b[k]-a[k]]));
  assert.deepEqual(delta(before,ab),spec.expected);
  const trainBefore=digest(canvas.dataset),foot=game.p.clone();
  const d=mountRidge({scene,collection,height:land.height,world,toast(){},
    clearance:(o,v,l)=>lod.clearance(o,v,phys.ray(o,v,l))},{visual:true,discovery:true},canvas.dataset);
  scene.updateMatrixWorld(true);
  const all=census(scene),added=delta(before,all);
  assert.deepEqual(added,spec.d.expected);
  assert.deepEqual(owners(),original);
  const names=spec.zones.map(x=>x.tile).concat(spec.d.zones.map(x=>"m04d/"+x.id));
  for(const name of names)assert.equal(scene.getObjectsByProperty("name",name).length,1,name);
  d.step(game.p,!handle.busy()&&phys.grounded&&!game.air&&!game.climb&&!game.glide&&!game.fly&&!game.swim);
  function view(position,target,below){
    const c=new T.PerspectiveCamera(51,16/9,.07,150);
    c.position.fromArray(position);c.lookAt(...target);c.updateMatrixWorld();
    lod(c,0,below);d.draw(c,0,below,!handle.busy(),1/60);meadow.update(c,0,below);
    for(const t of mine.tiles)t.lod.update(c);
    const f=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse));
    return names.map(name=>{
      let batches=0;
      scene.getObjectByName(name).traverseVisible(o=>{if(o.isMesh&&f.intersectsObject(o))batches++});
      return batches;
    });
  }
  const sites=spec.d.zones.map((z,i)=>{
    const root=scene.getObjectByName("m04d/"+z.id);
    const box=new T.Box3(),mat=new T.Matrix4(),local=new T.Matrix4(),v=new T.Vector3();
    root.traverse(m=>{
      if(!m.isMesh)return;
      const pos=m.geometry.attributes.position;
      for(let k=0;k<(m.isInstancedMesh?m.count:1);k++){
        mat.copy(m.matrixWorld);
        if(m.isInstancedMesh){m.getMatrixAt(k,local);mat.multiply(local)}
        for(let j=0;j<pos.count;j++)box.expandByPoint(v.fromBufferAttribute(pos,j).applyMatrix4(mat));
      }
    });
    const aabb=[xyz(box.min),xyz(box.max)];
    assert(aabb.flat().every((x,j)=>Math.abs(x-z.staticAABB.flat()[j])<.0001),z.id);
    const [label,eye,aim]=z.view,eligible=view(eye,aim,false);
    assert(eligible[4+i]>0&&eligible.every((x,j)=>j===4+i||x===0));
    return {id:z.id,aabb,tiles:z.tiles,label,eye,aim,eligible};
  });
  const down=spec.targets[1],below=view(down.position,down.target,true);
  assert(below[2]>0&&below[4]+below[5]===0);
  assert(game.p.equals(foot));assert.equal(digest(canvas.dataset),trainBefore);
  assert.deepEqual(owners(),original);
  d.dispose();meadow.dispose();mine.dispose();
  assert.deepEqual(census(scene),before);assert.deepEqual(owners(),original);
  const result={status:"PASS",lane:"M04-A+B+D",world:spec.world,refs:spec.refs,build:built,
    scope:"One mountRidge in the same R8 scene. One observer tick, no travel or session writes requested. CPU frustum only.",
    original,before,ab,all,added,extraD:delta(ab,all),names,sites,below,playerAndRailDatasetUnchanged:true,
    physicsAndGuardsUnchanged:true,inventoryRestored:true,travel:"NOT RUN",renderPasses:"NOT RUN",screenshots:"NOT RUN",
    android:"NOT RUN",signing:"NOT RUN",hold:["D default spawn combat minimum HP 82","D stop at platform seam loses grounding transiently"]};
  writeFileSync(out,JSON.stringify(result,null,2)+"\n",{flag:"wx"});
  console.log(result.status,added,sites.map(x=>x.eligible),below);
});
