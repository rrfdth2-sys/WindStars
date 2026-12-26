// Prepare only in an empty private directory, never on an installed game.
// Args: clean R8, exact P0-55 checks/..../55-r8, C03 c8c6189 checkout, private recovery, new directory.
import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {existsSync,mkdirSync,readFileSync,writeFileSync,symlinkSync,realpathSync,readdirSync,lstatSync} from 'node:fs';
import {join,resolve,dirname,sep} from 'node:path';
import {here,text,json,sha,save,pinned,sub,clean,p54,p55,recovery,recoveryPins,source,delta,baseEnv,namespace,origin,p0Flags,flags} from './inputs.mjs';
assert.equal(process.argv.length,7,'node prepare.mjs R8 P55_DIR C03 RECOVERY NEW_DIR');
process.umask(0o077);
const [r8,p0,c03,rec]=process.argv.slice(2,6).map(p=>realpathSync(p));
const out=join(realpathSync(dirname(resolve(process.argv[6]))),resolve(process.argv[6]).split(sep).at(-1));
for(const p of [r8,p0,c03,rec])assert(!out.startsWith(p+sep));
assert(!existsSync(out));
const baseline=source(r8);
assert.equal(baseline.count,829);assert.equal(baseline.sha256,clean);
recovery(rec);
const ref=JSON.parse(pinned(join(p0,'source.json'),'24f169f1d5dfac5d8ab9a049f8006eb9ac191141'));
assert.equal(ref.source,clean);assert.equal(ref.parentCandidate,p54);assert.equal(ref.candidate,p55);
pinned(join(p0,'prepare.mjs'),'895850147cb84464a089ffab6832c43670395219');
pinned(join(p0,'owner55.patch'),'8c4c5882abb24bf7471df99496f192e9574728cd');
const referenceGates=JSON.parse(pinned(join(p0,'gates.json'),'eca554970ca9a823027b44ec608c659bdb18d0b6'));
assert.deepEqual(referenceGates.modes.find(r=>r.mode===55).keys.map(k=>'VITE_WS_PRIVATE_P0_'+k),p0Flags);
const c03patch=join(c03,'checks/cloud-c03-world-motion-20261224/input-ownership.patch');
const ids={
 '48-port.patch':'c0a98604c8b861df74ef0354ddcb2ea254e5e122',
 '15.patch':'b6ed4e5af27e2635fa3437853d8c90f2182a0b37',
 '22-runtime.patch':'b5d9e20b5f02356d82b72b0f7a861448ffba4255',
 '47-coach.patch':'c4e7449057d13bd3dd4fcc0859c3db664710bed8',
 '46-walk-climb.patch':'7e2b133fd4a451125d20f955a6710715abf6a15f',
 'input-ownership.patch':'7bee0a53616a2d83f978a025304ed5a3ad279fa5'
};
const raw=Object.fromEntries(Object.entries(ids).map(([k,id])=>[k,pinned(k==='input-ownership.patch'?c03patch:k==='48-port.patch'?join(here,k):join(here,'..',k),id)]));
assert.equal(sha(raw['47-coach.patch']),'ff24437e1eb865eb1b36ef783d03118748650148173b6688d2833f8ff4f640ea');
assert.equal(sha(raw['input-ownership.patch']),'41e64da709b2ce79be10354b98a6232369b3fc04022f5a99bfca516c10b0c93b');
mkdirSync(out,{mode:0o700});
const env=baseEnv();
const prior=JSON.parse(execFileSync(process.execPath,[join(p0,'prepare.mjs'),r8,join(out,'p55')],{env,encoding:'utf8'}));
assert.deepEqual(prior,ref);
const base=join(out,'p55/candidate'),initial=source(base);
assert.equal(initial.sha256,p55);assert.deepEqual(delta(baseline,initial),ref.files);
const read=(root,path)=>text(join(root,path));
const main='src/main.ts',yard='src/cartography/m02-unified-yard.local.ts';
const at=(s,start,end)=>{
  const i=s.indexOf(start),j=s.indexOf(end,i+1);
  assert(i>=0&&j>i&&s.indexOf(start,i+1)===-1,start);
  return s.slice(i,j);
};
const context=b=>b.trimEnd().split('\n').map(s=>' '+s+'\n').join('');
// 15 originally abutted the two owner() calls. Keep the full P0 roster in that exact gap.
const actors=at(read(base,yard),'  if(useForge52){','  host.phys.world.updateSceneQueries();mounted=true;');
assert(actors.includes('expectVehicles53(')&&actors.includes('railActor53('));
const ready=at(read(base,main),'    if(import.meta.env.VITE_WS_PRIVATE_P0_SEALED_CELLS','    document.body.dataset.ready');
assert(ready.includes('armSealedCells(phys,canvas)')&&ready.split('\n').length===2);
const edits={...raw};
const mount='   host.phys.world.updateSceneQueries();mounted=true;\n';
edits['15.patch']=sub(raw['15.patch'],mount,context(actors)+mount);
// 47 bundled a demo entry. Take ONLY the existing coach service. The host,
 // original V2 adapter, boot, world entry, save guards and service worker stay in R8.
const service='src/cartography/m02-coach-service.local.ts';
const reviewed47=raw['47-coach.patch'].split('\n').filter(s=>s.startsWith('+++ b/')).map(s=>s.slice(6));
assert.equal(reviewed47.length,8);assert(reviewed47.includes(service));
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
const result={host:'private full R8 / P0-55 / M02-48',clean,inputs:baseline.count,assets:recoveryPins,
 p54,p55,priorChanges:prior.changed,patchGit:ids,reviewed47,from47:[service],
 context:{yardRoster:sha(actors),startupArm:sha(ready)},modes:{},versions:{}};
for(const name of ['typescript','three','@types/three','@dimforge/rapier3d-compat','vite','esbuild','playwright','@napi-rs/canvas']){
  const v=json(join(base,'node_modules',name,'package.json')).version;
  if(name!=='@napi-rs/canvas')assert.equal(v,json(join(base,'package-lock.json')).packages['node_modules/'+name].version,name);
  result.versions[name]=v;
}
const paths={
 coach:['15.patch','22-runtime.patch','47-coach.patch','input-ownership.patch','48-port.patch'],
 sign:['46-walk-climb.patch']
};
for(const [mode,stack] of Object.entries(paths)){
  const root=join(out,mode);
  copy(base,root,initial.files,true);
  const steps=[],pre=source(root);assert.deepEqual(pre,initial);
  let before=pre;
  for(const k of stack){
    apply(root,k);
    const after=source(root),changed=delta(before,after);
    if(k==='47-coach.patch')assert.deepEqual(Object.keys(changed),[service]);
    if(k==='input-ownership.patch')assert.deepEqual(Object.keys(changed),[main]);
    if(k==='46-walk-climb.patch')assert.deepEqual(Object.keys(changed),['src/game.ts']);
    steps.push({patch:k,appliedSHA256:sha(edits[k]),files:Object.keys(changed)});before=after;
  }
  const candidate=source(root);
  if(mode==='coach'){
    assert.equal(candidate.files['src/game.ts'],baseline.files['src/game.ts']);
    assert.equal(candidate.files['src/physics.ts'],baseline.files['src/physics.ts']);
    assert(read(root,yard).includes(actors)&&read(root,main).includes(ready));
    for(const k of ['src/core/u01-v2-copy.ts','src/cartography/active.ts','src/core/save.ts','src/cartography/m02-transfer-native-fixture.ts','src/cartography/m02-transfer-desk.ts','src/cartography/m02-transfer-travel.ts','src/cartography/m02-transfer-dispatch.ts']){
      assert.equal(candidate.files[k],baseline.files[k],k);
    }
    const m=read(root,main),original=read(base,main);
    for(const [a,b] of [['  let startNotice =','  const previewDenied='],['  function save() {','  const points:'],['    document.body.dataset.ready','  function animate(']]){
      assert.equal(at(m,a,b),at(original,a,b));
    }
    assert.equal((read(root,yard).match(/bindNativeTransferDesk\(/g)??[]).length,1);
    for(const k of Object.keys(delta(initial,candidate))){
      const data=read(root,k);
      for(const forbidden of ['yardCoachStart','WS_PRIVATE_M02_COACH','127.0.0.1:4747','windstars.m02-coach47.','WS_PRIVATE_R20_'])assert(!data.includes(forbidden),k+' '+forbidden);
    }
  }else assert.equal(candidate.files['src/game.ts'],'ddd4b17d4c0b78518e0e938c71f615967133ed6ed0fa38d1da54e6684679ba40');
  const rollback=join(out,mode+'-reversed');copy(root,rollback,candidate.files,false);
  for(const k of [...stack].reverse())apply(rollback,k,true);
  assert.deepEqual(source(rollback),initial);
  result.modes[mode]={steps,count:candidate.count,sha256:candidate.sha256,changes:delta(initial,candidate),reversed:source(rollback).sha256};
}
assert.deepEqual(source(r8),baseline);assert.deepEqual(source(base),initial);
result.allowList={coach:flags('coach'),model:'private pinned input',signOnOnly:'VITE_WS_PRIVATE_M02_WALK_CLIMB'};
save(join(out,'source.json'),result);
console.log(JSON.stringify(result,null,2));
