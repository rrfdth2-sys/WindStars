// Three r180 loader, with local PNG/JPEG decode for Node. No browser or server.
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {source,lib,glb,sha,hash,work} from './prepare.mjs';
export const T=await import(pathToFileURL(join(source,'node_modules/three/build/three.module.js')));
const {GLTFLoader}=await import(pathToFileURL(lib.resolve('three/addons/loaders/GLTFLoader.js')));
const {MeshoptDecoder}=await import(pathToFileURL(lib.resolve('three/addons/libs/meshopt_decoder.module.js')));
const {PNG,jpegjs}=lib('./node_modules/playwright-core/lib/utilsBundle.js');
globalThis.self=globalThis;
globalThis.createImageBitmap=async blob=>{
  const bytes=Buffer.from(await blob.arrayBuffer());
  const data=bytes[0]===137?PNG.sync.read(bytes):bytes[0]===255?jpegjs.decode(bytes,{useTArray:true}):null;
  assert(data&&data.width&&data.height&&data.data.length===4*data.width*data.height,'unsupported embedded image');
  return {width:data.width,height:data.height,data:data.data,wsSHA256:hash(bytes),close(){}};
};
export async function loadAsset(path){
  const manager=new T.LoadingManager(),errors=[];
  manager.onError=url=>errors.push(url);
  manager.setURLModifier(url=>{
    assert(url.startsWith('blob:nodedata:'),'external texture rejected');return url;
  });
  const loader=new GLTFLoader(manager).setMeshoptDecoder(MeshoptDecoder);
  const bytes=readFileSync(path);
  const {d}=glb(bytes);
  assert(d.buffers.every(b=>!b.uri)&&(d.images||[]).every(i=>i.bufferView!==undefined),'embedded data only');
  const file=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
  assert(!errors.length,JSON.stringify(errors));
  const images=new Set();
  file.scene.traverse(o=>{
    if(!o.isMesh)return;
    for(const m of [o.material].flat())for(const v of Object.values(m))if(v?.isTexture){
      assert(v.image?.width && v.image.wsSHA256,'missing decoded texture');
      images.add(v.image.wsSHA256);
    }
  });
  file.scene.updateMatrixWorld(true);
  file.ws={images:images.size,sha256:sha(path)};
  return file;
}
export function inspectObject(o){
  const materials=[],textures=new Set();let triangles=0,meshes=0;
  o.updateWorldMatrix(true,true);
  const bounds=new T.Box3().setFromObject(o,true);
  o.traverse(c=>{
    if(!c.isMesh)return;
    meshes++;triangles+=(c.geometry.index?.count??c.geometry.attributes.position.count)/3*(c.isInstancedMesh?c.count:1);
    for(const m of [c.material].flat()){
      materials.push(m.name);
      for(const v of Object.values(m))if(v?.isTexture)textures.add(v.image.wsSHA256);
    }
  });
  return {materials,meshes,triangles,images:textures.size,
      aabb:[bounds.min.toArray(),bounds.max.toArray()],size:bounds.getSize(new T.Vector3()).toArray()};
}
