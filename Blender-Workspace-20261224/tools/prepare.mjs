// Offline only. Keep exact private originals separate from import intermediates.
import {createRequire} from 'node:module';
import {readFileSync,writeFileSync,mkdirSync,existsSync,copyFileSync,constants,readdirSync,statSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,dirname,join,relative} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
export const work=resolve(dirname(fileURLToPath(import.meta.url)),'..'), base=resolve(work,'..'), source=join(base,'source');
export const lib=createRequire(join(source,'package.json'));
export const hash=b=>createHash('sha256').update(b).digest('hex'), sha=p=>hash(readFileSync(p));
export const rel=p=>relative(base,p).replaceAll('\\','/');
export const save=(name,x)=>writeFileSync(join(work,name), JSON.stringify(x,null,2)+'\n');
export const json=p=>JSON.parse(readFileSync(p,'utf8'));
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
function measuredBounds(d,bytes,positions){
  const aabb=[[Infinity,Infinity,Infinity],[-Infinity,-Infinity,-Infinity]];
  for(const a of positions) {
    assert(a.type==='VEC3'&&a.componentType===5126&&!a.sparse);
    const view=d.bufferViews[a.bufferView];assert.equal(view.buffer,0);
    const offset=(view.byteOffset||0)+(a.byteOffset||0);
    for(let i=0;i<a.count;i++)for(let j=0;j<3;j++){
      const v=bytes.readFloatLE(offset+i*(view.byteStride||12)+j*4);
      assert(Number.isFinite(v));
      aabb[0][j]=Math.min(aabb[0][j],v);aabb[1][j]=Math.max(aabb[1][j],v);
    }
  }
  return aabb;
}
export function summarize(data){
  const {d,bytes}=glb(data), a=d.accessors;
  return {sha256:hash(data),bytes:data.length,asset:d.asset,extensions:d.extensionsUsed||[],
    materials:(d.materials||[]).map(m=>m.name),
    images:(d.images||[]).map(i=>({name:i.name,sha256:hash(view(bytes,d.bufferViews[i.bufferView]))})),
    nodes:d.nodes.filter(n=>n.mesh!=null).map(n=>{const prim=d.meshes[n.mesh].primitives;
      const positions=prim.map(p=>a[p.attributes.POSITION]);
      return {name:n.name,triangles:prim.reduce((s,p)=>s+a[p.indices??p.attributes.POSITION].count/3,0),vertices:positions.reduce((s,p)=>s+p.count,0),
        aabb:measuredBounds(d,bytes,positions),declaredAABB:['min','max'].map(k=>[0,1,2].map(j=>Math[k](...positions.map(v=>v[k][j])))),materials:prim.map(p=>d.materials[p.material]?.name)};}),
    joints:d.skins?.[0].joints.map(i=>d.nodes[i].name)||[],
    clips:(d.animations||[]).map(c=>({name:c.name,seconds:Math.max(...c.samplers.map(t=>a[t.input].max[0])),
      tracks:c.channels.map(t=>[d.nodes[t.target.node].name,t.target.path])}))};
}
export const pins={
 'inputs/liora.glb':'c2b450c4da6da32c73ddd0527d7e95f69133e4d8b05be9b4452778aa74aa4588',
 'preview/liora.glb':'c2b450c4da6da32c73ddd0527d7e95f69133e4d8b05be9b4452778aa74aa4588',
 'preview/scenery.glb':'b5de759d07ade14caf8d92b6ad65337afbaf355716fd659b2b14836ff75a6ed7',
 'inputs/field-habitat-v1/web/scenery.glb':'1ae7b576bf0bad72e76cbbf9d21495ce4d9c44ecb9ace35147c08908e61c63ed',
 'inputs/field-habitat-v1/districts.json':'5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4',
 'inputs/return.json':'33c3546382de0fc80de75d4b37e500555c8a88d14a4898dff21b6969fe6b0868',
 'inputs/shaft.json':'4677cfc2ae3910c69fa8c5bbf40c958051edca38982b0aa26a8a67cb614abd40',
 'inputs/flora.json':'6dfcb5e33583a30bc7e730e3010c4a9a2188f3e94e620caf76ce272f26685b5c'
};
function inventory(){
 const result={};
 for(const dir of ['inputs','preview','source']){
   for(const ent of readdirSync(join(base,dir),{recursive:false,withFileTypes:true})){
     if(ent.name==='node_modules'||ent.name==='.git'||ent.isSymbolicLink())continue;
     const path=join(ent.parentPath,ent.name);
     for(const p of ent.isFile()?[path]:readdirSync(path,{recursive:true,withFileTypes:true}).filter(e=>e.isFile()).map(e=>join(e.parentPath,e.name))){
       result[rel(p)]=sha(p);
     }
   }
 }
 for(const [p,s] of Object.entries(pins))assert.equal(result[p],s,p);
 return Object.fromEntries(Object.entries(result).sort(([a],[b])=>a<b?-1:a>b?1:0));
}
export function verify(){
 const before=json(join(work,'private/input-lock.json')),now=inventory();
 assert.deepEqual(now,before,'Source inventory changed');
 return {files:Object.keys(now).length,sha256:hash(JSON.stringify(now)),unchanged:true};
}
async function prepare(){
 for(const p of ['checks','private','originals','exports','blends','previews','logs','cache','forge']) mkdirSync(join(work,p),{recursive:true});
 const inv=inventory(), lock=join(work,'private/input-lock.json');
 if(!existsSync(lock))save('private/input-lock.json',inv);
 else assert.deepEqual(inv,json(lock),'Use another workspace for a changed build');
 const reports={};
 for(const [name,file] of Object.entries({liora:'inputs/liora.glb',scenery:'preview/scenery.glb','scenery-field':'inputs/field-habitat-v1/web/scenery.glb',pavilion:'preview/pavilion.glb','pavilion-far':'preview/pavilion-far.glb'})){
   const p=join(base,file), raw=join(work,'originals',name+'.glb'), decoded=join(work,'private',name+'.glb');
   if(!existsSync(raw))copyFileSync(p,raw,constants.COPYFILE_EXCL);
   assert.equal(sha(raw),inv[file]);
   const input=readFileSync(raw), bytes=await decode(input);
   if(!existsSync(decoded))writeFileSync(decoded,bytes,{flag:'wx'});
   assert.equal(sha(decoded),hash(bytes));
   reports[name]={...summarize(bytes),source:file,original:hash(input)};
   console.log(name,reports[name].nodes.length,'meshes',reports[name].joints.length,'joints',reports[name].clips.length,'animations',bytes.length,'B');
 }
 const A=reports.scenery,B=reports['scenery-field'];
 assert.deepEqual(A.nodes,B.nodes);
 const differences=A.images.filter((i,j)=>i.sha256!==B.images[j].sha256).map(i=>i.name);
 save('private/inputs.json',reports);save('checks/inputs.json',{schema:1,inventory:verify(),pins,sceneryDifferentImages:differences,
   originals:Object.fromEntries(Object.entries(reports).map(([n,d])=>[n,{sha256:d.original,decoded:d.sha256,meshes:d.nodes.length,triangles:d.nodes.reduce((s,i)=>s+i.triangles,0),joints:d.joints.length,clips:d.clips.length}]))});
 console.log(verify(),differences);
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
 if(process.argv.includes('--verify')) console.log(verify()); else await prepare();
}
