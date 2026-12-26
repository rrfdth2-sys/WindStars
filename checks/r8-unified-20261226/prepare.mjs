// One isolated source projection. P0-56 is the only complete private source input.
// Recheck the common P0-55 baseline, M02-48, the five query paths and the reviewed joint profile.
import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {existsSync,mkdirSync,readFileSync,writeFileSync,symlinkSync,realpathSync,readdirSync,lstatSync,copyFileSync} from 'node:fs';
import {join,resolve,dirname,sep} from 'node:path';
import {here,text,json,sha,save,sub,recovery,source,delta,baseEnv,flags,pin,checkedInput} from './inputs.mjs';
assert.equal(process.argv.length,6,'node prepare.mjs P056_SOURCE INPUTS RECOVERY NEW_WORK');
process.umask(0o077);
const [p0,inputs,rec]=process.argv.slice(2,5).map(p=>realpathSync(p));
const out=join(realpathSync(dirname(resolve(process.argv[5]))),resolve(process.argv[5]).split(sep).at(-1));
for(const p of [p0,inputs,rec])assert(!out.startsWith(p+sep));
assert(!existsSync(out));
const bytes=Object.fromEntries(Object.keys(pin.inputs).map(k=>[k,checkedInput(inputs,k)]));
const p=JSON.parse(bytes['p-source.json']),m=JSON.parse(bytes['m-source.json']);
const owner=JSON.parse(bytes['o-manifest.json']),receipt=JSON.parse(bytes['o-receipt.json']);
const touch=JSON.parse(bytes['m-touch-source.json']);
assert.equal(p.source,m.clean);assert.equal(m.inputs,p.inputs);assert.equal(p.parentCandidate,m.p55);
assert.equal(p.patch,sha(bytes['p-query56.patch']));
assert.equal(bytes['c-input-ownership.patch'],bytes['o-0.patch']);
assert.equal(bytes['u-touch-layout.patch'],bytes['o-9.patch']);
assert.equal(owner.coach.layout,touch.adapted);
assert.deepEqual(pin.versions,m.versions);assert.deepEqual(pin.recovery,m.assets);
assert.deepEqual(flags(),{...touch.allowList,VITE_WS_PRIVATE_P0_FORGE_56:'1'});
assert.equal(receipt.host.sha256,pin.before49.sha256);
recovery(rec);
const baseline=source(p0);
assert.equal(baseline.count,pin.privateSourceCount);assert.equal(baseline.sha256,pin.privateSource);
assert.equal(baseline.sha256,p.candidate);
for(const [name,v] of Object.entries(pin.versions)){
  assert.equal(json(join(p0,'node_modules',name,'package.json')).version,v,name);
  if(name!=='@napi-rs/canvas')assert.equal(json(join(p0,'package-lock.json')).packages['node_modules/'+name].version,v,name);
}
const env=baseEnv(),base=join(out,'joint'),dest=join(out,'coach'),control=join(out,'verified-control');
mkdirSync(out,{mode:0o700});
for(const [k,{path}] of Object.entries(pin.inputs))if(k.startsWith('o-')){
  assert(/^checks\/cloud-c03-[\w-]+\/[\w.-]+$/.test(path));
  const target=join(control,path);mkdirSync(dirname(target),{recursive:true});
  writeFileSync(target,bytes[k],{flag:'wx'});
}
const raw=Object.fromEntries(m.modes.coach.steps.map(({patch:k})=>[k,bytes[(k.startsWith('input-')?'c-':'m-')+k]]));
raw['query56.patch']=bytes['p-query56.patch'];
const read=(root,path)=>text(join(root,path));
const main='src/main.ts',yard='src/cartography/m02-unified-yard.local.ts';
const at=(s,start,end)=>{
  const i=s.indexOf(start),j=s.indexOf(end,i+1);
  assert(i>=0&&j>i&&s.indexOf(start,i+1)===-1,start);
  return s.slice(i,j);
};
const context=b=>b.trimEnd().split('\n').map(s=>' '+s+'\n').join('');

function copy(src,dst,files,withDeps){
  mkdirSync(dst,{mode:0o700});
  for(const k of Object.keys(files)){
    mkdirSync(dirname(join(dst,k)),{recursive:true,mode:0o700});
    writeFileSync(join(dst,k),readFileSync(join(src,k)),{mode:0o600,flag:'wx'});
  }
  if(!withDeps)return;
  const target=join(dst,'node_modules');mkdirSync(target,{mode:0o700});
  for(const name of readdirSync(join(src,'node_modules')).filter(k=>!k.startsWith('.'))){
    const dep=realpathSync(join(src,'node_modules',name));
    if(lstatSync(dep).isDirectory())symlinkSync(dep,join(target,name),'junction');
  }
}
function apply(root,k,reverse=false,original=false){
  const patch=original?raw[k]:edits[k];
  const args=['apply','--recount','--whitespace=error-all',...(k==='22-runtime.patch'?['--include=src/**']:k==='47-coach.patch'?['--include='+service]:[]),...(reverse?['--reverse']:[])];
  for(const check of [true,false]){
    const q=spawnSync('git',[...args,...(check?['--check']:[]),'-'],{input:patch,cwd:root,encoding:'utf8',env:{...env,GIT_CEILING_DIRECTORIES:out}});
    if(q.status!==0)throw Error(k+': '+q.stderr);
  }
}

copy(p0,base,baseline.files,false);assert.deepEqual(source(base),baseline);
const edits={...raw};
apply(base,'query56.patch',true);
const common=source(base);assert.equal(common.sha256,m.p55);
const queryPaths=Object.keys(delta(common,baseline));
assert.equal(queryPaths.length,5);
assert(queryPaths.every(k=>!Object.hasOwn(m.modes.coach.changes,k)));
// 15 originally abutted the two owner() calls. Keep the full P0 roster in that exact gap.
const actors=at(read(base,yard),'  if(useForge52){','  host.phys.world.updateSceneQueries();mounted=true;');
assert(actors.includes('expectVehicles53(')&&actors.includes('railActor53('));
const ready=at(read(base,main),'    if(import.meta.env.VITE_WS_PRIVATE_P0_SEALED_CELLS','    document.body.dataset.ready');
assert(ready.includes('armSealedCells(phys,canvas)')&&ready.split('\n').length===2);

const mount='   host.phys.world.updateSceneQueries();mounted=true;\n';
edits['15.patch']=sub(raw['15.patch'],mount,context(actors)+mount);
// 47 bundled a demo entry. Take ONLY the existing coach service. The host,
 // original V2 adapter, boot, world entry, save guards and service worker stay in R8.
const service='src/cartography/m02-coach-service.local.ts';
const reviewed47=raw['47-coach.patch'].split('\n').filter(s=>s.startsWith('+++ b/')).map(s=>s.slice(6));
assert.equal(reviewed47.length,8);assert(reviewed47.includes(service));

assert.deepEqual({yardRoster:sha(actors),startupArm:sha(ready)},m.context);
for(const step of m.modes.coach.steps){
  const before=source(base);
  assert.equal(sha(edits[step.patch]),step.appliedSHA256);
  apply(base,step.patch);
  assert.deepEqual(Object.keys(delta(before,source(base))),step.files);
}
const coach=source(base);
assert.equal(coach.sha256,m.modes.coach.sha256);
assert.deepEqual(delta(common,coach),m.modes.coach.changes);
apply(base,'query56.patch');
const joint=source(base);
assert.deepEqual(delta(coach,joint),delta(common,baseline));
assert.equal(joint.sha256,owner.lanes.joint.full);
const ctl=join(control,pin.inputs['o-control.mjs'].path);
const result=JSON.parse(execFileSync(process.execPath,[ctl,'apply',pin.jointProfile,base,dest],{env,encoding:'utf8'}));
assert.equal(result.src,pin.before49.src);
assert(result.orderedReplay&&result.roundTrip&&result.changed===9);
for(const k of Object.keys(joint.files)){
  if(k.startsWith('src/')||k==='vite.m02-world.config.ts')continue;
  const dst=join(dest,k);mkdirSync(dirname(dst),{recursive:true});
  copyFileSync(join(base,k),dst);
}
const target=join(dest,'node_modules');mkdirSync(target);
for(const name of readdirSync(join(p0,'node_modules')).filter(k=>!k.startsWith('.'))){
  const dep=realpathSync(join(p0,'node_modules',name));
  if(lstatSync(dep).isDirectory())symlinkSync(dep,join(target,name),'junction');
}
// M02-49 adds event handling to the post-overlay coach panel only. Verify
// the exact output in both directions before passing it to the builder.
const before=source(dest),f=pin.focus,check=JSON.parse(bytes['m-49-focus.json']);
assert.equal(before.sha256,pin.before49.sha256);assert.equal(before.count,pin.before49.files);
assert.equal(pin.stage48,f.parent);assert.equal(service,f.file);
assert.equal(before.files[service],touch.modes.coach.changes[service]);
assert.equal(before.files[service],f.before);assert.equal(f.before,check.before);assert.equal(check.after,f.after);
assert.equal(before.files[main],check.main);
for(const [k,v] of Object.entries(check.pinned))assert.equal(before.files['src/'+k],v);
const srcDigest=tree=>{
  const rows=Object.entries(tree.files).filter(([k])=>k.startsWith('src/')).map(([k,h])=>[k.slice(4),h]);
  assert.equal(rows.length,285);return sha(JSON.stringify(rows));
};
assert.equal(srcDigest(before),pin.before49.src);
edits['49-focus.patch']=bytes['m-49-focus.patch'];
const patch=edits['49-focus.patch'];
assert.equal(sha(patch),f.sha256);
assert.equal(patch.split('\n').filter(s=>s.startsWith('+')&&!s.startsWith('+++')).length,f.insertions);
assert.equal(patch.split('\n').filter(s=>s.startsWith('-')&&!s.startsWith('---')).length,0);
assert.equal(patch.split('diff --git ').length,2);
assert(patch.startsWith('diff --git a/'+service+' b/'+service+'\n'));
apply(dest,'49-focus.patch');
const post=source(dest);
assert.deepEqual(delta(before,post),{[service]:f.after});
assert.equal(srcDigest(post),pin.result.src);
apply(dest,'49-focus.patch',true);
assert.deepEqual(source(dest),before);
apply(dest,'49-focus.patch');
const final=source(dest);assert.deepEqual(final,post);
const focus={commit:pin.stage49,parent:f.parent,patch:f.sha256,file:service,before:f.before,after:f.after,
  beforeTree:before.sha256,afterTree:final.sha256,src:srcDigest(final),roundTrip:true,insertions:f.insertions};
assert.equal(final.sha256,pin.result.sha256);assert.equal(final.count,pin.result.files);
assert.deepEqual(source(p0),baseline);
const changes=delta(baseline,final);
const mainText=read(dest,main),original=read(p0,main),coachText=read(dest,service);
for(const [a,b] of [['  let startNotice =','  const previewDenied='],['  function save() {','  const points:'],['    document.body.dataset.ready','  function animate(']]){
  assert.equal(at(mainText,a,b),at(original,a,b));
}
assert(read(dest,yard).includes(actors)&&mainText.includes(ready));
assert.equal((read(dest,yard).match(/bindNativeTransferDesk\(/g)??[]).length,1);
assert.equal((mainText.match(/const held: Partial/g)??[]).length,1);
for(const k of ['src/core/u01-v2-copy.ts','src/core/save.ts','src/physics.ts','src/cartography/active.ts',...queryPaths]){
  assert.equal(final.files[k],baseline.files[k],k);
}
assert(coachText.includes('class="coach-actions"')&&coachText.includes('ui.className="m02-coach-panel"'));
assert.equal(final.files[service],f.after);
const rules=read(dest,'src/style.css').split('\n').filter(s=>s.includes('#m02-unified-yard-controls'));
assert.equal(rules.length,22);assert(rules.every(s=>s.includes('.m02-coach-panel')));
for(const k of Object.keys(changes)){
  const data=read(dest,k);
  for(const token of ['yardCoachStart','WS_PRIVATE_M02_COACH','127.0.0.1:4747','windstars.m02-coach47.','WS_PRIVATE_R20_'])assert(!data.includes(token),k+' '+token);
}
const summary={id:pin.id,manifest:sha(text(join(here,'pinned.json'))),clean:p.source,p55:common.sha256,p56:baseline.sha256,
 coach48:coach.sha256,queryPaths,joint:joint.sha256,control:result,focus,versions:pin.versions,panel:touch.panel,
 guardedSelectors:rules.length,oneInputOwner:true,unchangedPrivateInput:true,unchangedWorldBootstrap:true,
 modes:{coach:{count:final.count,sha256:final.sha256,changes}}};
save(join(out,'source.json'),summary);
console.log(JSON.stringify(summary,null,2));
