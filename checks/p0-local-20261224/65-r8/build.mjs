// One net delta on the verified 62 tree. Only the four pre-existing targets are copied.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write,copyFileSync,linkSync,symlinkSync,mkdirSync,realpathSync,readdirSync,statSync} from 'node:fs';
import {join,resolve,dirname,relative} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
process.umask(0o077);
const args=process.argv.slice(2);
const [c57,c62,w61,w62,w63,out,rec]=args.slice(0,7).map(p=>resolve(p));
const mode=args[7]??'both';
assert(args.length>=7&&args.length<=8&&['both','only62','only63','neither'].includes(mode),
 'node build.mjs CHECKS57 CHECKS62 WORK61 WORK62 WORK61R NEW_WORK REC [both|only62|only63|neither]');
const on62=['both','only62'].includes(mode),on63=['both','only63'].includes(mode);
const here=dirname(fileURLToPath(import.meta.url)),src=join(out,'coach'),host=join(w62,'coach');
const hash=b=>createHash('sha256').update(b).digest('hex');
function pin(path,h){const b=read(path);assert.equal(hash(b),h,path);return b}
const inputs=join(c57,'inputs.mjs');
pin(inputs,'a2430837ec2f331132e46f5c5d8099816e08228e881c7d255349cad56bbb3262');
const {source,webInventory,sub,baseEnv,json,save,delta,recovery}=await import(pathToFileURL(inputs));
const check62=JSON.parse(pin(join(w62,'web-coach.json'),'e0c4f2371d38a5f4eb91472378cac90fe7bcd5870fbb0a344c51752eff116f50'));
const check63=JSON.parse(pin(join(w63,'web-coach.json'),'3f10a14c6b86f73fdeefbe8fb4972c93e48583d1c62e2ca6d9fc5b8dd9d89587'));
const check61=JSON.parse(pin(join(w61,'web-coach.json'),'40beb934fa5c33c75166d27864d6c2e4c8449006db1fda57d81728b582489528'));
const base=JSON.parse(pin(join(w62,'recipe.json'),check62.recipe));
const prep=JSON.parse(pin(join(w63,'recipe.json'),check63.recipe));
const changes=JSON.parse(pin(join(w62,'source.json'),'399c6ca210a5564dc672e492576649248676890ac9eb44d4d0fafc5ca3ae2880'));
pin(join(c62,'build.mjs'),'17a4656ba4ddec3b485142200aaa5dfa535e1dadbaf822e623f89c0aeb4bdbc2');
for(const [f,h] of Object.entries(base.hostScripts))pin(join(c57,f),h);
for(const [f,h] of Object.entries(prep.pinnedThree))pin(join(host,'node_modules/three',f),h);
recovery(rec);
const F62='VITE_WS_PRIVATE_P0_S43_62',F63='VITE_WS_PRIVATE_P0_WARM59';
assert.deepEqual(check62.allowList,{...check61.allowList,[F62]:'1'});
assert.deepEqual(check63.allowList,{...check61.allowList,[F63]:'1'});
assert.equal(Object.keys(check61.allowList).length,31);
assert.equal(base.result.sha256,'a65aaf3c1a03b7e15e2e14ac7092f2194235ae903b382141e3f19d849bbed931');
assert.equal(check62.manifest.sha256,'6f2223615d19f01edcb743856b0f5e839c0a575d4c82ff1b991b9e7346570707');
function inspect(folder,proof){
 const tree=source(join(folder,'coach')),web=webInventory(join(folder,'web-coach'));
 assert.equal(tree.sha256,proof.source);assert.deepEqual(web.manifest,proof.manifest);
 assert.equal(web.receipt,proof.receipt);assert.deepEqual(json(join(folder,'web.manifest.json')),web.files);
 return {tree,web};
}
const refs=[[w61,check61],[w62,check62],[w63,check63]];
const [a,b,c]=refs.map(pair=>inspect(...pair));
const paths62=base.patches[0].paths,paths63=['src/main.ts','src/world/p0-warm59.ts'];
assert.deepEqual(Object.keys(delta(a.tree,b.tree)),paths62);
assert.deepEqual(Object.keys(delta(a.tree,c.tree)),paths63);
assert.deepEqual([a.tree.count,b.tree.count,c.tree.count],[847,847,848]);
const p62=pin(join(c62,'s43-62.patch'),'c2ebdc814d5e2e1a1d2ce46d7523b4f0bdcfc1aedda871c4c8e76c18cff58647');
const p63=pin(join(here,'readiness-on-62.patch'),'5bb3df8ee3b7b92782507c3db5bf3814920cf25c3a31e0192360b5f8f8c22515');
assert.equal(prep.patches.at(-1).sha256,'fd6a1c3c858f3f673b5bdf6706c1b04be4f500a95dcda0fec1ffe813e24c780d');
for(const [p,paths] of [[p62,paths62],[p63,paths63]]){
 assert.deepEqual([...p.toString().matchAll(/^diff --git a\/(\S+) b\/(\S+)$/gm)].map(m=>[m[1],m[2]]),paths.map(k=>[k,k]));
 assert.deepEqual([...p.toString().matchAll(/^\+\+\+ b\/(.+)$/gm)].map(m=>m[1]),paths);
}
const parent=realpathSync(dirname(out));
for(const dir of [c57,c62,w61,w62,w63,here,rec]){
 const d=relative(realpathSync(dir),parent);assert(d==='..'||d.startsWith('../'),'use a new sibling directory');
}
assert.equal(statSync(parent).dev,statSync(host).dev);
mkdirSync(out);mkdirSync(src);
for(const name of Object.keys(b.tree.files)){
 const f=join(src,name);mkdirSync(dirname(f),{recursive:true});
 ([...paths62,...paths63].includes(name)?copyFileSync:linkSync)(join(host,name),f);
}
const deps=join(src,'node_modules');mkdirSync(deps);
for(const d of readdirSync(join(host,'node_modules')).filter(k=>!k.startsWith('.')))
 symlinkSync(realpathSync(join(host,'node_modules',d)),join(deps,d),'dir');
for(const [k,v] of Object.entries(base.versions))assert.equal(json(join(deps,k,'package.json')).version,v);
function apply(input,reverse=false){
 for(const dry of [true,false])execFileSync('git',['apply','--whitespace=error',...(reverse?['-R']:[]),...(dry?['--check']:[]),'-'],{input,cwd:src,env:baseEnv()});
}
assert.deepEqual(source(src),b.tree);
apply(p63);const final=source(src);
assert.equal(final.count,848);
assert.deepEqual(Object.keys(delta(b.tree,final)),paths63);
assert.deepEqual(Object.keys(delta(c.tree,final)),paths62);
assert.deepEqual(final.files,{...b.tree.files,...delta(a.tree,c.tree)});
assert.deepEqual(final.files,{...c.tree.files,...delta(a.tree,b.tree)});
// Run the inverse checks on the isolated targets, never in the installed host.
apply(p63,true);assert.deepEqual(source(src),b.tree);
apply(p62,true);assert.deepEqual(source(src),a.tree);
apply(p63);assert.deepEqual(source(src),c.tree);
apply(p62);assert.deepEqual(source(src),final);
const flags={...check61.allowList,...(on62?{[F62]:'1'}:{}),...(on63?{[F63]:'1'}:{})};
const profile={...base,id:'WindStars-R8-65'+(mode==='both'?'':'-'+mode),mode,
 baseCommit:'83700d9f3a1af627b199c41f20d4fcd76aae22c1',baseSource:b.tree.sha256,baseWeb:b.web.manifest,
 patches:[...base.patches,{id:'63',commit:'28d64a9ec9acc41109662c53c182246453dd0d27',upstream:prep.patches.at(-1).sha256,
  paths:paths63,bytes:p63.length,sha256:hash(p63)}],
 flags,excluded:['P0-60','legacy-59-warm','P0-64',...(!on62?[F62]:[]),...(!on63?[F63]:[])],
 pinnedThree:prep.pinnedThree,result:{files:final.count,sha256:final.sha256},expectedWebFiles:98+Number(on63)};
save(join(out,'recipe.json'),profile);
const paths=[...paths62,...paths63].sort().map(path=>({path,origin:a.tree.files[path]??null,
 physics:b.tree.files[path]??null,readiness:c.tree.files[path]??null,result:final.files[path]}));
const proof={id:profile.id,manifest:hash(read(join(out,'recipe.json'))),original:b.tree.sha256,
 modes:{coach:{count:final.count,sha256:final.sha256}},paths,roundTrip:true,focus:changes.focus};
save(join(out,'source.json'),proof);save(join(out,'source.manifest.json'),final.files);
const raw=read(join(w62,'run62.mjs'),'utf8').replace(/file:\/\/[^"\n]+\/inputs\.mjs/,'INPUTS');
assert.equal(hash(raw),'ff24677372a7aa540ddb9ffbe16b59b90983199a92e3d328f9690ec18807413a');
let code=sub(raw,'INPUTS',pathToFileURL(inputs).href);
code=sub(code,'assert(newChunk.length<=1);','assert.equal(newChunk.length,'+Number(on62)+');');
if(!on62)code=sub(code,'js.split("s43-leaf-edit:").length,2','js.split("s43-leaf-edit:").length,1');
if(on63){
 code=sub(code,"'p0-query56','p0-terrain59',","'p0-query56','p0-terrain59','p0-warm59',");
 code=sub(code,'graph.size,26+newChunk.length','graph.size,27+newChunk.length');
 code=sub(code,"assert(!js.includes('p0-warm59'));",
  "assert(js.includes('p0-warm59')&&js.includes('KHR_parallel_shader_compile')&&js.includes('shader preparation unavailable'));");
}
const adapter=join(out,'run65.mjs');write(adapter,code,{flag:'wx'});
execFileSync(process.execPath,[adapter,out,rec],{cwd:out,env:baseEnv(),stdio:'inherit'});
const current=webInventory(join(out,'web-coach')),verified=json(join(out,'web-coach.json'));
const staticOnly=w=>w.files.filter(f=>!f.name.endsWith('.js')&&f.name!=='index.html');
assert.deepEqual(current.fixed,b.web.fixed);assert.deepEqual(staticOnly(current),staticOnly(b.web));
assert.deepEqual(json(join(out,'web-coach.receipt.json')).source,json(join(w62,'web-coach.receipt.json')).source);
assert.deepEqual(verified.allowList,flags);
assert.deepEqual(source(src),final);assert.deepEqual(refs.map(pair=>inspect(...pair)),[a,b,c]);
const matched={only62:b,only63:c,neither:a}[mode];
if(matched){
 assert.deepEqual(current.files,matched.web.files);
 for(const {name} of current.files){
  const reference={only62:w62,only63:w63,neither:w61}[mode];
  assert(read(join(out,'web-coach',name)).equals(read(join(reference,'web-coach',name))),name);
 }
}
write(join(out,'web.manifest.json'),JSON.stringify(current.files),{flag:'wx'});
save(join(out,'verification.json'),{mode,source:final.sha256,files:final.count,manifest:current.manifest,
 nFlags:Object.keys(flags).length,on62,on63,graph:verified.graph,byteCompared:matched?current.files.length:0,
 sameAs:matched?.web.manifest.sha256??null,sameFixed:current.fixed.length,sameNonScript:staticOnly(current).length,
 worldIdentical:true,inputsRechecked:true,roundTrip:true,independentPaths:true});
console.log('VERIFIED',mode,JSON.stringify(current.manifest));
