// Private 61 input, plus the byte-locked 59 dispatch and the incremental diff here.
// Hardlink unchanged inputs only. The game tools and their asset checks run unchanged.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write,copyFileSync,linkSync,symlinkSync,realpathSync,readdirSync,mkdirSync,statSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {resolve,join,dirname,relative} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
process.umask(0o077);
const [a57,w57,a61,w61,warm,rec,out]=process.argv.slice(2,9).map(p=>resolve(p));
const off=process.argv[9]==='--off';
assert.equal(process.argv.length,off?10:9,'node build.mjs CHECKS57 WORK57 CHECKS61 WORK61 PATCH_WARM59 REC NEW_WORK [--off]');
const here=dirname(fileURLToPath(import.meta.url)),host=join(w61,'coach'),root=join(out,'coach');
const sha=b=>createHash('sha256').update(b).digest('hex'),ref='0c3ab0e67c68deacfb36aff0034b7f17ab7cdd78';
function verify(p,h){const b=read(p);assert.equal(sha(b),h,p);return b}
const build61=verify(join(a61,'build.mjs'),'500f81ec08b846b2f16b41b7e867b91a8bd3cd8d9388709085a2844df6809e4c').toString();
const old=JSON.parse(verify(join(a61,'recipe.json'),'0b9369acf6a113c9eb6af8ef6b114dac9061fe637d5afcd666de3b4bb8f5c1fc'));
for(const [k,h] of Object.entries(old.hostScripts))verify(join(a57,k),h);
const {source,webInventory,save,sub,baseEnv,json,delta,recovery}=await import(pathToFileURL(join(a57,'inputs.mjs')));
const base=source(host),web=webInventory(join(w61,'web-coach'));
assert.deepEqual(base.files,JSON.parse(verify(join(a61,'source.manifest.json'),'09c932abaf4d29777c686863acf74786e17c59e5238a9401ba32deedb4b28a0c')));
assert.equal(base.sha256,'7c966296ece92e10d10aa9848f03febe1f2df0dbaa57f54c7e8a9d9c3c777d21');
assert.equal(base.count,847);
const badge=JSON.parse(verify(join(a61,'web-coach.json'),'40beb934fa5c33c75166d27864d6c2e4c8449006db1fda57d81728b582489528'));
assert.deepEqual(badge.manifest,web.manifest);assert.equal(web.receipt,badge.receipt);
assert.equal(web.manifest.sha256,'8f3adf48df6422f40712a63c67a6c534116b2094d343194d0ff261708391c78e');
assert.deepEqual(badge.allowList,old.flags);assert.equal(Object.keys(old.flags).length,31);recovery(rec);
const pinnedThree={'build/three.module.js':'c8211c69345d2e9949dc7a8ac969380497aa0600a5a8ac6a459c8cd02dd9cb8a',
 'src/renderers/WebGLRenderer.js':'35cea4871231c3fddc3517dcd03fc876bdb8f9e73f1a77042b35e3de0498c4cd',
 'src/renderers/webgl/WebGLProgram.js':'d1ce381d6bfd7a632e708b1cd49b3332c16c5d0165a9532ab20788f6fafcc7fa',
 'src/renderers/webgl/WebGLPrograms.js':'18ecc3548865997851ee8fc1c7758aae078c572da38609205d1b6ac139c7b453'};
for(const [k,v] of Object.entries(pinnedThree))verify(join(host,'node_modules/three',k),v);
const prior=verify(warm,'f21a9bffe33ac21d274002768c4acc59f9e2a9e4508c7a065d76e7f0f106bcb0');
assert.equal(prior.length,2739);
const patch=read(join(here,'Readiness.patch'));
const paths=['src/main.ts','src/world/p0-warm59.ts'];
for(const input of [prior,patch]){
 assert.deepEqual([...input.toString().matchAll(/^diff --git a\/(\S+) b\/(\S+)$/gm)].map(m=>[m[1],m[2]]),paths.map(p=>[p,p]));
 assert.deepEqual([...input.toString().matchAll(/^\+\+\+ b\/(.+)$/gm)].map(m=>m[1]),paths);
}
assert(!base.files[paths[1]]);
const parent=realpathSync(dirname(out));
for(const p of [a57,a61,w61,w57,rec]){
 const rel=relative(realpathSync(p),parent);
 assert(rel==='..'||rel.startsWith('../'),'new sibling path required');
}
assert.equal(statSync(host).dev,statSync(parent).dev);
mkdirSync(out);mkdirSync(root);
for(const k of Object.keys(base.files)){
 const from=join(host,k),to=join(root,k);mkdirSync(dirname(to),{recursive:true});
 if(k===paths[0])copyFileSync(from,to);else linkSync(from,to);
}
const deps=join(root,'node_modules');mkdirSync(deps);
for(const d of readdirSync(join(host,'node_modules')).filter(k=>!k.startsWith('.')))
 symlinkSync(realpathSync(join(host,'node_modules',d)),join(deps,d),'dir');
for(const [k,v] of Object.entries(old.versions))assert.equal(json(join(deps,k,'package.json')).version,v);
const run=(exe,args,opts)=>{
 const p=spawnSync(exe,args,{env:baseEnv(),...opts});
 assert.equal(p.status,0,p.stderr?.toString().slice(0,2000)??'child failed');
};
function apply(input,reverse=false){
 for(const dry of [true,false])run('git',['apply','--whitespace=error',...(reverse?['-R']:[]),...(dry?['--check']:[]),'-'],{input,cwd:root});
}
assert.deepEqual(source(root),base);
apply(prior);const warmOnly=source(root);
assert.equal(warmOnly.files[paths[1]],'1bd4697a133b4aa8dd84401f6c28682a26f67a226a6674f25ac1fcfd69a62b93');
apply(patch);const final=source(root);
assert.equal(final.count,848);assert.deepEqual(Object.keys(delta(base,final)).sort(),paths);
apply(patch,true);assert.deepEqual(source(root),warmOnly);
apply(prior,true);assert.deepEqual(source(root),base);
apply(prior);apply(patch);assert.deepEqual(source(root),final);assert.deepEqual(source(host),base);
const label='WindStars-R8-61-R'+(off?'-OFF':'');
const flags={...old.flags,...(off?{}:{VITE_WS_PRIVATE_P0_WARM59:'1'})};
const recipe={...old,id:label,previous:{ref,source:base.sha256,web:web.manifest.sha256,build:sha(build61)},
 patches:[...old.patches,{id:'59-warm',commit:old.patches[1].commit,bytes:prior.length,sha256:sha(prior),paths},
 {id:'61-readiness',bytes:patch.length,sha256:sha(patch),paths}],flags,excluded:off?old.excluded:['P0-60','P0-62'],pinnedThree,
 result:{files:final.count,sha256:final.sha256},expectedWebFiles:off?98:99};
save(join(out,'recipe.json'),recipe);
const stamp=sha(read(join(out,'recipe.json')));
save(join(out,'source.json'),{id:label,manifest:stamp,original:base.sha256,warmOnly:warmOnly.sha256,
 unchanged:846,changed:1,added:1,deleted:0,roundTrip:true,originalRechecked:true,
 paths:paths.map(k=>({path:k,before:base.files[k]??null,warm:warmOnly.files[k],after:final.files[k]})),
 modes:{coach:{count:final.count,sha256:final.sha256}},focus:json(join(a61,'source.json')).focus});
save(join(out,'source.manifest.json'),final.files);
// Only specialize 61's known hash, opt-in flag and production graph expectations.
let check=sub(build61,'0b9369acf6a113c9eb6af8ef6b114dac9061fe637d5afcd666de3b4bb8f5c1fc',stamp);
if(!off){
 check=sub(check,"VITE_WS_PRIVATE_P0_TERRAIN59:'1'","VITE_WS_PRIVATE_P0_TERRAIN59:'1',VITE_WS_PRIVATE_P0_WARM59:'1'");
 check=sub(check,"'p0-query56','p0-terrain59',","'p0-query56','p0-terrain59','p0-warm59',");
 check=sub(check,"assert.equal(graph.size,26); assert(!js.includes('p0-warm59'));",
  "assert.equal(graph.size,27); assert(js.includes('p0-warm59')&&js.includes('KHR_parallel_shader_compile'));");
}
const adapter=join(out,'verify61.mjs');write(adapter,check,{flag:'wx'});
run(process.execPath,[adapter,a57,w57,out,rec],{stdio:'inherit'});
const product=webInventory(join(out,'web-coach'));
const staticOnly=m=>m.files.filter(f=>!f.name.endsWith('.js')&&f.name!=='index.html');
assert.deepEqual(staticOnly(product),staticOnly(web));
assert.deepEqual(product.fixed,web.fixed);
assert.deepEqual(json(join(out,'web-coach.receipt.json')).source,json(join(w61,'web-coach.receipt.json')).source);
const proof=json(join(out,'web-coach.json'));
assert.deepEqual(proof.allowList,flags);assert.equal(proof.id,label);
assert.deepEqual(source(host),base);assert.deepEqual(source(root),final);
assert.deepEqual(webInventory(join(w61,'web-coach')),web);
if(off)assert.deepEqual(product.manifest,web.manifest);
console.log('verified',JSON.stringify({label,stamp,web:product.manifest,source:recipe.result}));
