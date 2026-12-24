// Invoke the actual unified Web entry in a fresh isolated copy of code only.
// No browser launch, Android task, generic asset copy or shared dependency cache.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write,mkdirSync,readdirSync,
  lstatSync,realpathSync,existsSync} from 'node:fs';
import {resolve,join,dirname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {repo,inventory,inputs,save,json,sha} from '../../tests/m04-c/host.mjs';

const router='studio/forge/settlement-trial.ts',entry='tools/m02-unified-web.mjs';
const preview='tools/m02-world-preview.mjs',marker='M04C_CedarSlate';
const vanilla='488c5c3c162cd96657090a101baf728d41d45ef266e58f590739ccf6f9f77ddf';
const donor='c2b450c4da6da32c73ddd0527d7e95f69133e4d8b05be9b4452778aa74aa4588';
const fresh=['m04-c-cottages.json','m04-c-cottages.ts','m04-c-facade.ts',
  'm04-c-joinery.ts','m04-c-roof.ts'].map(p=>'studio/forge/'+p);
const basics=['index.html','package.json','tsconfig.json','vite.config.ts','vite.m02-world.config.ts',
  entry,preview,'tools/u01-rail-mount.mjs','tools/m02-shaft-pin.mjs','tools/u01-mask-offline-source.mjs',
  'tools/u01-surface-flora.mjs','tests/m02-shaft-touch.mjs',
  'checks/v01-f/e/layout.json','checks/v01-f/lots/garden-layout.json','checks/m02/ridge-tide-link.handover.json'];
const safeEnv=()=>Object.fromEntries(Object.entries(process.env).filter(([k])=>!/^(?:(?:VITE_)?WS_|M04C_SOURCE$)/i.test(k)));
const slash=s=>s.replaceAll('\\','/');
function files(dir){
  return readdirSync(dir,{recursive:true}).map(slash).sort().filter(name=>{
    const st=lstatSync(join(dir,name));assert(!st.isSymbolicLink());
    return st.isFile();
  });
}
export function runDir(tag) {
  assert(typeof tag==='string'&&/^[a-z0-9][a-z0-9-]{0,30}$/.test(tag));
  const dir=join(repo,'.m04c-local',tag);
  for(const s of [dirname(dir),dir])if(existsSync(s))
    assert.equal(realpathSync(s),s,'unexpected run path');
  return dir;
}

function prepare(base,stage,enabled) {
  const modified=read(join(repo,router),'utf8');
  const start=modified.indexOf('    if (__WS_PRIVATE_CREEK__ && __WS_PRIVATE_FACADES__ &&\n');
  const end=modified.indexOf('    const { tick, interact } = world;',start);
  assert(start>0&&end>start);
  const original=modified.slice(0,start)+modified.slice(end);
  assert.equal(sha(original),vanilla,'M04-C must be additive');
  assert.equal(sha(read(join(base,router))),base===repo?sha(modified):vanilla);
  const vite='vite.config.ts',config=read(join(repo,vite),'utf8');
  const cleanConfig=config.replace(/,\n    \/\/ M04-C needs[^]+?\n  },\n  plugins:/,' },\n  plugins:');
  const pristine='53796671fa79f0a621ff1e042763583a2082415bc75900dc112d1ac16a61829e';
  assert.equal(sha(cleanConfig),pristine,'Vite must retain the original E10-B and production settings');
  assert.equal(sha(read(join(base,vite))),base===repo?sha(config):pristine);
  assert(!existsSync(stage));
  const names=[...basics];
  for(const folder of ['src','studio/forge','studio/examples']){
    for(const name of files(join(base,folder))){
      if(!/\.(?:ts|css|mts|mjs|json)$/.test(name))continue;
      if(folder==='studio/forge'&&name.startsWith('m04-c-'))continue;
      names.push(folder+'/'+name);
    }
  }
  const digests={};
  for(const name of names.concat(enabled?fresh:[]).sort()){
    let data=name===router?Buffer.from(enabled?modified:original):read(join(fresh.includes(name)?repo:base,name));
    if(name===vite)data=Buffer.from(enabled?config:cleanConfig);
    if(name===preview){
      let s=data.toString('utf8');
      assert(s.includes('await build({configFile:'));
      // Isolate the config compiler cache from the user's node_modules.
      s=s.replace('await build({configFile:', 'await build({configLoader:"runner",cacheDir:resolve(".cache-m04c"),configFile:');
      s=s.replace('readdirSync(root,{recursive:true}).sort()',
          'readdirSync(root,{recursive:true}).map(name=>name.replaceAll("\\\\","/")).sort()');
      data=Buffer.from(s);
    }
    const to=join(stage,name);assert(to.startsWith(stage+sep));
    mkdirSync(dirname(to),{recursive:true});
    write(to,data,{flag:'wx'});
    digests[name]=sha(data);
  }
  assert.equal(digests[entry],sha(read(join(base,entry))));
  assert.equal(digests['src/main.ts'],sha(read(join(base,'src/main.ts'))));
  return {sourceDigest:sha(JSON.stringify(digests)),entry:digests[entry],main:digests['src/main.ts'],
    gateConfig:digests[vite],config:digests['vite.m02-world.config.ts'],settlement:digests[router],
    originalBuilder:sha(read(join(base,preview))),stagedBuilder:digests[preview],
    recipe:digests[fresh[0]]??null};
}

export function checkBundle(dir,label,c03) {
  assert(['stock','off','on'].includes(label));
  const web=join(dir,label),info=json(web+'.receipt.json');
  assert.equal(info.source.world,inventory['field-habitat-v1/districts.json']);
  assert.equal(info.source.shaft.pin,inventory['shaft.json']);
  assert.equal(info.source.closedReturn.sha256,inventory['return.json']);
  assert.equal(info.source.closedReturn.authorized,false);
  assert.equal(info.source.saveScope,'read-only-v2-to-u01-g-m02-unified');
  assert.equal(info.android,'NOT RUN');assert.equal(info.signing,'NOT RUN');
  if(c03)assert.equal(info.source.c03Model.sha256,donor);
  const items=files(web).map(name=>{
    const data=read(join(web,name));return {name,bytes:data.length,sha256:sha(data)};
  });
  assert.equal(sha(JSON.stringify(items)),info.result.sha256);
  const bytes=items.reduce((n,r)=>n+r.bytes,0);assert.equal(bytes,info.result.bytes);
  const chunks=items.filter(row=>row.name.endsWith('.js')&&read(join(web,row.name),'utf8').includes(marker));
  assert.equal(chunks.length,label==='on'?1:0);
  const settlement=items.filter(r=>/^assets\/settlement-trial-[\w-]+\.js$/.test(r.name));
  assert.equal(settlement.length,1);
  const hook=read(join(web,settlement[0].name),'utf8');
  assert.equal(hook.includes('M04-C HOLD'),label==='on');
  if(chunks.length)assert(hook.includes('import("./'+chunks[0].name.split('/').at(-1)+'")'));
  const resources=items.filter(r=>r.name!=='index.html'&&!r.name.startsWith('assets/'));
  return {...info.result,privateAssetFingerprint:sha(JSON.stringify(resources)),
    chunks:chunks.length,finishBytes:chunks.reduce((n,r)=>n+r.bytes,0)};
}

function build(stage,dir,label,c03){
  const env={...safeEnv(),GOMAXPROCS:'1',UV_THREADPOOL_SIZE:'1',RAYON_NUM_THREADS:'1',
    OMP_NUM_THREADS:'1',NODE_OPTIONS:'--max-old-space-size=768',
    WS_RECOVERY_SEALED_FORGE:'1',WS_M02_UNIFIED_YARD_OPTIN:'1',WS_M02_UNIFIED_YARD_DOCK_OPTIN:'1',
    WS_M02_UNIFIED_YARD_BENCH_OPTIN:'1',WS_M02_UNIFIED_YARD_SEAT_OPTIN:'1',
    WS_M02_YARD_SHAFT_CLOSED_RECEIVER_OPTIN:'1',WS_M02_YARD_SAFE_RELOAD_OPTIN:'1',
    VITE_WS_PRIVATE_FULL_PERF:'1'};
  if(c03)env.WS_PRIVATE_C03_MODEL=join(inputs,'liora.glb');
  if(label==='on')env.VITE_WS_PRIVATE_M04_C='1';
  const args=['field-habitat-v1','return.json','shaft.json','flora.json'].map(n=>join(inputs,n));
  const p=spawnSync(process.execPath,[entry,...args,join(dir,label)],{cwd:stage,env,encoding:'utf8',windowsHide:true});
  if(p.error)throw p.error;
  if(p.status!==0)console.error(p.stdout.slice(-900),p.stderr.slice(-2500));
  assert.equal(p.status,0,label+' build failed');
  const receipt=checkBundle(dir,label,c03);
  console.log(label,receipt.files,receipt.bytes,receipt.sha256);
  return receipt;
}

export function verify(dir){
  const provenance=json(join(dir,'code.json'));
  const bundles={};
  for(const label of ['stock','off','on'])bundles[label]=checkBundle(dir,label,provenance.c03);
  const {stock,off,on}=bundles;
  assert.equal(stock.sha256,off.sha256,'OFF differs from the original package');
  assert.equal(off.privateAssetFingerprint,on.privateAssetFingerprint);
  assert.notEqual(off.sha256,on.sha256);
  return {schema:'windstars.m04-c.web-build/1',lane:'M04-C',world:'windstars',layer:'L0',admission:'HOLD',
    status:'PASS_ISOLATED_UNIFIED_WEB',...provenance,bundles,deltaBytes:on.bytes-off.bytes,
    fullPerf:true,scope:'Code and Web bundle inventory only. No browser, rendering or device claim.',
    browser:'NOT RUN',screenshots:'NOT RUN',android:'NOT RUN',signing:'NOT RUN'};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const [mode,tag,target,file]=process.argv.slice(2),dir=runDir(tag);
  assert(['build','verify'].includes(mode));
  if(mode==='build'){
    assert(!existsSync(dir),'Keep previous builds and verification evidence intact');
    assert(['git','windows'].includes(target));
    const base=target==='windows'?realpathSync(resolve(process.env.M04C_WINDOWS??join(repo,'../source'))):repo;
    for(const [name,pin] of Object.entries(inventory))assert.equal(sha(read(join(inputs,name))),pin);
    const c03=read(join(base,preview),'utf8').includes('WS_PRIVATE_C03_MODEL');
    if(c03)assert.equal(sha(read(join(inputs,'liora.glb'))),donor);
    mkdirSync(dir,{recursive:true});
    const stock=join(dir,'original'),trial=join(dir,'candidate');
    const inputsSHA=inventory;
    const original=prepare(base,stock,false),candidate=prepare(base,trial,true);
    for(const key of ['main','entry','config','originalBuilder','stagedBuilder'])assert.equal(original[key],candidate[key]);
    save(join(dir,'code.json'),{target,c03,inputsSHA,original,candidate,
      instrumentation:'Only staged preview configLoader, cacheDir and Windows inventory separator normalization'});
    build(stock,dir,'stock',c03);
    build(trial,dir,'off',c03);
    build(trial,dir,'on',c03);
  }
  const report=verify(dir);assert.equal(report.target,target);
  if(mode==='build')save(join(dir,'verified.json'),report);
  if(file)save(file,report);
  console.log(report.target,report.status,report.deltaBytes,'bytes');
}
