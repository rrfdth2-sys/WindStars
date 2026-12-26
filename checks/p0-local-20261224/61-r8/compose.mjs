// Only private copies of the five patch targets are ever edited. The two new
// components must not exist in the host. Use an empty sibling on the same fs.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync,copyFileSync,linkSync,symlinkSync,realpathSync,readdirSync,mkdirSync,existsSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {resolve,dirname,join,relative,isAbsolute} from 'node:path';
import {pathToFileURL} from 'node:url';
process.umask(0o077);
const [archive,base,physics,terrain,work]=process.argv.slice(2).map(x=>resolve(x));
assert.equal(process.argv.length,7,'node compose.mjs CHECKS57 WORK57 PLAYER58.1_PATCH TERRAIN59_PATCH NEW_WORK');
const sha=b=>createHash('sha256').update(b).digest('hex');
const locked={
  'inputs.mjs':'a2430837ec2f331132e46f5c5d8099816e08228e881c7d255349cad56bbb3262',
  'pinned.json':'c168483b2b0ac7733885117bda3f25fcf459b9ca4cbc7efa6044ce7b0dd69a30',
  'build.mjs':'d987d7b2d100d6f554705d8f38793f2c6a750e9d3e36208273c73655d66d5b91',
  'source.json':'6cdd94b3751b05acd9b89eeeee4d77bb7184479d46d0fb836fceac5af9dfb141',
  'web-coach.json':'79c5de845902ce355d674e2a62caa7b594d4c0a3246811df7e522c13a1b43d00'
};
for(const [k,h] of Object.entries(locked))assert.equal(sha(read(join(archive,k))),h,k);
const {webInventory,source,sub,delta,pin,flags,save,json,baseEnv}=await import(pathToFileURL(join(archive,'inputs.mjs')));
const host=join(base,'coach'),orig=source(host),web=webInventory(join(base,'web-coach'));
const ref=json(join(archive,'web-coach.json')),proof=json(join(archive,'source.json'));
assert.equal(orig.count,845);assert.equal(orig.sha256,'83ab8ce0e2baeba8e9354da1c91fc58e047a38ee39cafa93eb9aee9488ba7061');
assert.equal(ref.source,orig.sha256);assert.equal(ref.receipt,web.receipt);
assert.deepEqual(web.manifest,{files:97,bytes:28034021,sha256:'115666963551236a7ffcf549cc7da03f54802e892ca47fbf45fcd213817fca9a'});
assert.deepEqual(web.manifest,ref.manifest);assert.deepEqual(proof,json(join(base,'source.json')));
assert.equal(sha(read(join(archive,'web.manifest.json'))),web.manifest.sha256);
assert.deepEqual(web.files,json(join(archive,'web.manifest.json')));
const revisions=['c7732ae0147cc84b1a3a935c0deabf012fc68991','50eec4443fdb20dc5e750f44ab891354a488a820','a696c13482f9069cfb4bbad714652dc2635f2aa7'];
const patches=[
 {id:'58.1',commit:revisions[1],bytes:8757,sha256:'0d94e9dee6f09b383b88cec31c847a8987c669ac977469241797a9bcfc30a7ff',
  paths:['src/world/p0-owner53.ts','studio/forge/p0-playable-guarded.ts','src/world/sealed-cells.ts','src/world/solver-regions.ts']},
 {id:'59',commit:revisions[2],bytes:19306,sha256:'ad10450d9d25bf86e4159594b98cff59d9b4ea4ac9729145eedfa306f4af1a83',
  paths:['src/main.ts','src/world/p0-return59.ts','src/world/p0-terrain59.ts']}
];
const blobs=[read(physics),read(terrain)];
patches.forEach(({sha256,bytes,paths},i)=>{
 assert.equal(sha(blobs[i]),sha256);assert.equal(blobs[i].length,bytes);
 assert.deepEqual([...blobs[i].toString().matchAll(/^\+\+\+ b\/(.+)$/gm)].map(m=>m[1]),paths);
});
const all=patches.flatMap(p=>p.paths).sort(),root=join(work,'coach');
for(const k of patches[1].paths.slice(1))assert(!existsSync(join(host,k)));
for(const k of [archive,base]){
 const d=relative(realpathSync(k),realpathSync(dirname(work)));
 assert(d==='..'||d.startsWith('../')||isAbsolute(d),'separate working directory required');
}
assert.equal(statSync(host).dev,statSync(dirname(work)).dev,'place new work on same filesystem as 57.1 private source');
mkdirSync(work);mkdirSync(root);
let linked=0;
for(const k of Object.keys(orig.files)){
 const from=join(host,k),to=join(root,k);mkdirSync(dirname(to),{recursive:true});
 if(all.includes(k))copyFileSync(from,to);else {linkSync(from,to);linked++;}
}
assert.equal(linked,840);
const dep=join(root,'node_modules');mkdirSync(dep);
for(const name of readdirSync(join(host,'node_modules')).filter(x=>!x.startsWith('.')))
 symlinkSync(realpathSync(join(host,'node_modules',name)),join(dep,name),'dir');
for(const [name,v] of Object.entries(proof.versions))assert.equal(json(join(dep,name,'package.json')).version,v,name);
assert.deepEqual(source(root),orig);
function apply(i,reverse=false){
 const args=['apply','--whitespace=error',...(reverse?['-R']:[])];
 for(const check of [true,false]){
  const q=spawnSync('git',[...args,...(check?['--check']:[]),'-'],{input:blobs[i],cwd:root,env:baseEnv()});
  assert.equal(q.status,0,q.stderr.toString());
 }
}
function exact(paths){
 const now=source(root);
 assert.deepEqual(Object.keys(delta(orig,now)).sort(),paths.slice().sort());
 assert(Object.keys(orig.files).every(k=>now.files[k]));
 return now;
}
apply(0);const p58=exact(patches[0].paths);
assert.equal(p58.sha256,'bc7a57f7d739273a75e8987e0f77e56352bf1e166947f25d6e364172efaad3c8');
apply(1);const merged=exact(all);assert.equal(merged.count,847);
// Test each inverse separately, in both orders, then replay once for delivery.
apply(1,true);assert.deepEqual(source(root),p58);apply(0,true);assert.deepEqual(source(root),orig);
apply(1);const p59=exact(patches[1].paths);apply(0);assert.deepEqual(source(root),merged);
apply(0,true);assert.deepEqual(source(root),p59);apply(1,true);assert.deepEqual(source(root),orig);
apply(0);apply(1);assert.deepEqual(source(root),merged);assert.deepEqual(source(host),orig);
const enabled={...flags(),VITE_WS_PRIVATE_P0_FORGE_58:'1',VITE_WS_PRIVATE_P0_TERRAIN59:'1'};
assert.equal(Object.keys(enabled).length,31);
const recipe={id:'WindStars-R8-61',baseCommit:revisions[0],baseRecipe:proof.manifest,hostScripts:locked,
 baseSource:orig.sha256,baseWeb:web.manifest,patches,flags:enabled,privateBindings:pin.privateBindings,
 excluded:['VITE_WS_PRIVATE_P0_WARM59','P0-60'],versions:proof.versions,origin:pin.origin,prefix:pin.prefix,
 result:{sha256:merged.sha256,files:merged.count},expectedWebFiles:98};
save(join(work,'recipe.json'),recipe);
const record={id:recipe.id,manifest:sha(read(join(work,'recipe.json'))),original:orig.sha256,
 physicsOnly:p58.sha256,terrainOnly:p59.sha256,unchanged:linked,changed:5,added:2,deleted:0,
 roundTrip:true,bothOrders:true,originalRechecked:true,
 paths:all.map(path=>({path,before:orig.files[path]??null,after:merged.files[path]})),
 modes:{coach:{count:merged.count,sha256:merged.sha256}},focus:proof.focus};
save(join(work,'source.json'),record);
save(join(work,'source.manifest.json'),merged.files);
console.log(JSON.stringify(record,null,2));
