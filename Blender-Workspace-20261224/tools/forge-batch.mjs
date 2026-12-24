// Actual schema-2 recipes -> approved original registry -> Three prefab ->
// exported instances. Never mount these examples in the permanent world.
import assert from 'node:assert/strict';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {work,source,save,json,sha,hash,glb,encode,verify} from './prepare.mjs';
import {withForge,example} from './forge-host.mjs';
import {T,loadAsset,inspectObject} from './three-loader.mjs';

import {recordCanvas} from './canvas-record.mjs';
const root=join(work,'exports'), file=join(root,'E09.blender.glb');
const catalog=json(join(work,'private/catalog.json')), assetProof=json(join(work,'checks/assets.json'));
const near=(a,b,eps=.00002)=>a.length===b.length&&a.every((x,i)=>Math.abs(x-b[i])<=eps);
const matName=s=>s.replace(/\.\d{3}$/,'');
const tx=val=>hash(Buffer.from(JSON.stringify(val)));
function checkShape(o,a){
  assert(o,a.name);
  const stats=inspectObject(o);
  assert.equal(stats.triangles,a.triangles,a.name);
  assert.equal(a.triangles,a.registryTriangles);
  assert(near(stats.aabb.flat(),a.gameAABB.flat()),a.name+' AABB');
  assert.deepEqual(stats.materials.map(matName).sort(),[...a.materials].sort());
  assert(stats.images>0,a.name);
  return stats;
}
function emitAssembly(out,src,items){
  // Keep the Blender-exported mesh, textures, samplers and materials intact.
  // The original Forge prefab transform for each instance is the only addition.
  const {d,bytes}=glb(readFileSync(src));
  const donor=d.nodes.find(n=>n.name===items[0].model);
  assert(d.nodes.length===1&&donor?.mesh!=null&&!donor.children);
  d.nodes=items.map(i=>({name:i.id,mesh:donor.mesh,matrix:i.matrix,
    extras:{wsModel:i.model,layer:i.at[3],wsSource:i.assetId,solid:i.solid}}));
  d.scenes=[{name:'WindStars.Sandbox',nodes:items.map((_,i)=>i)}];d.scene=0;
  const bytesOut=encode(d,bytes);
  writeFileSync(out,bytesOut);
  return hash(bytesOut);
}
function parameters(conf,original){
  assert(conf.schema===1&&conf.area===original.id&&conf.template==='jade-props');
  const t=original.templates.find(t=>t.id===conf.template);
  assert(t.anchors&&Array.isArray(conf.batches)&&conf.batches.length>=1&&conf.batches.length<=24);
  const ids=new Set();
  for(const b of conf.batches){
    assert(/^[a-z][a-z0-9-]{1,40}$/.test(b.id)&&!ids.has(b.id),'bad batch ID');ids.add(b.id);
    assert.equal(b.model,'Prop_Crate','this tested recipe expects an approved crate');
    assert(Number.isInteger(b.seed)&&b.seed>0&&b.seed<2**31);
    assert(Number.isInteger(b.count)&&b.count>=1&&b.count<=t.anchors.length);
    for(const [range,a,z] of [[b.scale,.65,.95],[b.yaw,-180,180]]){
      assert(Array.isArray(range)&&range.length===2&&range.every(Number.isFinite)&&range[0]>=a&&range[0]<=range[1]&&range[1]<=z);
    }
  }
}
function objectGap(x,z,r,way){
  let gap=Infinity;
  for(let i=1;i<way.points.length;i++){
    const [a,,b,l]=way.points[i-1],[c,,d]=way.points[i];if(l!=='L0')continue;
    const dx=c-a,dz=d-b;
    const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));
    gap=Math.min(gap,Math.hypot(x-a-t*dx,z-b-t*dz)-r-way.width/2);
  }
  return gap;
}
export async function runBatch(load,config){
  const forge=await load(),reg=await load('/src/resources/registry.ts'),ops=await load('/studio/forge/objects.ts');
  recordCanvas();
  const {prefab}=await load('/src/cartography/props.ts'),scatter=await load('/studio/forge/scatter.ts');
  const {waters}=await load('/src/cartography/water/map.ts');
  const ref=json(example),area=ref.areas[0],before=tx(ref);
  parameters(config,area);
  const pack=await loadAsset(file),cratePath=join(root,'Prop_Crate.blender.glb'),crate=await loadAsset(cratePath);
  assert.equal(pack.ws.sha256,assetProof.exportSHA256['E09.blender.glb']);
  assert.equal(crate.ws.sha256,assetProof.exportSHA256['Prop_Crate.blender.glb']);
  const verified=catalog.assets.map(a=>{
    const e=reg.requireApproved(a.id);
    assert.equal(e.name,a.name);assert.equal(e.sha256,a.sourceSha256);
    const m=checkShape(pack.scene.getObjectByName(a.name),a);
    return {id:a.id,triangles:m.triangles,images:m.images,materials:m.materials.length};
  });
  const donor=catalog.assets.find(a=>a.name==='Prop_Crate');
  const one=checkShape(crate.scene.getObjectByName(donor.name),donor);
  const base=forge.compiler()(ref);forge.assertReady(base);
  const reports=[];
  for(const batch of config.batches){
    const project=structuredClone(ref);
    const a=project.areas[0],t=a.templates.find(t=>t.id===config.template);
    t.anchors=t.anchors.slice(0,batch.count);
    Object.assign(t,{count:batch.count,seed:batch.seed,models:[batch.model],scale:batch.scale,yaw:batch.yaw});
    const built=forge.compiler()(project);forge.assertReady(built);
    const {district,terrain,selected}=built.results[0];
    const entries=selected.filter(o=>o.source===t.id);
    assert.equal(entries.length,batch.count);
    assert.deepEqual(district.field,base.districts[0].field);
    assert.deepEqual(district.ways,base.districts[0].ways);
    assert.deepEqual(district.structures,base.districts[0].structures);
    const prefabGroup=ops.makePrefab(project,entries,'WindStars · '+batch.id);
    // Store a real Studio prefab and recompile the resulting loadable document.
    const parsed=forge.parseProject(JSON.parse(JSON.stringify(project)));
    const repeat=forge.compiler()(parsed);forge.assertReady(repeat);
    assert.equal(tx(built.districts),tx(repeat.districts),'nondeterministic');
    const items=[];
    for(const row of entries){
      const f=district.features.find(f=>f.id===row.id);
      assert(f.model===donor.name&&f.solid&&f.points[0][3]==='L0');
      const o=prefab(crate.scene,f);
      const [x,y,z]=f.points[0];
      o.position.set(x,y,z);o.updateMatrixWorld(true);
      assert(o.isMesh&&o.geometry===crate.scene.getObjectByName(f.model).geometry,'geometry not shared');
      const measure=inspectObject(o);
      const r=scatter.footprint(reg.requireApproved(f.model),f.scale);
      const gap=Math.min(...district.ways.map(w=>objectGap(x,z,r,w)));
      assert(gap>.48&&terrain.inside(x,z,r+.25)&&!waters.sample({x,y,z},0,.02),'clearance or water');
      assert(!scatter.clearance(f.points[0],r,district.features.filter(q=>q.kind!=='model'),district.ways));
      let delta=0;const bottom=measure.aabb[0][1];
      for(const i of [-1,0,1])for(const j of [-1,0,1]){
        const corner=new T.Vector3(i*one.size[0]/2,0,j*one.size[2]/2).applyMatrix4(o.matrixWorld);
        delta=Math.max(delta,Math.abs(bottom-terrain.y(corner.x,corner.z)));
      }
      assert(delta<=.01,'foundation > 1cm: '+delta);
      assert(near(o.matrixWorld.elements.slice(12,15),f.points[0].slice(0,3)));
      assert.equal(measure.triangles,one.triangles);
      items.push({id:f.id,model:f.model,assetId:donor.id,at:f.points[0],matrix:o.matrixWorld.toArray(),scale:f.scale,yaw:f.yaw,solid:f.solid,
        aabb:measure.aabb,materials:measure.materials,triangles:measure.triangles,foundationErrorM:delta,roadClearanceM:gap});
    }
    const gpu=new T.InstancedMesh(crate.scene.getObjectByName(donor.name).geometry,crate.scene.getObjectByName(donor.name).material,items.length);
    items.forEach((it,i)=>gpu.setMatrixAt(i,new T.Matrix4().fromArray(it.matrix)));
    for(let i=0;i<items.length;i++){
      const m=new T.Matrix4();gpu.getMatrixAt(i,m);
      assert(near(m.elements,items[i].matrix));
      for(let j=0;j<i;j++){
        const boxes=[items[i],items[j]].map(it=>new T.Box3(...it.aabb.map(v=>new T.Vector3(...v))));
        assert(!boxes[0].intersectsBox(boxes[1]));
      }
    }
    const out=join(work,'forge',batch.id+'.glb');
    const assemblySHA256=emitAssembly(out,cratePath,items);
    const reopened=await loadAsset(out),objInfo=inspectObject(reopened.scene);
    assert.equal(objInfo.triangles,batch.count*one.triangles);
    assert.equal(new Set(reopened.scene.children.map(o=>o.geometry)).size,1);
    for(const item of items)assert(near(inspectObject(reopened.scene.getObjectByName(item.id)).aabb.flat(),item.aabb.flat()));
    save('forge/'+batch.id+'.project.json',project);
    save('forge/'+batch.id+'.instances.json',{batch,source:crate.ws.sha256,prefab:prefabGroup.id,items});
    reports.push({batch,assemblySHA256,projectSHA256:sha(join(work,'forge',batch.id+'.project.json')),districtDigest:tx(built.districts),
      warnings:built.findings.map(f=>f.code),instances:items.length,geometryCopies:1,triangles:objInfo.triangles,images:objInfo.images,materials:[...new Set(objInfo.materials)],
      maxFoundationErrorM:Math.max(...items.map(o=>o.foundationErrorM)),minRoadClearanceM:Math.min(...items.map(o=>o.roadClearanceM)),
      recompiled:true,reopened:true,unchangedTerrainRoadsStructures:true});
  }
  assert.equal(before,tx(ref));
  assert.throws(()=>reg.requireApproved('Unknown_Model'));
  const oversize=structuredClone(config);oversize.batches[0].scale=[.1,50];assert.throws(()=>parameters(oversize,area));
  const blocked=structuredClone(ref);blocked.areas[0].budget=1;
  assert.throws(()=>forge.assertReady(forge.compiler()(blocked)));
  const report={scope:'local schema 2, offline assembly',inventory:verify(),registryModel:donor.id,reference:sha(example),pack:pack.ws,crate:crate.ws,verified,
     batches:reports,guards:['unapproved asset','scale boundary','face budget'],activated:false};
  save('checks/forge-batch.json',report);
  console.log('FORGE ASSEMBLIES',reports);
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const f=process.argv[2]||'variants.json';assert(/^[a-z][a-z0-9-]{0,50}\.json$/.test(f));
  const config=json(join(work,'tools',f));
  await withForge(load=>runBatch(load,config));
}
