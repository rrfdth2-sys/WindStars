// Validate the actual Blender output through the same Resources/GLTFLoader
// used in the engine. Measurements here are for editable exports, not draws
// in the live, locally batched Forge implementation.
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {join} from 'node:path';
import {save,repo,host,parseGlb,T,sha,json,source,assetRoot} from './host.mjs';
import {metrics} from './survey.mjs';
const [tag,id,revision,receipt]=process.argv.slice(2);
assert([tag,id,revision].every(s=>s&&/^[a-z0-9][a-z0-9-]{0,27}$/.test(s)));
const dir=join(repo,'.m04c-local',tag,id),dest=join(dir,revision);
const guide=json(join(dir,'guide.json')),geometry=json(join(dir,'geometry.json'));
const result=json(join(dest,'reopened.json')),fx=await host({mode:'1'});
assert.equal(guide.id,id);assert.equal(result.id,id);assert(result.reopened);
assert.equal(guide.settingsSHA,sha(read(join(source,'studio/forge/m04-c-cottages.json'))));
assert.equal(guide.sourceSHA,sha(read(join(assetRoot,guide.input))));
for(const [name,model] of Object.entries(result.models)){
  assert([id+'.blend',...['near','mid','trim'].map(k=>id+'-'+k+'.glb')].includes(name));
  const bytes=read(join(dest,name));
  assert.equal(sha(bytes),model.sha256);assert.equal(bytes.length,model.bytes);
}
const diff=(a,b)=>{
  const x=a.flat(),y=b.flat();assert.equal(x.length,y.length);
  return Math.max(...x.map((v,i)=>Math.abs(v-y[i])));
};
const actual={},anchor=new T.Matrix4().fromArray(guide.matrix);
const V=T.Vector3;
for(const level of ['near','mid','trim']){
  const bytes=read(join(dest,id+'-'+level+'.glb'));
  const scene=await parseGlb(fx,bytes);
  const {stats,objects}=metrics(scene),root=scene.getObjectByName('M04C_'+id);
  assert(root&&root.userData.sourceSHA256===guide.sourceSHA&&root.userData.lane==='M04-C');
  assert.equal(diff(root.userData.worldMatrixYUp,guide.matrix),0);
  assert.equal(diff(root.matrixWorld.elements,new T.Matrix4().elements),0);
  const hinge=guide.door?scene.getObjectByName(guide.door.name):null;
  if(guide.door)assert(hinge&&diff(hinge.matrix.elements,guide.door.matrix)<1e-6);
  const group=level==='mid'?'Mid':'Near',needed=level==='trim'?[group]:[group,'Base'];
  const expected=new Set();
  geometry.forEach((row,k)=>{
    if(needed.includes(row.band))row.parts.forEach((_,j)=>row.instances.forEach((__,i)=>expected.add([k,j,i].join('/'))));
  });
  let corners=0,colors=0,texels=0,maxXYZ=0,maxUV=0,maxNormal=0,maxPigment=0,maxPBR=0;
  const original=new V(),restored=new V(),n1=new V(),n2=new V(),mapPins=new Set();
  for(const obj of objects){
    const {band,sourceRow:k,sourceSpan:j,ordinal:i,section}=obj.userData;
    assert(expected.delete([k,j,i].join('/')),'missing or duplicate part '+section);
    const row=geometry[k],part=row.parts[j],ins=row.instances[i],mat=guide.materials[row.material];
    assert.equal(band,row.band);assert.equal(section,part.label);
    if(row.onDoor)assert(hinge&&obj.parent===hinge);
    const material=obj.material;
    assert.equal(material.name,mat.name);
    assert.equal(material.side,mat.doubleSided?T.DoubleSide:T.FrontSide);
    assert.equal(material.map?.image?.m04sha??null,mat.map);
    if(mat.map)mapPins.add(mat.map);
    maxPBR=Math.max(maxPBR,diff(mat.rgb,material.color.toArray()),
      Math.abs(mat.roughness-material.roughness),Math.abs(mat.metallic-material.metalness),
      Math.abs((mat.opaque?1:mat.alpha)-material.opacity));
    const mesh=obj.geometry,{position,normal,uv,color}=mesh.attributes;
    assert.equal(!!color,!!row.color);assert.equal(!!normal,!!row.normals);
    assert(!mat.map||uv);
    const idx=mesh.index;
    assert.equal(idx?.count??position.count,part.count);
    const basis=new T.Matrix4().fromArray(ins.matrix);
    if(row.onDoor)basis.premultiply(new T.Matrix4().fromArray(guide.door.matrix));
    const normalBasis=new T.Matrix3().getNormalMatrix(basis);
    const normalResult=new T.Matrix3().getNormalMatrix(obj.matrixWorld);
    for(let a=0;a<part.count;a++){
      const src=row.indices[part.first+a],dst=idx?idx.getX(a):a;
      original.fromArray(row.pos[src]).applyMatrix4(basis);
      restored.fromBufferAttribute(position,dst).applyMatrix4(obj.matrixWorld);
      maxXYZ=Math.max(maxXYZ,original.distanceTo(restored));
      corners++;
      if(normal){
        n1.fromArray(row.normals[src]).applyNormalMatrix(normalBasis);
        n2.fromBufferAttribute(normal,dst).applyNormalMatrix(normalResult);
        maxNormal=Math.max(maxNormal,n1.distanceTo(n2));
      }
      if(uv&&row.uv){
        maxUV=Math.max(maxUV,Math.abs(uv.getX(dst)-row.uv[src][0]),Math.abs(uv.getY(dst)-row.uv[src][1]));
        texels++;
      }
      if(color){
        for(let c=0;c<3;c++)
          maxPigment=Math.max(maxPigment,Math.abs(color.getComponent(dst,c)-row.color[src][c]*ins.tint[c]));
        colors++;
      }
    }
  }
  assert.equal(expected.size,0);
  const reference=guide.metrics[level==='trim'?'near':level];
  const triCount=reference.triangles-(level==='trim'?guide.metrics.far.triangles:0);
  assert.equal(triCount,stats.triangles);assert.equal(corners,triCount*3);
  const errors={maxXYZ,maxNormal,maxUV,maxPigment,maxPBR};
  assert(colors>0&&maxXYZ<3e-6&&maxNormal<4e-4&&maxUV<1e-6&&maxPigment<2e-5&&maxPBR<1e-6,
    JSON.stringify({level,errors,colors,corners,texels}));
  assert.equal(mapPins.size,level==='trim'?0:result.packedPNGs);
  if(level!=='trim')assert(diff(stats.localAABB,reference.localAABB)<=2e-6);
  scene.matrixAutoUpdate=false;scene.matrix.copy(anchor);scene.matrixWorldNeedsUpdate=true;
  const worldAABB=metrics(scene).stats.worldAABB;
  if(level!=='trim')assert(diff(worldAABB,reference.worldAABB)<3e-6);
  actual[level]={triangles:triCount,meshObjects:objects.length,materials:stats.materials,
    matchedPNGs:mapPins.size,orderedCornersChecked:corners,colorCorners:colors,uvCorners:texels,
    localAABB:stats.localAABB,worldAABB,...errors};
}
const record={schema:'windstars.m04-c.round-trip/1',world:guide.world,layer:guide.layer,lane:guide.lane,
  status:'PASS_BLENDER_REOPEN_GLTF',admission:guide.admission,source:guide.recipe,sourceSHA:guide.sourceSHA,
  recipeSHA:guide.settingsSHA,build:guide.archive.sourceBuild??null,archiveRootId:guide.archive.archiveRootId??null,
  frame:guide.axis,matrix:guide.matrix,door:guide.door,renderTile:'creekwind/'+id,contact:guide.contact,
  native:guide.metrics,tag,revision,project:result,glb:actual,
  browser:'NOT RUN',android:'NOT RUN',note:'GLB objects are editable pieces. Native Forge keeps draw batching; no renderer counts here.'};
if(receipt)save(receipt,record);
console.log(id,record.status,result.blender,actual);
