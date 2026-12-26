// Verify every file in a fresh isolated private Web build. No network or release.
import {readFileSync as read, writeFileSync as write, readdirSync, lstatSync, existsSync, mkdirSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {join,resolve} from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const hash=b=>createHash('sha256').update(b).digest('hex');
const out=process.argv[2]; assert(/^private\/[a-z0-9-]+$/.test(out));
const src='source',flag='VITE_WS_PRIVATE_M03_MOON_WALK',entry='tools/m02-unified-web.mjs';
const callers=['field-habitat-v1','return.json','shaft.json','flora.json'].map(n=>resolve('inputs',n));
const files=name=>readdirSync(name,{recursive:true}).sort().flatMap(path=>{
  const s=lstatSync(join(name,path)); assert(!s.isSymbolicLink());
  return s.isFile()?[{name:path,bytes:s.size,sha256:hash(read(join(name,path)))}]:[];
});
const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>!/^(VITE_)?WS_/.test(k)));
Object.assign(env,{WS_RECOVERY_SEALED_FORGE:'1',WS_PRIVATE_C03_MODEL:resolve('inputs/liora.glb'),
   WS_M02_UNIFIED_YARD_OPTIN:'1',WS_M02_UNIFIED_YARD_DOCK_OPTIN:'1',WS_M02_UNIFIED_YARD_BENCH_OPTIN:'1',
   WS_M02_UNIFIED_YARD_SEAT_OPTIN:'1',WS_M02_YARD_SHAFT_CLOSED_RECEIVER_OPTIN:'1',
   WS_M02_YARD_SAFE_RELOAD_OPTIN:'1',VITE_WS_PRIVATE_FULL_PERF:'1',
   UV_THREADPOOL_SIZE:'1',RAYON_NUM_THREADS:'1',GOMAXPROCS:'1'});
function run(args,cwd=src,extra={}){
  const r=spawnSync(process.execPath,args,{cwd,env:{...env,...extra},encoding:'utf8',maxBuffer:16777216});
  if(r.status!==0)console.error(r.stdout?.slice(-2000),r.stderr?.slice(-2200));
  assert.equal(r.status,0,args[0]);
}
mkdirSync(out,{recursive:false});
run(['../node_modules/typescript/bin/tsc','--noEmit','--incremental','false']);
const local=['src/main.ts','src/cartography/m03-moon-walk.local.ts','src/cartography/m03-mirror-north.local.ts'];
const receipt={node:process.version,entry,flag,tsc:'PASS',sources:Object.fromEntries(local.map(s=>[s,hash(read(join(src,s)))])),builds:{}};
const build=(name,value,folder=src,cached)=>{
 const dir=cached||resolve(out,name);
 if(!cached){assert(!existsSync(dir)&&!existsSync(dir+'.receipt.json'));
   run([entry,...callers,dir],folder,value===undefined?{}:{[flag]:value});}
 const {result}=JSON.parse(read(dir+'.receipt.json')),list=files(dir);
 assert.equal(result.sha256,hash(JSON.stringify(list)));
 assert.equal(result.bytes,list.reduce((n,f)=>n+f.bytes,0)); assert.equal(result.files,list.length);
 const retained=list.filter(f=>!f.name.startsWith('assets/')&&f.name!=='index.html'&&f.name!=='sw.js');
 const js=list.filter(f=>f.name.endsWith('.js'));
 const marker=['m03-silver-west-ring.private','m03.mirror-north.moon-arc'].map(s=>js.filter(f=>read(join(dir,f.name),'utf8').includes(s)).map(x=>x.name));
 assert(marker.every(l=>l.length===(value==='1'?1:0)));
 receipt.builds[name]={result,retained:retained.length,assets:hash(JSON.stringify(retained)),marker};
 console.log(name,JSON.stringify(receipt.builds[name]));
 return list;
};
const reuse=process.argv[3];
if(reuse)assert(/^private\/[a-z0-9-]+\/clean$/.test(reuse));
const clean=build('clean',undefined,'reference',reuse);
assert.equal(receipt.builds.clean.result.sha256,'d1670469728319ffb041276bfa50ee6f9534cb08e542d677d85d38560ec21a75');
const off=build('off'),zero=build('zero','0'),on=build('on','1');
assert.deepEqual(clean,off);assert.deepEqual(clean,zero);
assert.equal(receipt.builds.clean.assets,receipt.builds.on.assets);
receipt.byteIdenticalOff=true;receipt.onBytes=receipt.builds.on.result.bytes-receipt.builds.clean.result.bytes;
write(join(out,'build.json'),JSON.stringify(receipt,null,2)+'\n',{flag:'wx'});
