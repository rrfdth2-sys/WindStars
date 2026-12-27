// Strip spatial coordinates and object identifiers. Preserve per-bucket multiplicity and lane bits.
import {readFileSync as read} from 'node:fs';
import {resolve,join} from 'node:path';
import {deflateSync,inflateSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {save,sha,manifest} from './app.mjs';
const out=fileURLToPath(new URL('.',import.meta.url)),input=process.argv[2];
const json=p=>JSON.parse(read(p));
if(input){
 const {cells,membership,memberDigest,...rest}=json(join(resolve(input),'census.json'));
 const members=inflateSync(Buffer.from(membership,'base64'));assert.equal(sha(members),memberDigest);
 const counts=new Map();
 for(const row of JSON.parse(members))counts.set(row[5],1+(counts.get(row[5])||0));
 assert.equal(counts.size,cells.length);
 for(const [key,n] of cells)assert.equal(counts.get(key),n);
 save(join(out,'census.json'),{...rest,cells:cells.map(([,n,...bits])=>[n,...bits]),memberDigest});
 const data=read(join(resolve(input),'stacks.json'));
 save(join(out,'profile.json'),{sha256:sha(data),zlib:deflateSync(data).toString('base64')});
}
const c=json(join(out,'census.json')),prof=json(join(out,'profile.json'));
const raw=inflateSync(Buffer.from(prof.zlib,'base64'));assert.equal(sha(raw),prof.sha256);
const p=JSON.parse(raw);
assert.equal(c.meta.expected,manifest);assert.equal(c.meta.errors.length,0);
assert.equal(c.meta.settings.q,1);assert.equal(c.meta.settings.dpr,1);assert.equal(c.meta.settings.auto,false);
assert.equal(c.active,106);assert.equal(c.world,14663);assert.equal(c.unknown,0);
const zones=c.stats.ordinary,all=Object.values(c.stats).flatMap(Object.values);
const sum=(xs,k)=>xs.reduce((n,v)=>n+v[k],0);
for(const id of ['draw','tri'])assert.equal(sum(all,id),c[id]);
assert.equal(sum(Object.values(c.sizes),'nodes')+1,c.world);
for(const lane of ['mirror','main']){
 assert.equal(c.stats.m02[lane].world+zones[lane].world,c.world);
 assert.equal(c.stats.other[lane].tests,0);
}
for(const lane of Object.values(zones)){
 assert.equal(lane.unsafe,0);assert(lane.saved<=lane.rejected&&lane.saved<=lane.eligible);
}
assert.equal(c.cells.reduce((n,row)=>n+row[0],0),sum(Object.values(c.sizes),'plain'));
assert(c.cells.every(([n,...mask])=>n>=1&&mask.length===3&&mask.every(m=>m===0||m===1)));
const sites={render:[3839,28549],direct:[3839,25259],project:[3839,30297],setProgram:[3839,36434],
 getProgram:[3839,33911],world:[4,70907],frustum:[43,26320],multiply:[4,56716],shadow:[3815,563]};
const index=Object.fromEntries(Object.entries(sites).map(([k,[r,c]])=>[k,p.frames.findIndex(f=>f[0]==='three-5nz4uJXg.js'&&f[1]===r&&f[2]===c)]));
assert(Object.values(index).every(n=>n>=0));const mirror=p.frames.findIndex(f=>f[3]==='reflect');assert(mirror>=0);
const zero=()=>Object.fromEntries(Object.keys(sites).map(k=>[k,0]));
const lanes={mirror:zero(),main:zero(),total:zero()};
let count=0;
for(const [key,n] of p.stacks){
 count+=n;if(!key)continue;
 const set=new Set(key.split(',').map(Number));
 if(!set.has(index.render))continue;
 const lane=lanes[set.has(mirror)?'mirror':'main'];
 for(const [k,i] of Object.entries(index))if(set.has(i)){lane[k]+=n;lanes.total[k]+=n}
}
assert.equal(count,p.samples);assert.equal(lanes.total.render,lanes.main.render+lanes.mirror.render);
const ordinary=Object.fromEntries(['world','draw','tri','tests','rejected','eligible','broad','saved','unsafe'].map(k=>[k,sum(Object.values(zones),k)]));
const result={samples:p.samples,stacks:p.stacks.length,sites,lanes,ordinary,cells:c.cells.length,atLeastFour:c.cells.filter(x=>x[0]>=4).length};
if(input)save(join(out,'summary.json'),result);else assert.deepEqual(result,json(join(out,'summary.json')));
console.log(JSON.stringify(result));
