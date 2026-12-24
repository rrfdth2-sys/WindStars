// Reopen Blender exports in the same engine used by WindStars.
// The sidecar restores only the original unlit convention and material flags.
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {readFileSync,writeFileSync} from 'node:fs';
import {work,glb,encode,json,save,sha,verify} from './prepare.mjs';
import {T,loadAsset,inspectObject} from './three-loader.mjs';

const root=join(work,'exports/candidates');
const bundle=json(join(work,'checks/candidate-blender.json'));
const keys=new Set(),reports=[];
const err=(a,b)=>Math.max(...a.map((v,i)=>Math.abs(v-b[i])));
for(const section of ['m02','m03']){
  const folder=join(work,'private',section);
  const meta=json(join(folder,'receipt.json')),manifest=json(join(folder,'manifest.json'));
  const list=n=>{
    const p=join(folder,n+'.jsonl');assert.equal(sha(p),meta.metaSHA256[n]);
    return readFileSync(p,'utf8').trim().split('\n').map(s=>JSON.parse(s));
  };
  const geos=list('meshes'),mats=list('mats'),records=list('rows'),bin=join(folder,'geometry.bin');
  const data=readFileSync(bin);assert.equal(sha(bin),meta.dataSHA256);
  const get=(a,i,j=0)=>{
    const k=i*a.components+j;
    if(a.kind==='Float32Array')return data.readFloatLE(a.offset+k*4);
    if(a.kind==='Uint16Array')return data.readUInt16LE(a.offset+k*2);
    if(a.kind==='Uint32Array')return data.readUInt32LE(a.offset+k*4);
    throw Error(a.kind);
  };
  const readv=(a,i)=>Array.from({length:a.components},(_,j)=>get(a,i,j));
  for(const rec of manifest){
    const k=rec.id,c=bundle.assets.find(o=>o.id===k);
    const input=join(root,k+'.glb'),output=join(root,k+'.game-candidate.glb');
    assert.equal(sha(input),c.exportSHA256);
    const {d,bytes}=glb(readFileSync(input));
    const changes=new Map();
    for(const n of d.nodes){
      const e=n.extras;
      assert(e.ws_partOf===k);
      const row=records.find(r=>r.phase===k&&r.id===e.ws_draw);
      const src=mats[row.materials[0]];
      for(const prim of d.meshes[n.mesh].primitives){
        const i=prim.material,m=d.materials[i];
        assert(!changes.has(i)||changes.get(i)===src);if(changes.has(i))continue;
        const pbr=m.pbrMetallicRoughness??={};
        if(src.type==='MeshBasicMaterial'){
          assert(err(m.emissiveFactor,src.color)<.00001);
          pbr.baseColorFactor=[...m.emissiveFactor,src.opacity];delete m.emissiveFactor;
          (m.extensions??={}).KHR_materials_unlit={};
          d.extensionsUsed=[...new Set([...(d.extensionsUsed??[]),'KHR_materials_unlit'])];
        }
        assert(err(pbr.baseColorFactor??[1,1,1,1],[...src.color,src.opacity])<.00001);
        m.doubleSided=src.side===2;
        m.alphaMode=src.transparent?'BLEND':src.alphaTest?'MASK':'OPAQUE';
        if(src.alphaTest)m.alphaCutoff=src.alphaTest;
        m.extras={ws_shading:src.type,ws_material:row.materials[0]};
        changes.set(i,src);
      }
    }
    const candidate=encode(d,bytes);
    writeFileSync(output,candidate);
    const after=await loadAsset(output);
    const anchor=new T.Group();anchor.position.set(...rec.anchor);anchor.add(after.scene);
    anchor.updateMatrixWorld(true);
    let matrixDelta=0,colorDelta=0,albedoDelta=0,positionDelta=0,corners=0,colorCorners=0,unlit=0;
    const flat=[];
    anchor.traverse(o=>{if(o.isMesh)flat.push(o);});
    assert.equal(flat.length,c.instances);
    for(const o of flat){
      const e=o.userData;
      const id=k+'/'+e.ws_draw+'/'+e.ws_slot;
      assert(!keys.has(id));keys.add(id);
      const row=records.find(r=>r.phase===k&&r.id===e.ws_draw);
      const m=new T.Matrix4().fromArray(row.matrix);
      if(row.transforms)m.multiply(new T.Matrix4().fromArray(readv(row.transforms,e.ws_slot)));
      matrixDelta=Math.max(matrixDelta,err(o.matrixWorld.elements,m.elements));
      const src=geos[row.geometry],mat=mats[row.materials[0]];
      const g=o.geometry,attrs=src.attributes;
      assert.equal(g.index.count,src.index?.count??attrs.position.count);
      assert.equal(o.material.transparent,mat.transparent);
      assert.equal(!!o.material.isMeshBasicMaterial,mat.type==='MeshBasicMaterial');
      if(o.material.isMeshBasicMaterial)unlit++;
      albedoDelta=Math.max(albedoDelta,err([...o.material.color.toArray(),o.material.opacity],[...mat.color,mat.opacity]));
      // Check face corner data, not just extent or an averaged color swatch.
      for(let i=0;i<g.index.count;i++){
        const originalIndex=src.index?get(src.index,i):i,exported=g.index.getX(i);
        const xyz=new T.Vector3().fromBufferAttribute(g.attributes.position,exported).applyMatrix4(o.matrixWorld);
        const orig=new T.Vector3(...readv(attrs.position,originalIndex)).applyMatrix4(m);
        positionDelta=Math.max(positionDelta,xyz.distanceTo(orig));corners++;
        if(mat.vertexColors){
          const v=new T.Vector3().fromBufferAttribute(g.attributes.color,exported);
          colorDelta=Math.max(colorDelta,err(v.toArray(),readv(attrs.color,originalIndex)));
          colorCorners++;
        }
      }
    }
    assert(positionDelta<.0001&&matrixDelta<.0001&&colorDelta<.00002&&albedoDelta<.00001,
      JSON.stringify({k,positionDelta,matrixDelta,colorDelta,albedoDelta}));
    assert.equal(corners,c.triangles*3);
    const loaded=inspectObject(anchor);assert.equal(loaded.triangles,c.triangles);
    const report={id:k,triangles:c.triangles,sourceInstances:c.instances,distinctGeometry:new Set(flat.map(o=>o.geometry)).size,
      unlit,colorCorners,corners,maxMatrixDelta:matrixDelta,maxVertexDeltaM:positionDelta,maxVertexRGBDelta:colorDelta,
      maxBaseRGBADelta:albedoDelta,fileSHA256:sha(output),sourceSHA256:rec.version};
    reports.push(report);
    console.log('HOST',k,flat.length,corners,positionDelta,colorDelta);
  }
}
assert(reports.length===6&&keys.size===95);
save('checks/candidate-host.json',{three:T.REVISION,inspected:keys.size,assets:reports,release:false,inputs:verify()});
