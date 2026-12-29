// Reuse the December 24 glTF checks against the pinned Four assets, offline.
import {createRequire} from 'node:module';
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {join,resolve,dirname} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
export const source=resolve(process.env.WS_FORGE),web=resolve(process.env.WS_WEB);
export const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'),work=resolve(process.env.WS_JOB);
assert(![web,source,root].includes(work));
export const lib=createRequire(join(source,'package.json'));
export const hash=b=>createHash('sha256').update(b).digest('hex'),sha=p=>hash(readFileSync(p));
export const digest=d=>hash(JSON.stringify(d)),json=p=>JSON.parse(readFileSync(p,'utf8'));
export function keep(path,data){
  const bytes=typeof data==='string'||Buffer.isBuffer(data)?data:JSON.stringify(data,null,2)+'\n';
  if(existsSync(path))assert.equal(sha(path),hash(bytes),'Keep edited file. Use another job folder.');
  else writeFileSync(path,bytes,{flag:'wx'});
}
export async function withForge(fn) {
  const {createServer}=await import(pathToFileURL(lib.resolve('vite')));
  const server=await createServer({root:source,configFile:false,envFile:false,publicDir:false,
    cacheDir:join(work,'vite'),appType:'custom',logLevel:'error',
    server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]},
    resolve:{alias:{'@dimforge/rapier3d-compat':join(source,'node_modules/@dimforge/rapier3d-compat/rapier.es.js')}},
    define:{__WS_PRIVATE_CREEK__:'false',__WS_PRIVATE_FACADES__:'false'}});
  try{return await fn((entry='/studio/forge/compile.ts')=>server.ssrLoadModule(entry));}
  finally{await server.close();}
}
export function glb(data) {
  assert.equal(data.toString('ascii',0,4),'glTF');assert.equal(data.readUInt32LE(4),2);assert.equal(data.readUInt32LE(8),data.length);
  const end=20+data.readUInt32LE(12);assert.equal(data.readUInt32LE(16),0x4e4f534a);
  const d=JSON.parse(data.toString('utf8',20,end));
  assert.equal(data.readUInt32LE(end+4),0x004e4942);
  const bytes=data.subarray(end+8);assert.equal(data.readUInt32LE(end),bytes.length);
  return {d,bytes};
}
export function encode(d,bytes) {
  const json=Buffer.from(JSON.stringify(d)), js=Buffer.alloc((json.length+3)&~3,32);json.copy(js);
  const bin=Buffer.alloc((bytes.length+3)&~3);bytes.copy(bin);
  const h=Buffer.alloc(20),bh=Buffer.alloc(8);
  for(const [i,v] of [0x46546c67,2,js.length+bin.length+28,js.length,0x4e4f534a].entries()) h.writeUInt32LE(v,i*4);
  bh.writeUInt32LE(bin.length);bh.writeUInt32LE(0x004e4942,4);
  return Buffer.concat([h,js,bh,bin]);
}
function view(b,v){return b.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength);}
export async function decode(data) {
  const {d,bytes}=glb(data);
  const ext='EXT_meshopt_compression';
  if(!d.extensionsUsed?.includes(ext))return data;
  const {MeshoptDecoder}=lib('meshoptimizer');await MeshoptDecoder.ready;
  const arrays=[];let offset=0;
  for (const v of d.bufferViews) {
    const e=v.extensions?.[ext];
    if(e)assert(e.buffer===0&&e.count*e.byteStride===v.byteLength);
    else assert(v.buffer===0);
    const out=e?Buffer.alloc(v.byteLength):view(bytes,v);
    if(e) MeshoptDecoder.decodeGltfBuffer(out,e.count,e.byteStride,view(bytes,e),e.mode,e.filter||'NONE');
    if(e) {delete v.extensions[ext]; if(!Object.keys(v.extensions).length)delete v.extensions;}
    v.buffer=0;v.byteOffset=offset;
    const pad=Buffer.alloc((-out.length)&3);arrays.push(out,pad);offset+=out.length+pad.length;
  }
  for(const k of ['extensionsUsed','extensionsRequired'])if(d[k]){
    d[k]=d[k].filter(x=>x!==ext);if(!d[k].length)delete d[k];
  }
  d.buffers=[{byteLength:offset}];
  return encode(d,Buffer.concat(arrays));
}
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
