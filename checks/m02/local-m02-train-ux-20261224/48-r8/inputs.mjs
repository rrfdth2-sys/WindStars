// Only pinned inputs enter the isolated M02 host. Never invoke the old wrappers in sequence.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync as read,readdirSync,lstatSync,writeFileSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

export const here=dirname(fileURLToPath(import.meta.url));
export const sha=b=>createHash('sha256').update(b).digest('hex');
export const text=p=>read(p,'utf8');
export const json=p=>JSON.parse(read(p));
export const save=(p,v)=>writeFileSync(p,JSON.stringify(v,null,2)+'\n',{mode:0o600,flag:'wx'});
export function pinned(p,id){
  const b=text(p).replace(/\r\n/g,'\n');
  assert.equal(createHash('sha1').update('blob '+Buffer.byteLength(b)+'\0').update(b).digest('hex'),id,p);
  return b;
}
export function sub(s,a,b,n=1){
  assert.equal(s.split(a).length,n+1,'anchor: '+a);
  return s.replaceAll(a,()=>b);
}
export const clean='5fcf8b23357958b9d89dd1c897358a4b7b6500cf6c1c034c9e6e21048f075381';
export const p54='4c2ac86149312fe31afb72d10bbd83eaec6e2ca683685f6e3557b2a1fef0d325';
export const p55='b8f49a3954f40d2b6a103e8e7d50f17963777da05a991007cca99c1ae03ad149';
export const p55Web='d98219aad4f1f38e98439a5e646c9cdf4c5ee6d9b82e7b1615059e9a861e0eb4';
export const originalWeb='72eaf861ab7037f0e7b4f7d47fc77b2d1f3f3343cebc7b6fa0c3bdb29be5e98d';
export const seedSHA='c64ae69d60628d943c991247f6f513e050419756c9abcebb6309933e3f856ed0';
export const recoveryPins={
  'field-habitat-v1/districts.json':'5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4',
  'return.json':'33c3546382de0fc80de75d4b37e500555c8a88d14a4898dff21b6969fe6b0868',
  'shaft.json':'4677cfc2ae3910c69fa8c5bbf40c958051edca38982b0aa26a8a67cb614abd40',
  'flora.json':'6dfcb5e33583a30bc7e730e3010c4a9a2188f3e94e620caf76ce272f26685b5c',
  'c03-donor/model/liora.glb':'c2b450c4da6da32c73ddd0527d7e95f69133e4d8b05be9b4452778aa74aa4588'
};
export function recovery(root){
  for(const [f,h] of Object.entries(recoveryPins))assert.equal(sha(read(join(root,f))),h,f);
  const ref=join(root,'c03-composite-r8-on');
  assert.equal(webInventory(ref).manifest.sha256,originalWeb);
  assert.equal(sha(read(ref+'.receipt.json')),'a8c1cb7be2638c58e3bb702caac384c4a49987b14025580dc7ff7218e7de7c8a');
  return ref;
}
export function source(root){
  const entries=['src','studio','tools','checks','tests'].flatMap(d=>{
    assert(lstatSync(join(root,d)).isDirectory());
    return readdirSync(join(root,d),{recursive:true}).map(k=>d+'/'+k.replaceAll('\\','/'));
  }).concat(['index.html','package.json','package-lock.json','tsconfig.json','vite.config.ts','vite.m02-world.config.ts','README.md','AGENTS.md']).sort();
  const hash=createHash('sha256'),files={};
  for(const k of entries){
    const p=join(root,k),s=lstatSync(p);
    if(s.isDirectory())continue;
    assert(s.isFile(),k);
    const b=read(p);hash.update(k+'\0').update(b).update('\0');files[k]=sha(b);
  }
  return {files,count:Object.keys(files).length,sha256:hash.digest('hex')};
}
export const delta=(a,b)=>Object.fromEntries(Object.entries(b.files).filter(([k,v])=>a.files[k]!==v));
export function webInventory(dir){
  const files=readdirSync(dir,{recursive:true}).map(k=>k.replaceAll('\\','/')).sort().flatMap(name=>{
    const file=join(dir,name),s=lstatSync(file);assert(!s.isSymbolicLink(),name);
    return s.isFile()?[{name,bytes:s.size,sha256:sha(read(file))}]:[];
  });
  const manifest={files:files.length,bytes:files.reduce((s,x)=>s+x.bytes,0),sha256:sha(JSON.stringify(files))};
  const receipt=json(dir+'.receipt.json');
  assert.deepEqual(receipt.result,manifest);
  assert.equal(receipt.android,'NOT RUN');assert.equal(receipt.signing,'NOT RUN');
  const fixed=files.filter(f=>!f.name.startsWith('assets/')&&f.name!=='index.html');
  assert.equal(fixed.length,70);
  return {manifest,files,fixed,receipt:sha(read(dir+'.receipt.json'))};
}
// P0-55 gates.json, C03 turn-prepare.mjs, M02-47 seat interlocks. One explicit allow-list.
// Build from a clean environment. Never rely on inherited WS values for any owner.
export const p0Flags=['SEALED_CELLS','FINE_SEALED','SOLVER_REGIONS','LOCAL_INDEX','LOCAL_RAYS',
  'DOCK_SWEEP','DOCK_LEAVES','FORGE_51','FORGE_52','BENCH55','FORGE_54','FORGE_55'].map(k=>'VITE_WS_PRIVATE_P0_'+k);
const shared=['WS_RECOVERY_SEALED_FORGE','WS_M02_UNIFIED_YARD_OPTIN','WS_M02_UNIFIED_YARD_DOCK_OPTIN',
  'WS_M02_UNIFIED_YARD_BENCH_OPTIN','WS_M02_UNIFIED_YARD_SEAT_OPTIN','WS_M02_YARD_SHAFT_CLOSED_RECEIVER_OPTIN',
  'WS_M02_YARD_SAFE_RELOAD_OPTIN','VITE_WS_PRIVATE_FULL_PERF','VITE_WS_PRIVATE_FORGE_VISUAL_TILES',
  'VITE_WS_PRIVATE_C03_OBSERVER','VITE_WS_PRIVATE_RENDER_OWNER_AUDIT','VITE_WS_PRIVATE_YARD_TRACK_REGIONS',
  'VITE_WS_PRIVATE_FORGE_GUARD_PROFILE','VITE_WS_PRIVATE_TURNOUT_INSTANCES','VITE_WS_PRIVATE_YARD_OCCUPANCY_BROAD'];
export const baseEnv=()=>({...Object.fromEntries(Object.entries(process.env).filter(([k])=>!/^(?:VITE_|WS_|GIT_DIR$|GIT_WORK_TREE$|GIT_INDEX_FILE$|NODE_ENV$)/.test(k))),GOMAXPROCS:'2'});
export function flags(mode){
  assert(['p55','coach','sign-off','sign-on'].includes(mode));
  const list=[...shared,...p0Flags];
  if(mode==='coach')list.push('VITE_WS_PRIVATE_M02_R8_COACH');
  if(mode==='sign-on')list.push('VITE_WS_PRIVATE_M02_WALK_CLIMB');
  return Object.fromEntries(list.map(k=>[k,'1']));
}
export function runtime(mode){
  return Object.fromEntries(Object.entries(flags(mode)).filter(([k])=>k.startsWith('VITE_WS_')).map(([k,v])=>[k.slice(8),v]));
}
export const origin='https://appassets.androidplatform.net';
export const namespace='windstars.u01-g-m02-unified-copy-v2.';
export const slot=namespace+'windstars.save.2';
