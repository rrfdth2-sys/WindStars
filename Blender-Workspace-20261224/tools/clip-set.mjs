// Produce named art-review clip sets from the original rig. Never mount a
// partial clip set as the game's complete Character, which needs every action.
import {join} from 'node:path';
import {existsSync,readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {work,json,hash,sha,glb,encode} from './prepare.mjs';
import {loadAsset} from './three-loader.mjs';
import assert from 'node:assert/strict';

const request=process.argv.slice(2),name=request.shift();
assert(typeof name==='string'&&/^[a-z][a-z0-9-]{1,34}$/.test(name));
const clips=request.flatMap(s=>s.split(','));
const spec=json(join(work,'private/catalog.json')).character;
const path=join(work,'exports/Liora_R20.game-candidate.glb');
assert.equal(sha(path),spec.exportSHA256);
const source=await loadAsset(path),originals=new Map(source.animations.map(c=>[c.name,c]));
assert.equal(originals.size,28);
assert(clips.length>=1&&clips.length<=originals.size&&clips.length===new Set(clips).size);
for(const name of clips)assert(originals.has(name),'Unknown native GLB action: '+name);
const target=join(work,'exports/clip-sets');
const dest=join(target,name+'.glb'),listing=join(target,name+'.json');
const {d,bytes}=glb(readFileSync(path));
const byName=new Map(d.animations.map(a=>[a.name,a]));
d.animations=clips.map(k=>byName.get(k));
// Keep the full authored mesh and skin. Strip unused animation accessors and
// buffer views, with no resampling, retargeting or generation.
const retained=new Set();
const key=(o,k)=>{if(Number.isInteger(o[k]))retained.add(o[k]);};
for(const mesh of d.meshes)for(const prim of mesh.primitives){
  key(prim,'indices');for(const k in prim.attributes)key(prim.attributes,k);
  for(const t of prim.targets??[])for(const k in t)key(t,k);
}
for(const skin of d.skins)key(skin,'inverseBindMatrices');
for(const c of d.animations)for(const s of c.samplers){key(s,'input');key(s,'output');}
const ids=[...retained].sort((a,b)=>a-b);
const acc=new Map(ids.map((i,k)=>[i,k]));
d.accessors=ids.map(i=>d.accessors[i]);
function relink(o,k){if(Number.isInteger(o[k])){assert(acc.has(o[k]));o[k]=acc.get(o[k]);}}
for(const mesh of d.meshes)for(const p of mesh.primitives){
  relink(p,'indices');for(const k in p.attributes)relink(p.attributes,k);
  for(const t of p.targets??[])for(const k in t)relink(t,k);
}
for(const skin of d.skins)relink(skin,'inverseBindMatrices');
for(const c of d.animations)for(const s of c.samplers){relink(s,'input');relink(s,'output');}
const targets=[...d.accessors,...d.images];
assert(targets.every(v=>Number.isInteger(v.bufferView)&&!v.sparse));
const views=[...new Set(targets.map(a=>a.bufferView))].sort((a,b)=>a-b);
let offset=0;const chunks=[];
d.bufferViews=views.map(i=>{
  const x=d.bufferViews[i];assert(x.buffer===0&&!x.extensions);
  const a=x.byteOffset??0,chunk=bytes.slice(a,a+x.byteLength),pad=Buffer.alloc((-x.byteLength)&3);
  const v={...x,byteOffset:offset};offset+=chunk.length+pad.length;chunks.push(chunk,pad);return v;
});
for(const x of targets)x.bufferView=views.indexOf(x.bufferView);
d.buffers=[{byteLength:offset}];
const out=encode(d,Buffer.concat(chunks));
mkdirSync(target,{recursive:true});
if(existsSync(dest))assert.equal(sha(dest),hash(out),'choose another set name to retain the current export');
else writeFileSync(dest,out,{flag:'wx'});
const after=await loadAsset(dest);
assert.deepEqual(after.animations.map(c=>c.name),clips);
const rig=after.scene.getObjectByName(spec.name);
assert.equal(rig.skeleton.bones.length,65);
assert.deepEqual(rig.skeleton.bones.map(b=>b.name).sort(),[...spec.rig].sort());
const actions=[];
for(const c of after.animations){
  const src=originals.get(c.name);
  assert.equal(c.duration,src.duration);assert.equal(c.tracks.length,src.tracks.length);
  for(const [i,k] of c.tracks.entries()){
    const q=src.tracks[i];
    assert.equal(k.name,q.name);assert.deepEqual(k.times,q.times);assert.deepEqual(k.values,q.values);
  }
  actions.push({name:c.name,seconds:c.duration,tracks:c.tracks.length});
}
const report={name,sourceSHA256:spec.exportSHA256,exportSHA256:sha(dest),clips:actions,bones:65,originalSamplesOnly:true,gameReplacement:false};
if(existsSync(listing))assert.deepEqual(json(listing),report);
else writeFileSync(listing,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log('CLIP SET',name,clips.join(','),report.exportSHA256);
