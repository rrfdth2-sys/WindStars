// Reversible overlay. Only the three changed host files are copied. All other inputs are read-only.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write,mkdirSync,copyFileSync,linkSync,symlinkSync,
 realpathSync,readdirSync,statSync} from 'node:fs';
import {join,resolve,dirname,relative} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
process.umask(0o077);
const [check,work,rec,out]=process.argv.slice(2,6).map(p=>resolve(p));
const mode=process.argv[6];
assert(process.argv.length===7&&['on','off','reverse'].includes(mode),
 'node build.mjs CHECKS57 WORK65 REC NEW_SIBLING on|off|reverse');
const here=dirname(fileURLToPath(import.meta.url)),host=join(work,'coach'),src=join(out,'coach');
const hash=x=>createHash('sha256').update(x).digest('hex');
function pin(f,h){const b=read(f);assert.equal(hash(b),h,f);return b}
const input=join(check,'inputs.mjs');
pin(input,'a2430837ec2f331132e46f5c5d8099816e08228e881c7d255349cad56bbb3262');
const {source,webInventory,json,baseEnv,save,delta,recovery}=await import(pathToFileURL(input));
const proof=JSON.parse(pin(join(work,'web-coach.json'),'59144785d92d76d78396da7a18f758f4f3d9efb8a8c4f52f2e462154e9b53b19'));
const base=JSON.parse(pin(join(work,'recipe.json'),proof.recipe));
const old=JSON.parse(pin(join(work,'source.json'),'63409284b9c5c4eb9f2bd327d7cca761a03acbf92b36f45b20e9c233fa0c4035'));
const normalized=read(join(work,'run65.mjs'),'utf8').replace(/file:\/\/[^"\n]+\/inputs\.mjs/,'INPUTS');
assert.equal(hash(normalized),'d81c7609f3ec08417426aad8f6fa28e6802d5ad9aee8a7561334123bc25e9c77');
for(const [name,h] of Object.entries(base.hostScripts))pin(join(check,name),h);
for(const [name,h] of Object.entries(base.pinnedThree))pin(join(host,'node_modules/three',name),h);
const tree=source(host),web=webInventory(join(work,'web-coach'));
assert.equal(tree.sha256,proof.source);assert.equal(tree.count,848);
assert.deepEqual(web.manifest,proof.manifest);assert.equal(web.receipt,proof.receipt);
assert.deepEqual(web.files,json(join(work,'web.manifest.json')));
assert.deepEqual(base.flags,proof.allowList);assert.equal(Object.keys(base.flags).length,33);
recovery(rec);
const names=['src/world/p0-owner53.ts','src/world/sealed-cells.ts','studio/forge/grid71.ts','studio/forge/grid71.worker.ts','studio/forge/p0-playable-guarded.ts'];
const patch=pin(join(here,'grid71.patch'),'028b26a44d31083a6ace75fbcd01c80421452ab8bf4681635411b912a7f99969');
assert.deepEqual([...patch.toString().matchAll(/^diff --git a\/(\S+) b\/(\S+)$/gm)].map(m=>m.slice(1)),names.map(n=>[n,n]));
const parent=realpathSync(dirname(out));
for(const d of [work,rec,check,here]){
 const rel=relative(realpathSync(d),parent);
 assert(rel==='..'||rel.startsWith('../'),'new sibling outside all inputs required');
}
assert.equal(statSync(parent).dev,statSync(host).dev);
mkdirSync(out);mkdirSync(src);
for(const name of Object.keys(tree.files)){
 const p=join(src,name);mkdirSync(dirname(p),{recursive:true});
 (names.includes(name)?copyFileSync:linkSync)(join(host,name),p);
}
const deps=join(src,'node_modules');mkdirSync(deps);
for(const k of readdirSync(join(host,'node_modules')).filter(k=>!k.startsWith('.')))
 symlinkSync(realpathSync(join(host,'node_modules',k)),join(deps,k),'dir');
for(const [k,v] of Object.entries(base.versions))assert.equal(json(join(deps,k,'package.json')).version,v);
function apply(reverse=false){
 for(const dry of [true,false])execFileSync('git',['apply','--whitespace=error',...(reverse?['-R']:[]),...(dry?['--check']:[]),'-'],
   {cwd:src,input:patch,env:baseEnv()});
}
assert.deepEqual(source(src),tree);apply();const changed=source(src);
assert.deepEqual(Object.keys(delta(tree,changed)),names);assert.equal(changed.count,tree.count+2);
apply(true);assert.deepEqual(source(src),tree);
if(mode!=='reverse')apply();
const final=source(src);assert.deepEqual(final,mode==='reverse'?tree:changed);
const flags={...base.flags};if(mode==='on')flags.VITE_WS_PRIVATE_P0_GRID71='1';assert.deepEqual(base.patches.map(p=>p.id),['62','63']);
const profile={...base,id:'WindStars-R8-71-'+mode,mode,baseCommit:'3196df181c9a7b7fb4c4e5f3a46300c5d47aafe6',
 baseSource:tree.sha256,baseWeb:web.manifest,flags,expectedWebFiles:base.expectedWebFiles+(mode==='reverse'?0:1),patches:[...base.patches,...(mode==='reverse'?[]:[
  {id:'71',paths:names,bytes:patch.length,sha256:hash(patch)}])],result:{files:final.count,sha256:final.sha256}};
save(join(out,'recipe.json'),profile);
const paths=names.map(path=>({path,base:tree.files[path],result:final.files[path]}));
save(join(out,'source.json'),{id:profile.id,manifest:hash(read(join(out,'recipe.json'))),original:tree.sha256,
 modes:{coach:{count:final.count,sha256:final.sha256}},paths,roundTrip:true,focus:old.focus});
save(join(out,'source.manifest.json'),final.files);
const runner=join(out,'run71.mjs');
write(runner,normalized.replace('INPUTS',pathToFileURL(input).href),{flag:'wx'});
execFileSync(process.execPath,[runner,out,rec],{cwd:out,env:baseEnv(),stdio:'inherit'});
const next=webInventory(join(out,'web-coach')),check71=json(join(out,'web-coach.json'));
assert.deepEqual(check71.allowList,flags);assert.deepEqual(next.fixed,web.fixed);
const assets=w=>w.files.filter(f=>!f.name.endsWith('.js')&&f.name!=='index.html');
assert.deepEqual(assets(next),assets(web));
assert.deepEqual(json(join(out,'web-coach.receipt.json')).source,json(join(work,'web-coach.receipt.json')).source);
assert.deepEqual(source(host),tree);assert.deepEqual(source(src),final);
assert.deepEqual(webInventory(join(work,'web-coach')),web);
const all=next.files.filter(f=>f.name.endsWith('.js')).map(f=>read(join(out,'web-coach',f.name),'utf8')).join('\n');
const workers=next.files.filter(f=>/^assets\/grid71.worker-[\w-]+\.js$/.test(f.name));
assert.equal(workers.length,mode==='reverse'?0:1);
assert.equal(all.includes('__p0Worker71'),mode==='on');
assert.equal(all.includes('forge-grid-71'),mode==='on');
assert(!all.includes('parkedStep66')&&!all.includes('extra70'));
assert.equal(next.manifest.sha256===web.manifest.sha256,mode==='reverse');assert.equal(next.files.length,100+workers.length);
if(mode==='reverse'){
 assert.deepEqual(next.files,web.files);
 for(const {name} of next.files)assert(read(join(out,'web-coach',name)).equals(read(join(work,'web-coach',name))));
}
write(join(out,'web.manifest.json'),JSON.stringify(next.files),{flag:'wx'});
save(join(out,'verification.json'),{mode,baseCommit:profile.baseCommit,baseSource:tree.sha256,baseWeb:web.manifest,
 patch:hash(patch),changes:paths,flags:Object.keys(flags).length,source:final.sha256,web:next.manifest,
 roundTrip:true,workers,identicalWeb:next.manifest.sha256===web.manifest.sha256,identicalFixed:next.fixed.length,
 identicalNonScript:assets(next).length,worldSourceIdentical:true,graph:check71.graph,typecheck:check71.typecheck,
 scope:check71.scope,guarded:check71.entry.refusedBeforeRead,hostInputsRechecked:true});
console.log('VERIFIED',mode,JSON.stringify(next.manifest));
