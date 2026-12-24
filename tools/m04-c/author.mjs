// Reuse mounted Three geometry, including finishEaves, an existing dynamic
// door, pin-checked materials and the original archive transform. Export only
// the selected house to the private working area; never publish model bytes.
import assert from 'node:assert/strict';
import {existsSync,readFileSync as read,writeFileSync as write} from 'node:fs';
import {resolve,join} from 'node:path';
import {host,fixture,inputs,assetRoot,sha,json,repo,T,save,source} from '../../tests/m04-c/host.mjs';
import {metrics,verifyPartition,clearance} from '../../tests/m04-c/survey.mjs';
import {settings,normalCamera} from '../../tests/m04-c/accept.mjs';
const [id,tag]=process.argv.slice(2);
const selected=settings.lots.find(row=>row.plot===id);
assert(selected&&/^[a-z0-9][a-z0-9-]{0,27}$/.test(tag??''),'Select a screened lot and a fresh run tag');
const dir=resolve(repo,'.m04c-local',tag,id);
assert(!existsSync(dir),'Preserve previous Blender work');
const m=await host({mode:'1'}),f=await fixture(m);
const home=f.homes.find(h=>h.plot.id===id);
const root=home?home.probe.root:f.scene.getObjectByName('facade:'+id);
const door=home?.probe.root.children[1];
const cover=root.getObjectByName('m04-c/creekwind/'+id);
const leaf=root.getObjectByName('m04-c/creekwind/'+id+'/panel');
assert(root&&cover&&(!home||leaf));
const glb=home?'v01f/b/'+selected.asset+'_lod0.glb':'v01f/facades/'+selected.asset+'_lod1.glb';
const row=home?json(join(source,'studio/forge/rustic-probe.json')).rows.find(r=>r.id===home.probe.id):
  json(join(source,'studio/forge/rustic-fronts.json')).rows.find(r=>r.plot===id);
const sourceSHA=home?row.lod0Sha:row.visual.sha256;
assert.equal(sha(read(join(assetRoot,glb))),sourceSHA);
const levels={};
for(const [key,distance] of [['far',60],['mid',19],['near',2]]){
  normalCamera(root,new T.Vector3(0,0,distance));
  levels[key]=metrics(root);
}
const archive=verifyPartition(root,levels.far.objects);
const matrix=archive.sourceMatrixColumnMajor??root.matrixWorld.elements;
const screen=clearance(f,root,levels.near.local);assert.equal(screen.status,'PASS_STATIC');
const materials=[],matIds=new Map(),meshes=[];
const byView=key=>levels[key].objects;
const all=new Set([...byView('near'),...byView('mid')]);
const leafMatrix=door?.matrix.clone()??new T.Matrix4();
const coords=new T.Matrix4().fromArray(matrix);
for(const node of all){
  const g=node.geometry,mat=node.material;
  if(!matIds.has(mat)){
    matIds.set(mat,materials.length);
    materials.push({name:mat.name||('Stock_'+materials.length),rgb:mat.color.toArray(),
      metallic:mat.metalness??0,roughness:mat.roughness??.95,doubleSided:mat.side===T.DoubleSide,opaque:!mat.transparent,alpha:mat.opacity,
      map:mat.map?.image?.m04sha??null,vertex:!!mat.vertexColors});
  }
  const onDoor=!!door&&(node.parent===door||node.parent===leaf);
  const band=byView('far').includes(node)?'Base':byView('mid').includes(node)?'Mid':'Near';
  const frame=onDoor?coords.clone().multiply(leafMatrix):coords;
  const rel=frame.clone().invert().multiply(node.matrixWorld);
  const instances=[];
  for(let i=0;i<(node.isInstancedMesh?node.count:1);i++){
    const mx=new T.Matrix4(),c=new T.Color(1,1,1);
    if(node.isInstancedMesh){node.getMatrixAt(i,mx);node.getColorAt(i,c)}
    instances.push({matrix:mx.premultiply(rel).elements,tint:c.toArray()});
  }
  assert(g.index&&g.attributes.position);
  const values=(name,n)=>{
    const a=g.getAttribute(name);if(!a)return null;
    assert.equal(a.itemSize,n);
    return Array.from({length:a.count},(_,i)=>Array.from({length:n},(_,k)=>a.getComponent(i,k)));
  };
  const entry={name:g.name||node.name||mat.name||'source',band,onDoor,
    material:matIds.get(mat),pos:values('position',3),normals:values('normal',3),uv:values('uv',2),color:values('color',3),
    indices:Array.from(g.index.array),instances};
  // Split indexed spans into editable named parts. A tile pair is kept
  // together as one linked prototype to retain a cheap per-lot batch.
  entry.parts=node.isInstancedMesh||!g.userData.parts?
    [{label:node.name||mat.name||(node===door?.children[0]?'Door panel':'Latch'),first:0,count:g.index.count}]:
    g.userData.parts;
  meshes.push(entry);
}
const guide={schema:'windstars.m04-c.blender/1',id,world:'windstars',layer:'L0',lane:'M04-C',admission:'HOLD',
  input:glb,sourceSHA,recipe:selected,settingsSHA:sha(read(join(source,'studio/forge/m04-c-cottages.json'))),
  matrix,archive,screen,door:door?{name:'door_0_front',matrix:leafMatrix.elements,
    hinge:home.probe.anchors.door_anchors[0].hinge_pos,angle:90}:null,
  metrics:Object.fromEntries(Object.entries(levels).map(([k,v])=>[k,v.stats])),
  materials,meshCount:meshes.length,axis:'Y up, Z front, metres; column-major',
  contact:'Visual only. Native Forge retains both source glass and all collision ownership.'};
save(join(dir,'guide.json'),guide);
write(join(dir,'geometry.json'),JSON.stringify(meshes),{flag:'wx'});
console.log({id,tag,archive:archive.status,meshCount:meshes.length,sourceSHA,
  lod:Object.fromEntries(Object.entries(guide.metrics).map(([k,v])=>[k,v.triangles]))});
f.release();f.phys.world.free();
