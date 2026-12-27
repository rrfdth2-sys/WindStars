// Same 69 adapter, owner count, pinned Three & production inputs. New empty same-volume work only.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write,mkdirSync,linkSync,copyFileSync,renameSync,
  symlinkSync,realpathSync,readdirSync,statSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {resolve,dirname,join,relative} from 'node:path';
import {execFileSync as run} from 'node:child_process';
import {sha,manifest,launcher} from './app.mjs';
process.umask(0o077);
const args=process.argv.slice(2),mode=args[5]??'gate';
assert(['on','gate','reverse'].includes(mode)&&[5,6].includes(args.length),
  'node build.mjs CHECKS57 WORK69 REC BUNDLE69 NEW [gate|on|reverse]');
const [checks,base,rec,bundle,out]=args.slice(0,5).map(k=>resolve(k));
const dir=dirname(fileURLToPath(import.meta.url)),orig=join(base,'coach'),src=join(out,'coach');
const pin=(p,h)=>{const b=read(p);assert.equal(sha(b),h,p);return b};
const input=join(checks,'inputs.mjs');
pin(input,'a2430837ec2f331132e46f5c5d8099816e08228e881c7d255349cad56bbb3262');
const {source,delta,webInventory,baseEnv,json,save,recovery,sub}=await import(pathToFileURL(input));
const ref=JSON.parse(pin(join(base,'web-coach.json'),'ae23622ce7611ec1a436abc1132e728d5fd6a3adb8af35b2127a14545d74fd29'));
const proof=JSON.parse(pin(join(base,'source.json'),'ce58f81497b1285b163c790fc5b583afcb00f4e8312d00f9b740da7e17826036'));
const recipe=JSON.parse(pin(join(base,'recipe.json'),ref.recipe));
for(const [k,v] of Object.entries(recipe.hostScripts))pin(join(checks,k),v);
const three={...recipe.pinnedThree,'build/three.core.js':'eb077d2417f61d3e6d9264c317cabc4ea35769ed6b0ab533067292a550784c20',
  'src/core/Object3D.js':'cfed8e6018386737493550ffc71df046538d687843c0ff5a3206eaa5994b07f1',
  'src/math/Matrix4.js':'b6d429302c12005a69c88e0885e3b1fb0398eac274c3cabe78f0f6234bf19a31'};
for(const [k,v] of Object.entries(three))pin(join(orig,'node_modules/three',k),v);
recovery(rec);
const old=source(orig),web=webInventory(join(base,'web-coach'));
assert.equal(old.count,849);assert.equal(old.sha256,'87aa56313129457671257ca308a2fafa9a08ff3c3e49364aa21604533746c82f');
assert.deepEqual(old.files,json(join(base,'source.manifest.json')));assert.equal(old.sha256,proof.strict);
assert.equal(web.manifest.sha256,manifest);assert.deepEqual(web.manifest,ref.manifest);assert.equal(web.receipt,ref.receipt);
assert.deepEqual(web.files,json(join(base,'web.manifest.json')));assert.deepEqual(recipe.flags,ref.allowList);
const play=join(bundle,'play.mjs');pin(play,launcher);
const original=await import(pathToFileURL(play));
assert.deepEqual(original.validate(),web.files);assert.equal(original.expected,manifest);
assert.equal(Object.keys(recipe.flags).length,34);
const flag='VITE_WS_PRIVATE_P0_PAIR88',on=mode==='on',flags={...recipe.flags,...(on?{[flag]:'1'}:{})};
const patch=pin(join(dir,'pair-on-69.patch'),'97c73a1a007ccddf7987184e2374e2f90d39dd3c4a8d3d2dff781f78f7fdfcab');
const paths=['src/main.ts','src/sky.ts','src/world/p0-pair88.ts'];
assert.deepEqual([...patch.toString().matchAll(/^diff --git a\/(\S+) b\/\1$/gm)].map(m=>m[1]),paths);
const parent=realpathSync(dirname(out));
for(const d of [base,rec,checks,bundle,dir])assert(/^\.\.(?:\/|$)/.test(relative(realpathSync(d),parent)));
assert.equal(statSync(parent).dev,statSync(orig).dev);
mkdirSync(out);mkdirSync(src);
for(const name of Object.keys(old.files)){
 const target=join(src,name);mkdirSync(dirname(target),{recursive:true});
 (paths.includes(name)?copyFileSync:linkSync)(join(orig,name),target);
}
const deps=join(src,'node_modules');mkdirSync(deps);
for(const name of readdirSync(join(orig,'node_modules')).filter(k=>!k.startsWith('.')))
 symlinkSync(realpathSync(join(orig,'node_modules',name)),join(deps,name),'dir');
for(const [k,v] of Object.entries(recipe.versions))assert.equal(json(join(deps,k,'package.json')).version,v);
function apply(reverse=false){
 for(const check of [true,false])run('git',['apply','--whitespace=error-all',...(reverse?['-R']:[]),...(check?['--check']:[]),'-'],
    {cwd:src,env:baseEnv(),input:patch});
}
assert.deepEqual(source(src),old);
apply();const changed=source(src);assert.equal(changed.count,850);
assert.deepEqual(Object.keys(delta(old,changed)),paths);
apply(true);assert.deepEqual(source(src),old);
if(mode!=='reverse')apply();
const result=source(src);
assert.deepEqual(result,mode==='reverse'?old:changed);
const baseCommit='f9ce431b961a466cb44cfa655973a391966fcc55';
const spec={id:'88',sha256:sha(patch),bytes:patch.length,paths};
const profile={...recipe,mode,baseCommit,id:'WindStars-R8-88-'+mode,baseSource:old.sha256,baseWeb:web.manifest,
  patches:mode==='reverse'?recipe.patches:[...recipe.patches,spec],flags,result:{files:result.count,sha256:result.sha256}};
save(join(out,'recipe.json'),profile);
save(join(out,'source.json'),{id:profile.id,manifest:sha(read(join(out,'recipe.json'))),original:old.sha256,
 modes:{coach:{count:result.count,sha256:result.sha256}},focus:proof.focus,roundTrip:true,strict:changed.sha256,
 paths:paths.map(path=>({path,before:old.files[path]??null,result:result.files[path]??null}))});
save(join(out,'source.manifest.json'),result.files);
const raw=read(join(base,'run69.mjs'),'utf8').replace(/file:\/\/[^"\n]+\/inputs\.mjs/,'INPUTS');
assert.equal(sha(raw),'d81c7609f3ec08417426aad8f6fa28e6802d5ad9aee8a7561334123bc25e9c77');
const script=join(out,'run.mjs');write(script,sub(raw,'INPUTS',pathToFileURL(input).href),{flag:'wx'});
run(process.execPath,[script,out,rec],{cwd:out,env:baseEnv(),stdio:'inherit'});
const dest=join(out,'web-coach'),built=webInventory(dest),meta=json(dest+'.json');
assert.deepEqual(meta.allowList,flags);assert.deepEqual(meta.owners,ref.owners);
assert.deepEqual(web.fixed,built.fixed);
assert.deepEqual(json(dest+'.receipt.json').source,json(join(base,'web-coach.receipt.json')).source);
const code=built.files.filter(f=>f.name.endsWith('.js')).map(f=>read(join(dest,f.name),'utf8')).join('\n');
assert.equal(code.includes('Reflect.deleteProperty(')&&code.includes(',"updateMatrixWorld")'),on);
const same=built.files.filter(f=>web.files.some(g=>f.name===g.name&&f.sha256===g.sha256));
if(mode==='reverse')assert.deepEqual(built,web);
for(const f of same){
 const file=join(dest,f.name),a=join(base,'web-coach',f.name);
 assert(read(file).equals(read(a)));
 // Replace only our newly generated duplicate with a read-only shared inode.
 if(statSync(file).ino!==statSync(a).ino){linkSync(a,file+'.dedup');renameSync(file+'.dedup',file)}
}
assert.deepEqual(source(src),result);assert.deepEqual(source(orig),old);
assert.deepEqual(webInventory(dest),built);assert.deepEqual(webInventory(join(base,'web-coach')),web);
const verify={mode,baseCommit,patch:spec,source:result.sha256,count:result.count,changed:delta(old,changed),
  original:old.sha256,reverted:old.count,recipe:ref.recipe,flags:Object.keys(flags).length,extra:on?flag:null,
  owners:meta.owners,graph:meta.graph,typecheck:meta.typecheck,scope:meta.scope,rejected:meta.entry.refusedBeforeRead,
  dependencies:recipe.versions,three,recovery:true,originalWeb:web.manifest,manifest:built.manifest,
  receipt:built.receipt,fixed:built.fixed.length,sameByName:same.length,unmodifiedInputs:true};
if(on){
 // Dedicated launcher profile, only the expected web hash differs. Never invoke this copy without test.directory.
 const root=join(out,'play');mkdirSync(root);
 for(const [from,to] of [[dest,'web'],[join(bundle,'runtime'),'runtime']]){
   for(const f of original.inventory(from)){
     const toFile=join(root,to,f.name);mkdirSync(dirname(toFile),{recursive:true});linkSync(join(from,f.name),toFile);
   }
 }
 const file=join(root,'play.mjs');write(file,sub(read(play,'utf8'),manifest,built.manifest.sha256),{flag:'wx'});
 const app=await import(pathToFileURL(file));assert.deepEqual(app.validate(),built.files);
 assert.equal(app.entry,original.entry);assert.deepEqual(app.inventory(join(root,'runtime')),original.inventory(join(bundle,'runtime')));
 verify.launcher=sha(read(file));verify.runtime=app.inventory(join(root,'runtime')).length;
}
assert.deepEqual(original.validate(),web.files);
save(join(out,'proof.json'),verify);
console.log('Verified',mode,result.sha256,built.manifest.sha256,same.length);
