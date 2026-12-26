// R8-62 additive overlay. All paths are private work inputs except checks57 and this checkpoint.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write,realpathSync,linkSync,copyFileSync,mkdirSync,symlinkSync,readdirSync,statSync} from 'node:fs';
import {dirname,join,resolve,relative} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
process.umask(0o077);
const off=process.argv[6]==='--off';
assert.equal(process.argv.length,off?7:6,'node build.mjs CHECKS57 WORK62 REC NEW_WORK [--off]');
const [c57,base,rec,out]=process.argv.slice(2,6).map(x=>resolve(x));
const here=dirname(fileURLToPath(import.meta.url)),inputs=join(c57,'inputs.mjs');
const hash=x=>createHash('sha256').update(x).digest('hex');
assert.equal(hash(read(inputs)),'a2430837ec2f331132e46f5c5d8099816e08228e881c7d255349cad56bbb3262');
const {baseEnv,source,delta,webInventory,json,save,text}=await import(pathToFileURL(inputs));
const original=join(base,'coach'),src=join(out,'coach');
const a=source(original),web=webInventory(join(base,'web-coach')),recipe=json(join(base,'recipe.json'));
assert.equal(hash(read(join(base,'recipe.json'))),'2f0aa16dc20943c4ccd8862c589979fdbe8be2cd687e6de44c602c2f62b66ad2');
assert.equal(a.count,847);assert.equal(a.sha256,'a65aaf3c1a03b7e15e2e14ac7092f2194235ae903b382141e3f19d849bbed931');
assert.equal(web.manifest.sha256,'6f2223615d19f01edcb743856b0f5e839c0a575d4c82ff1b991b9e7346570707');
assert.equal(web.receipt,'8782e71071619a15f73744c7984e7be01b24f1ae09da6f43b7a6faa0567a42ba');
const proof=json(join(base,'source.json'));assert.equal(hash(read(join(base,'source.json'))),'399c6ca210a5564dc672e492576649248676890ac9eb44d4d0fafc5ca3ae2880');
for(const path of [base,rec,c57,here]){
 const d=relative(realpathSync(path),realpathSync(dirname(out)));assert(d==='..'||d.startsWith('../'));
}
assert.equal(statSync(original).dev,statSync(dirname(out)).dev);
const paths=['src/world/p0-supports64.ts','src/world/p0-terrain59.ts'];
const patch=read(join(here,'supports64.patch'));
assert.equal(hash(patch),'b2f25491399dad5a40450cc1ff9439b486f86e4c4c4c75176bf47fe0a22f98d1');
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
 for(const check of [true,false])execFileSync('git',['apply','--unidiff-zero','--whitespace=error',...(reverse?['-R']:[]),...(check?['--check']:[]),'-'],
  {cwd:src,env:baseEnv(),input:patch});
}
assert.deepEqual(source(src),a);apply();const b=source(src);
assert.equal(b.count,a.count+1);assert.deepEqual(Object.keys(delta(a,b)),paths);
apply(true);assert.deepEqual(source(src),a);apply();assert.deepEqual(source(src),b);
assert.deepEqual(source(original),a);
const flags=off?{...recipe.flags}:{...recipe.flags,VITE_WS_PRIVATE_P0_SUPPORTS64:'1'};
assert.equal(Object.keys(flags).length,off?32:33);
const profile={...recipe,id:off?'WindStars-R8-64-off':'WindStars-R8-64',baseCommit:'83700d9f3a1af627b199c41f20d4fcd76aae22c1',
 baseSource:a.sha256,baseWeb:web.manifest,patches:[{id:'64',bytes:patch.length,sha256:hash(patch),paths}],flags,
 result:{sha256:b.sha256,files:b.count}};
save(join(out,'recipe.json'),profile);
const changes={id:profile.id,original:a.sha256,manifest:hash(read(join(out,'recipe.json'))),changed:1,added:1,untouched:846,
 paths:paths.map(path=>({path,before:a.files[path]??null,after:b.files[path]})),modes:{coach:{count:b.count,sha256:b.sha256}},
 originalRechecked:true,roundTrip:true,focus:proof.focus};
save(join(out,'source.json'),changes);
console.log('Verified patch and inverse',JSON.stringify(changes.modes));
const raw=text(join(base,'run62.mjs')).replace(/file:\/\/[^"\n]+\/inputs\.mjs/,'INPUTS');
assert.equal(hash(raw),'ff24677372a7aa540ddb9ffbe16b59b90983199a92e3d328f9690ec18807413a');
const run=join(out,'run64.mjs');write(run,raw.replace('INPUTS',pathToFileURL(inputs).href),{flag:'wx'});
execFileSync(process.execPath,[run,out,rec],{cwd:out,env:baseEnv(),stdio:'inherit'});
const w=webInventory(join(out,'web-coach')),nonJs=x=>x.files.filter(f=>!f.name.endsWith('.js')&&f.name!=='index.html');
assert.deepEqual(nonJs(w),nonJs(web));assert.deepEqual(w.fixed,web.fixed);
assert.deepEqual(json(join(out,'web-coach.receipt.json')).source,json(join(base,'web-coach.receipt.json')).source);
assert.deepEqual(source(original),a);assert.deepEqual(source(src),b);
assert.deepEqual(webInventory(join(base,'web-coach')),web);
const mod=w.files.find(x=>x.name.startsWith('assets/p0-terrain59-'));assert(mod);
assert.equal(text(join(out,'web-coach',mod.name)).includes('wsNormal64'),!off);
write(join(out,'web.manifest.json'),JSON.stringify(w.files),{flag:'wx'});
const verified={base:profile.baseCommit,patch:profile.patches[0],flag:'VITE_WS_PRIVATE_P0_SUPPORTS64',source:changes,
  control:web.manifest,candidate:w.manifest,identicalNonScript:nonJs(w).length,identicalFixed:w.fixed.length,
  identicalWorld:true,originalRecheckedAfterBuild:true,disabled:['P0-60','WARM59','P0-63',...(off?['P0-64']:[])]};
save(join(out,'overlay.json'),verified);
console.log('Verified',JSON.stringify(verified.candidate));
