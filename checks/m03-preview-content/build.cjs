// Compare a default-absent gate and an explicit opt-in to the original cabin Web inventory.
const assert=require('node:assert/strict'),{spawnSync}=require('node:child_process');
const {readFileSync:read,writeFileSync:write,existsSync:exists,readdirSync,lstatSync,realpathSync}=require('node:fs');
const {resolve,join}=require('node:path'),hash=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const [tag]=process.argv.slice(2);
assert(/^[a-z][a-z0-9-]{0,22}$/.test(tag||''));
const run=join(__dirname,'private',tag),cwd=join(run,'host'),input=resolve('../../inputs');
const base=resolve('../M02-Train-UX/evidence/web-stable-eye'),entry='tools/m02-unified-web.mjs';
assert.equal(realpathSync(cwd),cwd);
const json=p=>JSON.parse(read(p)),before=json(join(__dirname,'before.json')),replay=json(join(run,'replay.json'));
for(const [p,expect] of Object.entries({...before.cabin.select,...replay.cabin.installed})){
  if(p.startsWith('tests/')||p.startsWith('checks/')||!expect)continue;
  assert.equal(hash(read(join(cwd,p))),expect,p);
}
const flags=['VITE_WS_PRIVATE_M03_CREEKWIND_FORK','VITE_WS_PRIVATE_M03_MIRROR_NORTH',
  'VITE_WS_PRIVATE_M03_JADE_LINK','VITE_WS_PRIVATE_M04_C'];
const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>!/^(?:VITE_)?WS_/i.test(k)));
Object.assign(env,{GOMAXPROCS:'1',RAYON_NUM_THREADS:'1',UV_THREADPOOL_SIZE:'1',OMP_NUM_THREADS:'1',
  WS_PRIVATE_C03_MODEL:join(input,'liora.glb'),VITE_WS_PRIVATE_FULL_PERF:'1',
  WS_RECOVERY_SEALED_FORGE:'1',WS_M02_UNIFIED_YARD_OPTIN:'1',WS_M02_UNIFIED_YARD_DOCK_OPTIN:'1',
  WS_M02_UNIFIED_YARD_BENCH_OPTIN:'1',WS_M02_UNIFIED_YARD_SEAT_OPTIN:'1',
  WS_M02_YARD_SHAFT_CLOSED_RECEIVER_OPTIN:'1',WS_M02_YARD_SAFE_RELOAD_OPTIN:'1',
  WS_PRIVATE_R20_SAFE_BOARDING:'1',WS_PRIVATE_R20_CABIN_VIEW:'1'});
function execute(args){
  const res=spawnSync(process.execPath,args,{cwd,env,windowsHide:true,encoding:'utf8',maxBuffer:4194304});
  if(res.error)throw res.error;
  if(res.status!==0)console.error(res.stdout.slice(-750),res.stderr.slice(-950));
  assert.equal(res.status,0);
}
function inventory(path){
  const raw=read(path+'.receipt.json'),r=JSON.parse(raw);
  assert.equal(r.source.closedReturn.authorized,false);
  assert.equal(r.source.saveScope,'read-only-v2-to-u01-g-m02-unified');
  assert.equal(r.source.c03Model.sha256,hash(read(env.WS_PRIVATE_C03_MODEL)));
  for(const k of ['cabinView','yardPresentation','guardedLanding','riderSpeed'])assert(r.source[k].enabled&&r.source[k].bundleChecked);
  assert.equal(r.android,'NOT RUN');assert.equal(r.signing,'NOT RUN');
  const inv=readdirSync(path,{recursive:true}).map(p=>p.replaceAll('\\','/')).sort().flatMap(name=>{
    const p=join(path,name),st=lstatSync(p);assert(!st.isSymbolicLink());
    return st.isFile()?[{name,bytes:st.size,sha256:hash(read(p))}]:[];
  });
  assert.deepEqual(r.result,{files:inv.length,bytes:inv.reduce((n,f)=>n+f.bytes,0),sha256:hash(JSON.stringify(inv))});
  const fixed=inv.filter(f=>f.name!=='index.html'&&!f.name.endsWith('.js'));
  return {inv,fixed,r,raw:hash(raw)};
}
const prior=inventory(base);
assert.equal(prior.r.result.sha256,'3c5b58b30bf726d20bfedaed5a453d5ad435c2f1128ae37a6a3fdf28fc87534f');
// The editor imports two sibling modules outside studio/forge. Keep the original tsc include set.
const compilerInputs={'studio/asset-panel.ts':'5ae88a5c46c7e69a277a3fc99c6da5c5c10c5a3be3fb20090431cc0f31c3d460',
  'studio/e09-preview.ts':'d59e8e738462e4a8f586b03022d0a2b7be7164174556775543573ebbc4da29b6'};
for(const [f,expected] of Object.entries(compilerInputs)){
  const data=read(join('../M02-Train-UX',f)),to=join(cwd,f);
  assert.equal(hash(data),expected);assert.equal(hash(read(join('../../source',f))),expected);
  assert.equal(realpathSync(join(cwd,'studio')),join(cwd,'studio'));
  if(!exists(to))write(to,data,{flag:'wx'});
  assert.equal(hash(read(to)),expected);
}
const compiler=resolve('node_modules/typescript/bin/tsc');
execute([compiler,'--noEmit','--incremental','false']);
console.log('PASS tsc');
const result={world:prior.r.source.world,host:replay.cabin.hostSHA256,patch:replay.patch.sha256,
  prior:prior.r.result,priorRaw:prior.raw,entry,compilerInputs,flags,tsc:'PASS',ts:require('typescript/package.json').version,
  vite:require('vite/package.json').version,node:process.version,closedReturnAuthorized:false,saveScope:prior.r.source.saveScope,
  edge:'NOT RUN',touch:'NOT RUN',android:'NOT RUN',signing:'NOT RUN',gpu:'NOT RUN'};
for(const label of ['default','all']){
  const web=join(run,label),on=label==='all';
  if(on)for(const flag of flags)env[flag]='1';
  if(!exists(web)&&!exists(web+'.receipt.json')){
    execute([entry,...['field-habitat-v1','return.json','shaft.json','flora.json'].map(p=>join(input,p)),web]);
  }
  const {inv,r,fixed,raw}=inventory(web);
  assert.deepEqual(r.source,prior.r.source);assert.deepEqual(fixed,prior.fixed);
  const js=inv.filter(f=>f.name.endsWith('.js')).map(f=>({...f,body:read(join(web,f.name),'utf8')}));
  const chunks={};
  for(const [i,marker] of ['m03.creekwind.cliff-fork','m03.mirror-north.moon-arc',
    '141.03000,8.62000,203.62000','M04C_CedarSlate'].entries()){
    const found=js.filter(f=>f.body.includes(marker));
    assert.equal(found.length,Number(on),marker);
    if(!on)continue;
    const {body,...chunk}=found[0];chunks[flags[i]]=chunk;
    const refs=js.filter(f=>f.body.includes('import("./'+chunk.name.split('/').at(-1)+'")'));
    assert.equal(refs.length,1,marker);
    if(i===3){
      assert(refs[0].name.includes('settlement-trial')&&refs[0].body.includes('M04-C HOLD'));
      for(const plot of ['cw-home','cw-store'])assert(body.includes(plot));
    }
  }
  if(!on)assert.deepEqual(inv,prior.inv);
  const measured={...r.result,receiptSha256:raw,assets:fixed.length,assetsSHA256:hash(JSON.stringify(fixed)),chunks};
  result[label]=measured;
  console.log(label,r.result);
}
result.identicalDefaultFiles=prior.inv.length;
result.additionalBytes=result.all.bytes-result.default.bytes;
write(join(run,'build.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'});
