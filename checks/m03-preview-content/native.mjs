// Offline, single Node process. No render context or route admission.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write,realpathSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
const [tag]=process.argv.slice(2);
assert(/^[a-z][a-z0-9-]{0,22}$/.test(tag||''));
const dir=resolve('checks/m03-preview-content'),run=join(dir,'private',tag),cwd=join(run,'host');
assert.equal(realpathSync(cwd),cwd);
const c=resolve('../../M04-C-20261224'),input=resolve('../../inputs');
const json=p=>JSON.parse(read(p)),sha=b=>createHash('sha256').update(b).digest('hex');
const pin=json(join(dir,'before.json')),proof=json(join(run,'replay.json'));
for(const [f,h] of Object.entries(proof.cabin.installed))assert.equal(sha(read(join(cwd,f))),h,f);
for(const f of ['tests/m04-c/host.mjs','checks/m04-c/home-blender.json','checks/m04-c/store-blender.json'])
  assert.equal(sha(read(join(c,f))),pin.m04.select[f],f);
const assets={},recipe=json(join(cwd,'studio/forge/m04-c-cottages.json'));
for(const [id,folder,model] of [['cw-home','home-v2','b/ws_v01b_cottage_single_s101_lod0.glb'],
    ['cw-store','store-v1','facades/ws_v01b_side_lean_v1_s347_lod1.glb']]){
  const record=json(join(c,'checks/m04-c/'+id.slice(3)+'-blender.json'));
  assert.equal(record.status,'PASS_BLENDER_REOPEN_GLTF');
  assert.deepEqual(record.source,recipe.lots.find(l=>l.plot===id));
  const runtime='field-habitat-v1/web/v01f/'+model,original=read(join(input,runtime));
  assert.equal(sha(original),record.sourceSHA);
  const versions={};
  for(const level of ['near','mid','trim']){
    const file=id+'-'+level+'.glb',path='.m04c-local/'+folder+'/'+id+'/r1/'+file;
    const b=read(join(c,path)),h=sha(b);
    assert.deepEqual({bytes:b.length,sha256:h},record.project.models[file]);
    assert.equal(b.readUInt32LE(0),0x46546c67);assert.equal(b.readUInt32LE(4),2);
    assert.equal(b.readUInt32LE(8),b.length);assert.equal(b.readUInt32LE(16),0x4e4f534a);
    const gltf=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)));
    const nodes=gltf.nodes.filter(n=>n.mesh!==undefined);
    let triangles=0;
    for(const n of nodes)for(const p of gltf.meshes[n.mesh].primitives){
      assert.equal(p.mode??4,4);triangles+=gltf.accessors[p.indices??p.attributes.POSITION].count/3;
    }
    assert.equal(triangles,record.glb[level].triangles);
    assert.equal(nodes.length,record.glb[level].meshObjects);
    versions[level]={path,sha256:h,bytes:b.length,triangles,objects:nodes.length};
  }
  assets[id]={runtime,sha256:record.sourceSHA,xyz:record.matrix.slice(12,15),versions};
}
process.env.M04C_SOURCE=cwd;process.env.M04C_INPUTS=input;
const {T,host,fixture}=await import(pathToFileURL(join(c,'tests/m04-c/host.mjs')));
const extra=[
  ['studio/forge/m04-c-cottages','mountCottageFinish'],
  ['src/cartography/m03-creekwind-fork.local','createCreekwindFork'],
  ['src/cartography/m03-mirror-north.local','createMirrorNorth'],
  ['src/cartography/m03-jade-link.local','createJadeLink'],
  ['src/cartography/layout','layout,networkId']
].map(([p,k])=>'export {'+k+'} from "./'+p+'";').join('\n');
const m=await host({mode:'0',extra}),f=await fixture(m);
const {scene,phys}=f,V=T.Vector3,camera=new T.PerspectiveCamera(48,16/9,.1,500),canvas={dataset:{}};
const stats=()=>{
  let lights=0;scene.traverse(o=>{if(o.isPointLight)lights++});
  return {lights,colliders:phys.world.colliders.len(),bodies:phys.world.bodies.len()};
};
const stamp=()=>sha(phys.world.takeSnapshot()),counts=stats(),snapshot=stamp();
const prefix='m04-c/creekwind/',find=s=>scene.getObjectByName(s);
for(const k of Object.keys(assets))assert(!find(prefix+k));
const detach=m.mountCottageFinish(scene);
scene.updateMatrixWorld(true);
assert.deepEqual(stats(),counts);assert.equal(stamp(),snapshot);
const boxMap=new Map(),vec=p=>p.toArray().map(n=>Number(n.toFixed(6)));
function bounds(name,o){
  o.updateWorldMatrix(true,true);
  const box=new T.Box3().setFromObject(o,true);assert(!box.isEmpty());
  boxMap.set(name,box);return [vec(box.min),vec(box.max)];
}
function detail(o){
  const mats=new Set();let draws=0,triangles=0,instances=0;
  o.traverseVisible(n=>{
    if(!n.isMesh)return;
    draws++;mats.add(n.material);
    const count=n.isInstancedMesh?n.count:1;
    if(n.isInstancedMesh)instances+=count;
    triangles+=(n.geometry.index??n.geometry.attributes.position).count*count/3;
  });
  return {draws,triangles,instances,materials:mats.size};
}
const lots={},shared=new Set();
for(const [id,asset] of Object.entries(assets)){
  const root=find((id==='cw-home'?'dev.lot.':'facade:')+id),lod=find(prefix+id);
  assert.equal(lod.parent,root);assert.deepEqual(vec(root.position),asset.xyz);
  assert.deepEqual(lod.levels.map(l=>l.distance),[0,15,34]);
  const rows=[];
  for(const [distance,n] of [[2,0],[18,1],[36,2],[31,2],[28,1],[3,0]]){
    camera.position.copy(root.localToWorld(new V(0,0,distance)));camera.updateMatrixWorld(true);
    root.traverse(o=>{if(o.isLOD)o.update(camera)});
    assert.equal(lod.getCurrentLevel(),n);
    const a=detail(root);
    if(n===0||n===1)assert.equal(a.triangles,asset.versions[n?'mid':'near'].triangles);
    else assert.equal(a.triangles,asset.versions.near.triangles-asset.versions.trim.triangles);
    rows.push({distance,level:n,...a});
  }
  root.traverse(o=>{if(o.isMesh&&o.material.name==='M04C_CedarSlate')shared.add(o.material)});
  lots[id]={xyz:asset.xyz,allLevelsBox:bounds(id,root),rows};
}
assert.equal(shared.size,1);assert.equal([...shared][0].map,null);
const fork=m.createCreekwindFork(scene,phys,canvas),moon=m.createMirrorNorth(scene,phys,canvas,m.waters);
const sites={};
for(const [id,tick,at,meta] of [
    ['m03.creekwind.cliff-fork',fork,[293.55,21.12242,111.42],'m03CreekwindFork'],
    ['m03.mirror-north.moon-arc',moon,[28.5,3.373629,-76.45],'m03MirrorNorth']]){
  const v=new V(...at);phys.stream(v);
  const before=stats(),pre=stamp(),rows=[];
  for(const [z,below,expected] of [[2,false,0],[16,false,1],[30,false,-1],[2,true,-1],[2,false,0]]){
    camera.position.copy(v).add(new V(0,0,z));camera.updateMatrixWorld(true);
    tick(v,camera,0,below);
    const root=find(id);assert(root,canvas.dataset[meta]||id);
    const index=Number(canvas.dataset[meta+'Lod']);
    assert.equal(index,expected);assert.equal(root.visible,index>=0);
    rows.push({z,below,index,...detail(root)});
  }
  const root=find(id),data=JSON.parse(canvas.dataset[meta]);
  assert.deepEqual(stats(),before);assert.equal(stamp(),pre);
  sites[id]={origin:vec(root.position),allLevelsBox:bounds(id,root),rows,before,unchangedSnapshot:pre,
    supports:data.bearings?.map(({x,base,z,edge})=>({xyz:[x,base,z],edge}))??{base:data.base,high:data.high}};
}
const distances=[];
for(const [a,A] of boxMap)for(const [b,B] of boxMap)if(a<b){
  const gaps=['x','z'].map(k=>Math.max(0,A.min[k]-B.max[k],B.min[k]-A.max[k]));
  const xz=Math.hypot(...gaps);
  assert(xz>.8&&!A.intersectsBox(B));
  distances.push({a,b,xzMetres:Number(xz.toFixed(6))});
}
assert.equal(distances.length,6);
const marks=m.layout.features.filter(f=>f.kind==='mark').map(f=>{
  const [x,y,z,layer]=f.points[0];return {id:m.networkId(f.id),title:f.title,layer,at:new V(x,y,z)};
});
const status={m02Station:'m02.jade-west-return.bank',m02Speed:'0.00000',m02Cart:'141.03000,8.62000,203.62000'};
const caption=m.createJadeLink(marks,status);
assert.equal(typeof caption,'function');const start=new V(139.475,8.055,197);
assert.equal(caption(new V(141.03,9.135,201.6),'L0',true),undefined);
const cue=caption(start,'L0',true);assert(cue?.includes('向北'));
status.m02Speed='0.00100';assert.equal(caption(start,'L0',true),undefined);
const preDetach=stamp();detach();assert.equal(stamp(),preDetach);
for(const k of Object.keys(assets))assert(!find(prefix+k));
const result={status:'PASS_NATIVE_LOCAL_GEOMETRY',patch:proof.patch.sha256,host:proof.cabin.hostSHA256,
  source:pin.sources,assets,lots,sites,distances,sharedCedarMaterials:shared.size,newTexturesOnTrim:0,
  offCounts:counts,unchangedSnapshotOnCottages:snapshot,unchangedSnapshotOnRelease:preDetach,
  delta:{colliders:0,bodies:0,pointLights:0},hud:{cue,stationSuppressed:true,movingSuppressed:true},
  scope:'Local settlement fixture, streamed terrain probes, direct attachment and synthetic parked HUD state. No traversal or vehicle simulation.',
  admission:'HOLD',stationAndCave:'HOLD',coldStart:'HOLD',browser:'NOT RUN',touch:'NOT RUN',android:'NOT RUN',frames:'NOT RUN'};
f.release();phys.world.free();
write(join(run,'native.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(result.status,Math.min(...distances.map(d=>d.xzMetres)),counts,result.delta);
