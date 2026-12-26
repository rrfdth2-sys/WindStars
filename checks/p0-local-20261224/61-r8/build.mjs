// Pin the original R8-57.1 verification harness and specialize its candidate
// expectations. The production tools themselves are not transformed.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync,existsSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
process.umask(0o077);
const [archive,base,work,rec]=process.argv.slice(2,6).map(x=>resolve(x)),audit=process.argv[6]==='--verify-existing';
assert.equal(process.argv.length,audit?7:6,'node build.mjs CHECKS57 WORK57 WORK REC [--verify-existing]');
const digest=b=>createHash('sha256').update(b).digest('hex'),file=n=>join(work,n);
const recipe=read(file('recipe.json'));assert.equal(digest(recipe),'0b9369acf6a113c9eb6af8ef6b114dac9061fe637d5afcd666de3b4bb8f5c1fc');
const r=JSON.parse(recipe);
for(const [k,v] of Object.entries(r.hostScripts))assert.equal(digest(read(join(archive,k))),v,k);
const url=pathToFileURL(join(archive,'inputs.mjs')).href;
const {flags,sub,json,baseEnv,source,webInventory,pin}=await import(url);
const check=()=>{
 assert.deepEqual(r.flags,{...flags(),VITE_WS_PRIVATE_P0_FORGE_58:'1',VITE_WS_PRIVATE_P0_TERRAIN59:'1'});
 const s=source(file('coach'));assert.equal(s.count,r.result.files);assert.equal(s.sha256,r.result.sha256);
 assert.deepEqual(s.files,json(file('source.manifest.json')));
 assert.equal(source(join(base,'coach')).sha256,r.baseSource);
 assert.deepEqual(webInventory(join(base,'web-coach')).manifest,r.baseWeb);
 assert.deepEqual(json(file('source.json')).focus,json(join(archive,'source.json')).focus);
};
check();
let code=read(join(archive,'build.mjs'),'utf8');
const replace=(a,b)=>code=sub(code,a,b);
replace("'./inputs.mjs'",JSON.stringify(url));
replace("assert.equal(proof.manifest,sha(text(join(here,'pinned.json'))));",
 "const profile=json(join(work,'recipe.json'));assert.equal(proof.manifest,sha(text(join(work,'recipe.json'))));assert.equal(profile.baseRecipe,sha(text(join(here,'pinned.json'))));");
replace("assert.equal(digest,pin.result.sha256)","assert.equal(digest,profile.result.sha256)");
replace('const enabled=flags(mode)','const enabled=profile.flags');
replace('Object.keys(pin.flags)','Object.keys(profile.flags)');
replace("assert.equal(w.manifest.files,97);","assert.equal(w.manifest.files,profile.expectedWebFiles);");
replace("'p0-query56',","'p0-query56','p0-terrain59',");
replace("if(audit)assert.deepEqual(w.manifest,json(join(here,'web-coach.json')).manifest);",
 "assert.equal(graph.size,26); assert(!js.includes('p0-warm59')); assert(js.includes('playerPath58'));");
replace("const result={id:pin.id","const result={id:profile.id");
const adapter=file(audit?'audit61.mjs':'run61.mjs');
writeFileSync(adapter,code,{flag:'wx'});
const q=spawnSync(process.execPath,[adapter,work,rec,...(audit?['--verify-existing']:[])],{env:baseEnv(),stdio:'inherit'});
assert.equal(q.status,0);check();
const root=file('web-coach'),b=webInventory(join(base,'web-coach')),a=webInventory(root);
assert.deepEqual(a.fixed,b.fixed);assert.deepEqual(json(root+'.receipt.json').source,json(join(base,'web-coach.receipt.json')).source);
const same=a.files.filter(x=>b.files.some(t=>x.name===t.name&&x.sha256===t.sha256));
assert(same.some(f=>f.name.endsWith('.css')));
for(const ext of ['.wasm','.glb','.ktx2','.jpg','.png'])assert.deepEqual(a.files.filter(f=>f.name.endsWith(ext)),b.files.filter(f=>f.name.endsWith(ext)));
assert.deepEqual(a.files.filter(f=>!f.name.endsWith('.js')&&f.name!=='index.html'),b.files.filter(f=>!f.name.endsWith('.js')&&f.name!=='index.html'));
const manifest=JSON.stringify(a.files);assert.equal(digest(manifest),a.manifest.sha256);
writeFileSync(file('web.manifest.json'),manifest,{flag:'wx'});
const delta={base:b.manifest,candidate:a.manifest,identicalFiles:same.length,identicalFixed:a.fixed.length,
 sameWorldSource:true,sameNonScriptAssets:true,addedOrChanged:a.files.filter(x=>!same.includes(x)).map(f=>f.name),
 removedOrChanged:b.files.filter(x=>!same.some(y=>x.name===y.name)).map(f=>f.name)};
writeFileSync(file('web-delta.json'),JSON.stringify(delta,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(delta));
