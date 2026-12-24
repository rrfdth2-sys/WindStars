// One unified production build at a time. No browser, server or Android.
// All artifacts and original builder receipts stay in this candidate's private directory.
import {spawnSync} from 'node:child_process';
import {existsSync,readFileSync as read,writeFileSync as write,mkdirSync,readdirSync,
  lstatSync,realpathSync} from 'node:fs';
import {resolve,join,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {pin,sha} from './m03-creekwind-host.local.mjs';

const input=resolve(process.env.M03_INPUTS??'../../inputs');
const builder='tools/m02-unified-web.mjs',world='tools/m02-world-preview.mjs';
const flags=['VITE_WS_PRIVATE_M03_JADE_LINK','VITE_WS_PRIVATE_M03_MIRROR_NORTH','VITE_WS_PRIVATE_M03_CREEKWIND_FORK'];
const labels={default:[],off:['0','0','0'],jade:['1'],all:['1','1','1']};
const markers=['m03.mirror-north.moon-arc','m03.creekwind.cliff-fork'];
const root=resolve('checks/m03-jade-link');
export function runDir(tag){
  assert(/^[a-z0-9][a-z0-9-]{0,30}$/.test(tag??''),'use a fresh short run label');
  const dir=join(root,'private',tag);
  for(const p of [resolve('checks'),root,join(root,'private'),dir])if(existsSync(p))
    assert(realpathSync(p)===p&&!lstatSync(p).isSymbolicLink(),'unexpected redirect');
  assert(dir.startsWith(process.cwd()+sep+'checks'+sep));
  return dir;
}
function prep(){
  const files={};
  for(const [name,value] of Object.entries(pin))assert.equal(sha(read(join(input,name))),value);
  for(const p of [builder,world,'src/main.ts','src/cartography/m03-mirror-north.local.ts',
    'src/cartography/m03-creekwind-fork.local.ts','src/cartography/m03-jade-link.local.ts',
    'tests/m03-jade-link-build.local.mjs',
    'tests/m03-creekwind-host.local.mjs','vite.m02-world.config.ts','package-lock.json'])files[p]=sha(read(p));
  const code=read(world,'utf8'),host=read('src/main.ts','utf8');
  assert(code.includes('WS_M03_CREEKWIND_CHECK')&&code.includes('configLoader:"runner"'));
  for(const key of flags)assert(host.includes(key));
  const c03=code.includes('WS_PRIVATE_C03_MODEL'),observer=host.includes('c03ReadOnly');
  assert.equal(observer,c03);
  if(c03)assert.equal(sha(read(join(input,'liora.glb'))),
    'c2b450c4da6da32c73ddd0527d7e95f69133e4d8b05be9b4452778aa74aa4588');
  const variant=c03?'windows':'public';
  const baseline=read(process.env.M03_JADE_PREVIOUS??'checks/m03-mirror-north/build.'+variant+'.json');
  const baseSHA256=sha(baseline);
  assert.equal(baseSHA256,c03?'acce1b2b70cc3c9cb720a7582ca6e5d1486e22e009479ce07c2a77040d0a341c':
    '11c3c8f085a328ede1a97d072586ff6523375ef2c0fcb0ce582cd87cb0abae49');
  return {files,c03,observer,variant,baseSHA256,pair:JSON.parse(baseline).runs};
}
export function verify(dir,label){
  assert(Object.hasOwn(labels,label));
  const web=join(dir,label),raw=read(web+'.receipt.json'),r=JSON.parse(raw);
  assert.equal(r.source.world,pin['field-habitat-v1/districts.json']);
  assert.equal(r.source.shaft.pin,pin['shaft.json']);
  assert.equal(r.source.closedReturn.sha256,pin['return.json']);
  assert.equal(r.source.closedReturn.authorized,false);
  assert.equal(r.android,'NOT RUN');assert.equal(r.signing,'NOT RUN');
  const inventory=readdirSync(web,{recursive:true}).map(s=>s.replaceAll('\\','/')).sort().flatMap(name=>{
    const p=join(web,name),s=lstatSync(p);assert(!s.isSymbolicLink());
    return s.isFile()?[{name,bytes:s.size,sha256:sha(read(p))}]:[];
  });
  const bytes=inventory.reduce((total,x)=>total+x.bytes,0);
  assert.deepEqual(r.result,{files:inventory.length,bytes,sha256:sha(JSON.stringify(inventory))});
  const js=inventory.filter(({name})=>name.endsWith('.js'));
  const [north,fork]=markers.map((m,i)=>{
    const hits=js.filter(c=>read(join(web,c.name),'utf8').includes(m));
    assert.equal(hits.length,labels[label][i+1]==='1'?1:0,label+' '+m);
    return hits[0]??null;
  });
  const hits=js.filter(c=>/m03-jade-link\.local-/.test(c.name));
  assert.equal(hits.length,labels[label][0]==='1'?1:0,label+' caption chunk');
  if(hits.length)assert(read(join(web,hits[0].name),'utf8').includes('141.03000,8.62000,203.62000'));
  const external=inventory.filter(({name})=>name!=='index.html'&&!name.startsWith('assets/'));
  return {...r.result,privateAssetFingerprint:sha(JSON.stringify(external)),north,fork,jade:hits[0]??null,
    originalReceiptSHA256:sha(raw),closedReturnAuthorized:r.source.closedReturn.authorized};
}
function build(dir,label,info){
  const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>!(/^(?:VITE_)?WS_/i.test(k))));
  Object.assign(env,{GOMAXPROCS:'1',UV_THREADPOOL_SIZE:'1',RAYON_NUM_THREADS:'1',
    WS_M03_CREEKWIND_CHECK:'1',WS_RECOVERY_SEALED_FORGE:'1',WS_M02_UNIFIED_YARD_OPTIN:'1',
    WS_M02_UNIFIED_YARD_DOCK_OPTIN:'1',WS_M02_UNIFIED_YARD_BENCH_OPTIN:'1',
    WS_M02_UNIFIED_YARD_SEAT_OPTIN:'1',WS_M02_YARD_SHAFT_CLOSED_RECEIVER_OPTIN:'1',
    WS_M02_YARD_SAFE_RELOAD_OPTIN:'1',VITE_WS_PRIVATE_FULL_PERF:'1'});
  if(info.c03)env.WS_PRIVATE_C03_MODEL=join(input,'liora.glb');
  if(info.observer)env.VITE_WS_PRIVATE_C03_OBSERVER='1';
  labels[label].forEach((v,i)=>{if(v!==undefined)env[flags[i]]=v});
  const args=['field-habitat-v1','return.json','shaft.json','flora.json'].map(n=>join(input,n));
  const run=spawnSync(process.execPath,[builder,...args,join(dir,label)],
    {env,windowsHide:true,encoding:'utf8',maxBuffer:4*1024*1024});
  if(run.error)throw run.error;
  if(run.status!==0)console.error(run.stderr.slice(-1200));
  assert.equal(run.status,0,label+' build failed');
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const [mode,tag,target]=process.argv.slice(2);
  assert(['--preflight','--build','--verify'].includes(mode));
  const {pair,...info}=prep();
  if(mode==='--preflight')console.log('PREFLIGHT',info.variant,info.baseSHA256);
  else{
    const dir=runDir(tag),runs={};
    if(mode==='--build'){
      assert(!existsSync(dir),'keep previous results');
      mkdirSync(dir,{recursive:true});
    }
    for(const label of Object.keys(labels)){
      if(mode==='--build')build(dir,label,info);
      const row=runs[label]=verify(dir,label);
      console.log(info.variant,label,row.bytes,row.sha256);
      assert.equal(row.privateAssetFingerprint,pair.off.privateAssetFingerprint);
      if(!row.jade)assert.equal(row.sha256,pair.off.sha256,label+' must match the previous default');
    }
    assert.equal(runs.default.sha256,runs.off.sha256);
    assert.equal(runs.jade.jade.bytes,runs.all.jade.bytes);
    for(const kind of ['north','fork'])assert.equal(runs.all[kind].bytes,pair.both[kind].bytes);
    const deltaBytes={single:runs.jade.bytes-runs.off.bytes,overBoth:runs.all.bytes-pair.both.bytes};
    for(const n of Object.values(deltaBytes))assert(n>0&&n<6000);
    const result={status:'PASS_JADE_LINK_BUILD_MATRIX',base:'347d4f6f47f0ca8f68655448a787c5671a1111e6',
      ...info,node:process.version,pin,runs,deltaBytes,scope:'Serial unified production build; full inventory before and after',
      browser:'NOT RUN',device:'NOT RUN',signing:'NOT RUN',android:'NOT RUN'};
    const json=JSON.stringify(result,null,2)+'\n';
    if(mode==='--build')write(join(dir,'matrix.json'),json,{flag:'wx'});
    else assert.equal(read(join(dir,'matrix.json'),'utf8'),json);
    if(target)write(target,json,{flag:'wx'});
    console.log(result.status,deltaBytes);
  }
}
