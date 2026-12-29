// Load only real Blender exports with Three.js and re-place relative to a
// freshly compiled native station. No images, external buffers or scene maps.
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {T,V,sha,read,job,lib,modules,save} from './pine-context.mjs';
import {station} from './pine-native.mjs';
const {GLTFLoader}=await import(pathToFileURL(lib.resolve('three/addons/loaders/GLTFLoader.js')));
const folder=process.argv[2];
assert(/^[a-zA-Z0-9]{1,24}$/.test(folder));
const dir=join(job,folder),model=read(join(job,'pine-geometry.json')),proof=read(join(job,'pine-build.json'));
const reopen=read(join(dir,'reopen.json')),exports=read(join(dir,'export.json'));
assert.equal(sha(join(dir,'WindStars-Pine-South.blend')),reopen.sha256);
assert.equal(exports.blendSHA256,reopen.sha256);assert.equal(reopen.geometrySHA256,proof.geometrySHA256);
assert.equal(sha(join(job,'pine-geometry.json')),proof.geometrySHA256);
assert.equal(exports.glb.length,model.studies.length);
// Exporters can reorder vertices and split UV seams. Compare whole triangles
// up to cyclic rotation, preserving winding and duplicate counts.
function faces(indices,points){
 const out=[];
 for(let i=0;i<indices.length;i+=3){
   const [a,b,c]=[0,1,2].map(j=>points[indices[i+j]]);
   out.push([[a,b,c],[b,c,a],[c,a,b]].map(x=>x.join(':')).sort()[0]);
 }
 return out.sort();
}
const topology=[];
async function check(ctx){
 for(const key of ['nativeStationSHA256','nativeShaftMapSHA256','nativeTransferMapSHA256','poseSHA256','originalStripSHA256'])
    assert.equal(proof.source[key],ctx.evidence[key]);
 const {sign}=ctx;
 const source=sign.matrixWorld.clone();
 const result=[];
 for(const row of model.studies){
   const choice=row.key+'-'+row.lod;
   assert(/^[a-z0-9-]+$/.test(choice));
   const dest=join(dir,choice+'.glb');
   const raw=readFileSync(dest),sum=sha(dest);
   assert.equal(sum,exports.glb.find(m=>m.choice===choice).sha256);
   assert.equal(raw.readUInt32LE(8),raw.byteLength);
   const json=JSON.parse(raw.subarray(20,20+raw.readUInt32LE(12)).toString());
   assert.equal(json.asset.version,'2.0');
   assert.equal(json.nodes.length,row.items.length);
   assert(json.buffers.length===1&&!json.buffers[0].uri);
   for(const k of ['animations','cameras','skins','images','textures','extensions'])assert(!json[k],k);
   const loaded=await new GLTFLoader().parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),'');
   const group=new T.Group();group.matrix.copy(source);group.matrixAutoUpdate=false;
   group.add(loaded.scene);group.updateMatrixWorld(true);
   const ids=new Set(),materials=new Set(),geom=new Set(),seenPaint=new Set();
   let normalError=0,checkedFaces=0;
   let triangles=0,maxPartError=0,maxUVError=0,points=0;
   const bounds=new T.Box3();
   group.traverse(o=>{
     assert(!o.isLight&&!o.isCamera);
     if(!o.isMesh)return;
     const id=o.userData.part,found=row.items.find(i=>i.name===id);
     assert(found&&!ids.has(id)&&o.userData.kind===choice&&found.geo===o.userData.meshID&&found.paint===o.userData.nativePaint);
     ids.add(id);
     const expected=model.geometry[found.geo],paint=model.materials[found.paint];
     materials.add(o.material);geom.add(o.geometry);seenPaint.add(found.paint);
     assert.equal((paint.basic?o.material.emissive:o.material.color).getHex(),paint.rgb);
     assert(!o.material.map&&o.geometry.index&&o.geometry.attributes.normal&&o.geometry.attributes.uv);
     const g=o.geometry.attributes;
     assert.equal(o.geometry.index.count,expected.indices.length);
     triangles+=o.geometry.index.count/3;
     const base=source.clone().multiply(new T.Matrix4().fromArray(found.matrix));
     const actual=new V(),expectedPoint=new V();
     const plain=new V(),uv=g.uv;
     const seen=new Set(),canonical=[],remap=[],normal=new V();
     // Preserve exact point and UV pairs through Blender's vertex splitting.
     const key=(x,y,z,u,v)=>[x,y,z,u,v].map(t=>Math.round(t*1e5)).join('/');
     const candidates=[],used=new Set(expected.indices);
     for(let j=0;j<expected.positions.length/3;j++){
        if(!used.has(j))continue;
        const v=new V().fromArray(expected.positions,j*3);
        const u=expected.uv[2*j],t=1-expected.uv[2*j+1];
        const n=new V().fromArray(expected.normals,j*3).normalize();
        canonical[j]=key(...v.toArray(),u,t);
        candidates.push({id:j,p:v,u,v:t,n});
     }
     for(let i=0;i<g.position.count;i++){
       plain.fromBufferAttribute(g.position,i);actual.copy(plain).applyMatrix4(o.matrixWorld);bounds.expandByPoint(actual);
       normal.fromBufferAttribute(g.normal,i).normalize();
       let best=null,score=Infinity;
       for(const q of candidates){
          const delta=q.p.distanceToSquared(plain)+(q.u-uv.getX(i))**2+(q.v-uv.getY(i))**2;
          if(delta<score||delta===score&&normal.dot(q.n)>normal.dot(best.n)){best=q;score=delta;}
       }
       assert(score<.00000001,id+' vertex/UV mismatch '+score);
       remap[i]=canonical[best.id];
       normalError=Math.max(normalError,normal.angleTo(best.n)*180/Math.PI);
       const error=expectedPoint.copy(best.p).applyMatrix4(base).distanceTo(actual);
       maxPartError=Math.max(maxPartError,error);
       maxUVError=Math.max(maxUVError,Math.abs(best.u-uv.getX(i)),Math.abs(best.v-uv.getY(i)));
       seen.add(key(...best.p.toArray(),best.u,best.v));points++;
     }
     assert.deepEqual(faces(o.geometry.index.array,remap),faces(expected.indices,canonical),'Triangle or winding mismatch '+id);
     checkedFaces+=expected.indices.length/3;
     assert(candidates.every(q=>seen.has(key(...q.p.toArray(),q.u,q.v))),'Dropped position or UV: '+id);
   });
   const actualBounds=[...bounds.min.toArray(),...bounds.max.toArray()];
   const maxBoundError=Math.max(...row.worldAABB.map((x,i)=>Math.abs(x-actualBounds[i])));
   assert(maxPartError<.00008&&maxBoundError<.00008&&maxUVError<.00002);
   assert.equal(triangles,row.triangles);assert.equal(ids.size,row.items.length);
   assert.equal(materials.size,seenPaint.size);
   assert(geom.size<ids.size&&json.meshes.length<ids.size);
   assert.equal(checkedFaces,triangles);
   assert(normalError<.1,'Vertex normals differ by '+normalError+' degrees in '+choice);
   topology.push({choice,sha256:sum,woundTriangles:checkedFaces,maxNormalAngleDeg:+normalError.toFixed(7)});
   result.push({choice,sha256:sum,bytes:raw.length,parts:ids.size,materials:materials.size,sharedMeshCount:geom.size,
      triangles,points,maxPartErrorM:+maxPartError.toFixed(9),maxBoundErrorM:+maxBoundError.toFixed(9),
      maxUVDelta:+maxUVError.toFixed(9),stockContextIncluded:false,externalFiles:0,gameLights:0});
   console.log('GLB PASS',choice,ids.size,triangles,maxPartError,maxBoundError);
   for(const m of materials)m.dispose();for(const g of geom)g.dispose();group.clear();
 }
 assert(sign.matrixWorld.equals(source));
 return {scope:'isolated native M02 recompile plus local GLB readback',three:T.REVISION,base:model.base,
   recompiledStationSHA256:ctx.evidence.poseSHA256,blenderSHA256:reopen.sha256,outputs:result,
   addedPointLights:0,newRailsM:0,newGameCollision:0,productionWrite:false,artReview:'HOLD',playtest:'NOT RUN',device:'NOT RUN'};
}
const out=await modules(load=>station(load,check));
out.nativeRegistryRolledBack=true;
save('pine-roundtrip.json',out);
save('pine-topology.json',{blenderSHA256:reopen.sha256,topology});
console.log('THREE REOPEN PASS',out.outputs.length);
