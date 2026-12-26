// R8-61 is immutable. Apply the three-file overlay to private copies only.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write,realpathSync,linkSync,copyFileSync,mkdirSync,symlinkSync,readdirSync,statSync} from 'node:fs';
import {dirname,join,resolve,relative} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
process.umask(0o077);
const off=process.argv[6]==='--off';
assert.equal(process.argv.length,off?7:6,'node build.mjs CHECKS57 WORK61 REC NEW_WORK [--off]');
const [c57,base,rec,out]=process.argv.slice(2,6).map(x=>resolve(x));
const here=dirname(fileURLToPath(import.meta.url)),inputs=join(c57,'inputs.mjs');
const hash=x=>createHash('sha256').update(x).digest('hex');
assert.equal(hash(read(inputs)),'a2430837ec2f331132e46f5c5d8099816e08228e881c7d255349cad56bbb3262');
const {sub,baseEnv,source,delta,webInventory,json,save,text}=await import(pathToFileURL(inputs));
const original=join(base,'coach'),src=join(out,'coach');
const a=source(original),web=webInventory(join(base,'web-coach')),recipe=json(join(base,'recipe.json'));
assert.equal(hash(read(join(base,'recipe.json'))),'0b9369acf6a113c9eb6af8ef6b114dac9061fe637d5afcd666de3b4bb8f5c1fc');
assert.equal(a.count,847);assert.equal(a.sha256,'7c966296ece92e10d10aa9848f03febe1f2df0dbaa57f54c7e8a9d9c3c777d21');
assert.equal(web.manifest.sha256,'8f3adf48df6422f40712a63c67a6c534116b2094d343194d0ff261708391c78e');
assert.equal(web.receipt,'7ff58e7010d06540ec1e2c100a1f69ad85a4e293e558eb5e3a25cb5840f9f840');
for(const [f,h] of Object.entries(recipe.hostScripts))assert.equal(hash(read(join(c57,f))),h,f);
for(const path of [base,rec,c57,here]){
 const d=relative(realpathSync(path),realpathSync(dirname(out)));assert(d==='..'||d.startsWith('../'));
}
assert.equal(statSync(original).dev,statSync(dirname(out)).dev);
const paths=['src/cartography/m02-s43-carrier.ts','src/world/dock-sweep.ts','src/world/sealed-cells.ts'];
const patch=read(join(here,'s43-62.patch'));
assert.equal(hash(patch),'c2ebdc814d5e2e1a1d2ce46d7523b4f0bdcfc1aedda871c4c8e76c18cff58647');
assert.deepEqual([...patch.toString().matchAll(/^\+\+\+ b\/(.+)$/gm)].map(m=>m[1]),paths);
mkdirSync(out);mkdirSync(src);
for(const f of Object.keys(a.files)){
 const to=join(src,f);mkdirSync(dirname(to),{recursive:true});
 (paths.includes(f)?copyFileSync:linkSync)(join(original,f),to);
}
mkdirSync(join(src,'node_modules'));
for(const name of readdirSync(join(original,'node_modules')).filter(x=>!x.startsWith('.')))
 symlinkSync(realpathSync(join(original,'node_modules',name)),join(src,'node_modules',name),'dir');
for(const [k,v] of Object.entries(recipe.versions))assert.equal(json(join(src,'node_modules',k,'package.json')).version,v);
function apply(reverse=false){
 for(const check of [true,false])execFileSync('git',['apply','--whitespace=error',...(reverse?['-R']:[]),...(check?['--check']:[]),'-'],
  {cwd:src,env:baseEnv(),input:patch});
}
assert.deepEqual(source(src),a);apply();const b=source(src);
assert.equal(b.count,a.count);assert.deepEqual(Object.keys(delta(a,b)),paths);
apply(true);assert.deepEqual(source(src),a);apply();assert.deepEqual(source(src),b);
assert.deepEqual(source(original),a);
const proof=json(join(base,'source.json'));assert.equal(hash(read(join(base,'source.json'))),'b7bf32b71efd171425b7485b93a6e96fb1729dcab85f0770f286fbc885b1af7e');
const flags=off?{...recipe.flags}:{...recipe.flags,VITE_WS_PRIVATE_P0_S43_62:'1'};
assert.equal(Object.keys(flags).length,off?31:32);
const profile={...recipe,id:off?'WindStars-R8-62-off':'WindStars-R8-62',baseCommit:'0c3ab0e67c68deacfb36aff0034b7f17ab7cdd78',
 baseSource:a.sha256,baseWeb:web.manifest,patches:[{id:'62',bytes:patch.length,sha256:hash(patch),paths}],flags,
 result:{sha256:b.sha256,files:b.count}};
save(join(out,'recipe.json'),profile);
const changes={id:profile.id,original:a.sha256,manifest:hash(read(join(out,'recipe.json'))),changed:paths.length,untouched:844,
 paths:paths.map(path=>({path,before:a.files[path],after:b.files[path]})),modes:{coach:{count:b.count,sha256:b.sha256}},
 originalRechecked:true,roundTrip:true,focus:proof.focus};
save(join(out,'source.json'),changes);
console.log('Verified patch and inverse',JSON.stringify(changes.modes));
const raw=text(join(base,'run61.mjs')).replace(/file:\/\/[^"\n]+\/inputs\.mjs/,'INPUTS');
assert.equal(hash(raw),'2d081e61d87142ff782beb627c6d7c58e77a160caec8cfbb195e1168218a5bef');
let driver=sub(raw,'INPUTS',pathToFileURL(inputs).href);
driver=sub(driver,'assert.equal(w.manifest.files,profile.expectedWebFiles);',
 'const newChunk=w.files.filter(f=>/^assets\\/dock-sweep-[\\w-]+\\.js$/.test(f.name));assert(newChunk.length<=1);assert.equal(w.manifest.files,profile.expectedWebFiles+newChunk.length);');
driver=sub(driver,'assert.equal(graph.size,26);',
 'assert.equal(graph.size,26+newChunk.length);assert(newChunk.every(f=>graph.has(f.name)));assert.equal(js.split("s43-leaf-edit:").length,'+(off?1:2)+');assert(!js.includes("static60"));');
const run=join(out,'run62.mjs');write(run,driver,{flag:'wx'});
execFileSync(process.execPath,[run,out,rec],{cwd:out,env:baseEnv(),stdio:'inherit'});
const w=webInventory(join(out,'web-coach')),nonJs=x=>x.files.filter(f=>!f.name.endsWith('.js')&&f.name!=='index.html');
assert.deepEqual(nonJs(w),nonJs(web));assert.deepEqual(w.fixed,web.fixed);
assert.deepEqual(json(join(out,'web-coach.receipt.json')).source,json(join(base,'web-coach.receipt.json')).source);
assert.deepEqual(source(original),a);assert.deepEqual(source(src),b);
assert.deepEqual(webInventory(join(base,'web-coach')),web);
write(join(out,'web.manifest.json'),JSON.stringify(w.files),{flag:'wx'});
const verified={base:profile.baseCommit,patch:profile.patches[0],flag:'VITE_WS_PRIVATE_P0_S43_62',source:changes,
  control:web.manifest,candidate:w.manifest,identicalNonScript:nonJs(w).length,identicalFixed:w.fixed.length,
  identicalWorld:true,originalRecheckedAfterBuild:true,disabled:['P0-60','WARM59',...(off?['P0-62']:[])]};
save(join(out,'overlay.json'),verified);
console.log('Verified',JSON.stringify(verified.candidate));
