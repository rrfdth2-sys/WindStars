// Live native empty-stock turnout tests on private 69. Isolated source, explicit flags, no inherited Vite options.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write,mkdirSync,copyFileSync,linkSync,symlinkSync,
  readdirSync,realpathSync,statSync} from 'node:fs';
import {dirname,join,relative,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
process.umask(0o077);
const argv=process.argv.slice(2),mode=argv[4]??'off';
assert([4,5].includes(argv.length)&&['on','off','gate-only'].includes(mode),
  'node build.mjs CHECKS57 WORK69 REC NEW_SIBLING [on|off|gate-only]');
const [checks,base,rec,out]=argv.slice(0,4).map(s=>resolve(s));
const host=join(base,'coach'),src=join(out,'coach'),here=dirname(fileURLToPath(import.meta.url));
const hash=b=>createHash('sha256').update(b).digest('hex');
function pin(f,id){const b=read(f);assert.equal(hash(b),id,f);return b}
const inputs=join(checks,'inputs.mjs');
pin(inputs,'a2430837ec2f331132e46f5c5d8099816e08228e881c7d255349cad56bbb3262');
const {source,webInventory,baseEnv,save,json,delta,sub,recovery}=await import(pathToFileURL(inputs));
const ref=JSON.parse(pin(join(base,'web-coach.json'),'ae23622ce7611ec1a436abc1132e728d5fd6a3adb8af35b2127a14545d74fd29'));
const proof=JSON.parse(pin(join(base,'source.json'),'ce58f81497b1285b163c790fc5b583afcb00f4e8312d00f9b740da7e17826036'));
const recipe=JSON.parse(pin(join(base,'recipe.json'),ref.recipe));
for(const [file,sha] of Object.entries(recipe.hostScripts))pin(join(checks,file),sha);
for(const [file,sha] of Object.entries(recipe.pinnedThree))pin(join(host,'node_modules/three',file),sha);
recovery(rec);
const before=source(host),web=webInventory(join(base,'web-coach'));
assert.equal(before.count,849);assert.equal(before.sha256,ref.source);
assert.deepEqual(before.files,json(join(base,'source.manifest.json')));
assert.deepEqual(web.manifest,ref.manifest);assert.equal(web.receipt,ref.receipt);
assert.deepEqual(web.files,json(join(base,'web.manifest.json')));
assert.deepEqual(recipe.flags,ref.allowList);assert.equal(Object.keys(ref.allowList).length,34);
for(const k of ['S43_62','WARM59','TERRAIN59','FORGE_58','COACH_67'])assert.equal(ref.allowList['VITE_WS_PRIVATE_P0_'+k],'1');
const F='VITE_WS_PRIVATE_P0_OCCUPY_76',on=mode==='on',flags={...ref.allowList,...(on?{[F]:'1'}:{})};
const patch=pin(join(here,'occupancy-on-69.patch'),'fb6c9e1dd4db6d0b587b8cf86257dba850dc3c5ab68e2cf5d10941de67aced4a');
assert.equal(patch.length,5409);
const paths=["src/cartography/m02-transfer-native-fixture.ts"];
assert.deepEqual([...patch.toString().matchAll(/^diff --git a\/(\S+) b\/\1$/gm)].map(m=>m[1]),paths);
const parent=realpathSync(dirname(out));
for(const d of [base,rec,here,checks])assert(/^\.\.(?:\/|$)/.test(relative(realpathSync(d),parent)));
assert.equal(statSync(parent).dev,statSync(host).dev);
mkdirSync(out);mkdirSync(src);
for(const name of Object.keys(before.files)){
 const target=join(src,name);mkdirSync(dirname(target),{recursive:true});
 (paths.includes(name)?copyFileSync:linkSync)(join(host,name),target);
}
const deps=join(src,'node_modules');mkdirSync(deps);
for(const name of readdirSync(join(host,'node_modules')).filter(s=>!s.startsWith('.')))
 symlinkSync(realpathSync(join(host,'node_modules',name)),join(deps,name),'dir');
for(const [name,v] of Object.entries(recipe.versions))assert.equal(json(join(deps,name,'package.json')).version,v);
function apply(reverse=false){
 for(const check of [true,false])execFileSync('git',['apply','--whitespace=error-all',...(reverse?['-R']:[]),
    ...(check?['--check']:[]),'-'],{input:patch,env:baseEnv(),cwd:src});
}
assert.deepEqual(source(src),before);
apply();const strict=source(src);
assert.equal(strict.count,849);assert.equal(strict.sha256,'a286cd7c7817aaa39425ba5ac8a6ff6c1a58e2c11eb5ee54dd2e3187a69f9f8d');
assert.deepEqual(Object.keys(delta(before,strict)),paths);
apply(true);assert.deepEqual(source(src),before);
// 'off' removes the entire delta before Vite. A flag alone does not undo shared dock code.
if(mode!=='off')apply();
const final=source(src);assert.deepEqual(final,mode==='off'?before:strict);
const patchSpec={id:'76-empty-stock',baseCommit:'f9ce431b961a466cb44cfa655973a391966fcc55',paths,bytes:patch.length,sha256:hash(patch)};
const profile={...recipe,id:'WindStars-R8-76'+(on?'':'-'+mode),mode,baseCommit:'f9ce431b961a466cb44cfa655973a391966fcc55',
 baseSource:before.sha256,baseWeb:web.manifest,patches:[...recipe.patches,...(mode==='off'?[]:[patchSpec])],flags,
 excluded:[...recipe.excluded,'P0-70','P0-71','P0-72','P0-73','P0-74','P0-75',...(!on?[F]:[])],result:{files:final.count,sha256:final.sha256}};
save(join(out,'recipe.json'),profile);
save(join(out,'source.json'),{id:profile.id,manifest:hash(read(join(out,'recipe.json'))),original:before.sha256,
 modes:{coach:{count:final.count,sha256:final.sha256}},focus:proof.focus,roundTrip:true,strict:strict.sha256,
 paths:paths.map(path=>({path,before:before.files[path]??null,strict:strict.files[path],result:final.files[path]??null}))});
save(join(out,'source.manifest.json'),final.files);
const raw=read(join(base,'run69.mjs'),'utf8').replace(/file:\/\/[^"\n]+\/inputs\.mjs/,'INPUTS');
assert.equal(hash(raw),'d81c7609f3ec08417426aad8f6fa28e6802d5ad9aee8a7561334123bc25e9c77');
let code=sub(raw,'INPUTS',pathToFileURL(inputs).href);
const adapter=join(out,'run76.mjs');write(adapter,code,{flag:'wx'});
execFileSync(process.execPath,[adapter,out,rec],{cwd:out,env:baseEnv(),stdio:'inherit'});
const current=webInventory(join(out,'web-coach')),meta=json(join(out,'web-coach.json'));
assert.deepEqual(meta.allowList,flags);assert.deepEqual(meta.owners,ref.owners);
assert.deepEqual(current.fixed,web.fixed);
assert.deepEqual(json(join(out,'web-coach.receipt.json')).source,json(join(base,'web-coach.receipt.json')).source);
const scripts=current.files.filter(f=>f.name.endsWith('.js')).map(f=>read(join(out,'web-coach',f.name),'utf8')).join('\n');
assert(scripts.includes('unproved coach'));assert(!scripts.includes('__p0Trip72'));assert(!scripts.includes('Reentrant east rail integration'));assert.equal(scripts.includes('coach-cabin.'),true);
const same=current.files.filter(f=>web.files.some(g=>f.name===g.name&&f.sha256===g.sha256));
for(const {name} of same)assert(read(join(base,'web-coach',name)).equals(read(join(out,'web-coach',name))),name);
if(mode==='off'){assert.deepEqual(current,web);assert.equal(same.length,100)}
assert.deepEqual(source(src),final);assert.deepEqual(source(host),before);
assert.deepEqual(webInventory(join(base,'web-coach')),web);
write(join(out,'web.manifest.json'),JSON.stringify(current.files),{flag:'wx'});
const check={mode,baseCommit:profile.baseCommit,commit67:'fd96766c2486beccd369215e2cca68d988a8f69f',patch:hash(patch),bytes:patch.length,
 strictSHA:strict.sha256,restoredSHA:before.sha256,buildSource:final.sha256,sourceCount:final.count,
 flags:Object.keys(flags).length,on62:true,on63:true,on67:true,on72:false,on76:on,forwardAndInverse:true,sameFixed:current.fixed.length,
 sameWebBytesByName:same.length,completeRollback:mode==='off',unchangedInputs:true,manifest:current.manifest};
save(join(out,'verification.json'),check);
console.log('VERIFIED',JSON.stringify(check));
