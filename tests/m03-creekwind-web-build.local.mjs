// Use the same pinned unified build as the local launcher. Sequential, local
// Web only. All generated resources are private and excluded from commits.
import {spawnSync} from 'node:child_process';
import {existsSync,readFileSync as read,writeFileSync as write,mkdirSync,readdirSync,lstatSync,realpathSync} from 'node:fs';
import {resolve,join,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {pin,sha} from './m03-creekwind-host.local.mjs';

const root=resolve('checks/m03-creekwind-fork'), inputs=resolve(process.env.M03_INPUTS??'../../inputs');
const privateDir=join(root,'private');
const builder='tools/m02-unified-web.mjs',marker='m03.creekwind.cliff-fork';
export const json=p=>JSON.parse(read(p));
export function runDir(tag) {
  assert(/^[a-z0-9][a-z0-9-]{0,40}$/.test(tag??''),'use a new lowercase run label');
  const dir=join(privateDir,tag);
  for(const p of [root,privateDir,dir]) if(existsSync(p))
    assert(realpathSync(p)===p && !lstatSync(p).isSymbolicLink(),'unexpected redirect');
  assert(dir.startsWith(process.cwd()+sep+'checks'+sep));
  return dir;
}
function prep() {
  for(const [name,value] of Object.entries(pin))assert.equal(sha(read(join(inputs,name))),value);
  const code=read('tools/m02-world-preview.mjs','utf8');
  assert(code.includes('WS_M03_CREEKWIND_CHECK') && code.includes('configLoader:"runner"'));
  const host=read('src/main.ts','utf8');
  const c03=code.includes('WS_PRIVATE_C03_MODEL');
  if(c03)assert.equal(sha(read(join(inputs,'liora.glb'))),
    'c2b450c4da6da32c73ddd0527d7e95f69133e4d8b05be9b4452778aa74aa4588');
  assert(host.includes('VITE_WS_PRIVATE_M03_CREEKWIND_FORK'));
  assert(read('src/cartography/m02-unified-yard.local.ts','utf8').includes('player:host.game.p.toArray()'));
  return {c03,observer:host.includes('c03ReadOnly')};
}
export function verify(dir,mode) {
  assert(mode==='on'||mode==='off');
  const web=join(dir,mode),r=json(web+'.receipt.json');
  assert.equal(r.source.world,pin['field-habitat-v1/districts.json']);
  assert.equal(r.source.shaft.pin,pin['shaft.json']);
  assert.equal(r.source.closedReturn.sha256,pin['return.json']);
  assert(!r.source.closedReturn.authorized);
  assert.equal(r.android,'NOT RUN');assert.equal(r.signing,'NOT RUN');
  const inventory=readdirSync(web,{recursive:true}).map(s=>s.replaceAll('\\','/')).sort().flatMap(name=>{
    const p=join(web,name),s=lstatSync(p);assert(!s.isSymbolicLink());
    return s.isFile()?[{name,bytes:s.size,sha256:sha(read(p))}]:[];
  });
  assert.equal(sha(JSON.stringify(inventory)),r.result.sha256);
  const chunks=inventory.filter(({name})=>name.endsWith('.js')&&read(join(web,name),'utf8').includes(marker));
  assert.equal(chunks.length,mode==='on'?1:0);
  const assets=inventory.filter(({name})=>name!=='index.html'&&!name.startsWith('assets/'));
  const bytes=chunks.reduce((n,c)=>n+c.bytes,0);
  return {...r.result,privateAssetFingerprint:sha(JSON.stringify(assets)),forkChunks:chunks.length,forkBytes:bytes};
}
export function pair(dir) {
  const off=verify(dir,'off'),on=verify(dir,'on');
  assert.equal(off.privateAssetFingerprint,on.privateAssetFingerprint);
  assert.notEqual(off.sha256,on.sha256);
  return {off,on,deltaBytes:on.bytes-off.bytes};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const [mode='--preflight',tag]=process.argv.slice(2);
  assert(['--preflight','--build','--verify'].includes(mode));
  const info=prep();
  if(mode==='--preflight')console.log('PRIVATE_INPUT_PREFLIGHT_PASS, no build/browser',info);
  else {
    const dir=runDir(tag);
    if(mode==='--build'){
      assert(!existsSync(dir),'keep existing builds and captures');
      mkdirSync(dir,{recursive:true});
      for(const label of ['off','on']){
        const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>!(/^(?:VITE_)?WS_/i.test(k))));
        Object.assign(env,{GOMAXPROCS:'1',UV_THREADPOOL_SIZE:'1',RAYON_NUM_THREADS:'1',
          WS_M03_CREEKWIND_CHECK:'1',WS_RECOVERY_SEALED_FORGE:'1',WS_M02_UNIFIED_YARD_OPTIN:'1',
          WS_M02_UNIFIED_YARD_DOCK_OPTIN:'1',WS_M02_UNIFIED_YARD_BENCH_OPTIN:'1',
          WS_M02_UNIFIED_YARD_SEAT_OPTIN:'1',WS_M02_YARD_SHAFT_CLOSED_RECEIVER_OPTIN:'1',
          WS_M02_YARD_SAFE_RELOAD_OPTIN:'1',VITE_WS_PRIVATE_FULL_PERF:'1',
          VITE_WS_PRIVATE_M03_CREEKWIND_FORK:label==='on'?'1':'0'});
        if(info.c03)env.WS_PRIVATE_C03_MODEL=join(inputs,'liora.glb');
        if(info.observer)env.VITE_WS_PRIVATE_C03_OBSERVER='1';
        const args=['field-habitat-v1','return.json','shaft.json','flora.json'].map(n=>join(inputs,n));
        const run=spawnSync(process.execPath,[builder,...args,join(dir,label)],{env,stdio:'inherit',windowsHide:true});
        if(run.error)throw run.error;
        assert.equal(run.status,0,label+' build failed');
        verify(dir,label);
      }
    }
    const result={status:'PASS_ISOLATED_WEB_BUILD_PAIR',scope:'Production Vite build and asset inventory only',
      ...info,...pair(dir),browser:'NOT RUN',device:'NOT RUN'};
    if(mode==='--build')write(join(dir,'pair.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'});
    console.log(result);
  }
}
