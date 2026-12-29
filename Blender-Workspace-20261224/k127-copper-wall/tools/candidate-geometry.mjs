// Offline geometry regression using the pinned Three.js glTF loader. No Studio
// page or WebGL renderer is created. Decode the embedded PNG with the local
// canvas library and disallow fetching anything outside Node's blob store.
import {readSnapshot,study,lib} from './candidate-server.mjs';
import {readFileSync,writeFileSync,realpathSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {join,resolve} from 'node:path';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {resolveObjectURL} from 'node:buffer';
import assert from 'node:assert/strict';
const env=process.env;
const job=resolve(env.WS_JOB),kit=join(job,'Candidate');
assert.equal(realpathSync(job),job);
for(const v of ['WS_STUDIO','WS_WEB','WS_GRASS','WS_E10','WS_FOUR']){
 if(env[v]){
   const root=realpathSync(env[v]);assert(job!==root&&!job.startsWith(root+'/'));
 }
}
const bytes=readSnapshot(kit);
const {binding,cases}=study(kit);
const {loadImage}=createRequire(join(env.WS_FOUR,'package.json'))('@napi-rs/canvas');
const T=await import(pathToFileURL(join(env.WS_STUDIO,'node_modules/three/build/three.module.js')));
const {GLTFLoader}=await import(pathToFileURL(lib.resolve('three/addons/loaders/GLTFLoader.js')));
const sha=b=>createHash('sha256').update(b).digest('hex');
let count=0;
globalThis.self=globalThis;
globalThis.fetch=async url=>{
  assert.equal(typeof url,'string');
  assert(url.startsWith('blob:nodedata:'));
  const image=resolveObjectURL(url);
  assert(image&&image.type==='image/png');
  return new Response(image);
};
globalThis.createImageBitmap=async blob=>{
  const png=Buffer.from(await blob.arrayBuffer());
  assert.equal(sha(png),binding.textureSHA256);
  count++;
  return loadImage(png);
};
const gltf=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
const meshes=[];gltf.scene.updateMatrixWorld(true);
gltf.scene.traverse(o=>{if(o.isMesh)meshes.push(o);});
assert.equal(count,1);assert.equal(meshes.length,1);
const [m]=meshes;
assert.equal(m.name,'Grass_Windswept_01');
assert(m.matrixWorld.equals(new T.Matrix4()));
const a=m.geometry.attributes;
assert.equal(m.geometry.index.count,binding.triangles*3);
assert.equal(a.position.count,153);
assert.equal(a.uv.count,a.position.count);assert.equal(a.color.count,a.position.count);
assert.equal(m.material.map.image.width,512);
assert.equal(m.material.map.image.height,512);
assert.equal(m.material.side,T.DoubleSide);
assert(m.material.vertexColors);
const outcomes=[];
for(const rec of cases){
 const doc=JSON.parse(readFileSync(join(job,'boundary',rec.key+'.review.json')));
 assert.deepEqual(doc.binding,binding);assert.deepEqual(doc.poses,rec.poses);
 const n=doc.poses.length;
 const instances=new T.InstancedMesh(m.geometry,m.material,n);
 const pose=new T.Object3D(),mat=new T.Matrix4();
 let delta=0;
 for(const [i,o] of doc.poses.entries()){
   pose.position.fromArray(o.at);pose.rotation.y=o.yaw*Math.PI/180;
   pose.scale.setScalar(o.scale);pose.updateMatrix();instances.setMatrixAt(i,pose.matrix);
   instances.getMatrixAt(i,mat);
   delta=Math.max(delta,...mat.elements.map((x,j)=>Math.abs(pose.matrix.elements[j]-x)));
 }
 assert(delta<.000025);
 instances.computeBoundingBox();instances.computeBoundingSphere();
 assert(!instances.boundingBox.isEmpty()&&instances.boundingSphere.radius>0);
 const center=instances.boundingBox.getCenter(new T.Vector3());
 const span=instances.boundingBox.getSize(new T.Vector3());
 const width=1330-246-275,height=814-60-36;
 const w=105*width/height;
 const camera=new T.OrthographicCamera(-w,w,105,-105,.1,1700);
 camera.position.copy(center).add(new T.Vector3(.6,3.9,3.25));
 camera.lookAt(center);
 camera.zoom=Math.min(49,195/Math.max(2,span.z*.9+span.y,span.x*height/width)*.86);
 camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
 const p=new T.Vector3();
 let inside=0,edge=0;
 for(let i=0;i<n;i++){
    instances.getMatrixAt(i,mat);
    for(let j=0;j<a.position.count;j++){
      p.fromBufferAttribute(a.position,j).applyMatrix4(mat).project(camera);
      if(Math.max(Math.abs(p.x),Math.abs(p.y),Math.abs(p.z))<=1)inside++;
      edge=Math.max(edge,Math.abs(p.x),Math.abs(p.y));
    }
 }
 assert.equal(inside,n*a.position.count);
 outcomes.push({seed:rec.seed,instances:n,triangles:n*binding.triangles,projectedInside:inside,clipped:0,
      maxAbsNDC:+edge.toFixed(6),maxMatrixError:+delta.toFixed(10)});
 instances.dispose();
}
m.material.map.dispose();m.material.dispose();m.geometry.dispose();
const result={schema:'windstars.studio-pending.geometry.1',loader:'Three.js GLTFLoader',revision:T.REVISION,
  binding,embeddedPNG:count,material:'double sided, vertex color, 512 x 512 PNG',
  pngDecoder:'napi-rs/canvas',outcomes,scope:'CPU projection only',browser:'NOT RUN',webgl:'NOT RUN',runtimeNewApproved:0};
writeFileSync(join(job,'projection.json'),JSON.stringify(result,null,2)+'\n',{mode:0o600,flag:'wx'});
console.log('GLTF CPU PASS',JSON.stringify(outcomes));
