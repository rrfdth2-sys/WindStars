// Single production entry, adapted from M02-48. Neither branch build adapter is invoked.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync,existsSync} from 'node:fs';
import {join,resolve,sep} from 'node:path';
import {createRequire} from 'node:module';
import {text,json,sha,save,pin,here,recovery,source,webInventory,flags,baseEnv,namespace,origin} from './inputs.mjs';
const [work,rec]=process.argv.slice(2,4).map(p=>resolve(p));
const audit=process.argv[4]==='--verify-existing';
assert.equal(process.argv.length,audit?5:4,'node build.mjs WORK RECOVERY [--verify-existing]');
const mode='coach';
process.umask(0o077);
const proof=json(join(work,'source.json')),coach=true;
assert.equal(proof.manifest,sha(text(join(here,'pinned.json'))));
const root=join(work,'coach'),dest=join(work,'web-'+mode);
const digest=source(root).sha256;
assert.equal(digest,proof.modes.coach.sha256);assert.equal(digest,pin.result.sha256);
assert.equal(sha(readFileSync(join(root,'tools/m02-unified-web.mjs'))),'73cb972374e3e6c4723e0b67a20b388521fe943034266b12fa8a59be3aad93ed');
assert.equal(sha(readFileSync(join(root,'tools/m02-world-preview.mjs'))),'8dcb418869e610a989c86a08ccc451e7da65d45bd41b0020d6f77c7612f8b695');
const ref=recovery(rec);
for(const f of [dest,dest+'.receipt.json'])assert.equal(existsSync(f),audit);
assert(!existsSync(dest+'.json'));
const enabled=flags(mode),env={...baseEnv(),...enabled,WS_PRIVATE_C03_MODEL:join(rec,pin.privateBindings.WS_PRIVATE_C03_MODEL)};
assert(!env.VITE_WS_PRIVATE_FORGE_COLD_COHORT&&env.VITE_WS_PRIVATE_P0_FORGE_55==='1');
assert.equal(!!env.VITE_WS_PRIVATE_M02_R8_COACH,coach);
assert.deepEqual(Object.keys(env).filter(k=>/^(?:VITE_)?WS_/.test(k)).sort(),[...Object.keys(pin.flags),...Object.keys(pin.privateBindings)].sort());
for(const k of ['.env','.env.local','.env.production','.env.production.local'])assert(!existsSync(join(root,k)));
const req=createRequire(join(root,'package.json'));
const run=(args,stream=false)=>{
  const q=spawnSync(process.execPath,args,{cwd:root,env,encoding:'utf8',stdio:stream?['ignore',2,2]:'pipe'});
  if(q.status!==0)throw Error([args[0],q.stderr,q.stdout,q.error].join('\n').slice(0,3000));
  return q.stdout;
};
run([join(root,'node_modules/typescript/bin/tsc'),'--noEmit','-p','tsconfig.json']);
const scope=JSON.parse(run(['tests/u01-v2-scope.mjs']));
assert.equal(scope.status,'PASS');assert.equal(scope.cases.length,30);
let entry={origin:origin+'/index.html',namespace,untouched:true};
const bundle=req('esbuild').buildSync({entryPoints:[join(root,'src/core/u01-v2-copy.ts')],bundle:true,write:false,format:'esm',platform:'node',
  define:{'import.meta.env':JSON.stringify({VITE_WS_M02_UNIFIED:'1',VITE_WS_PRIVATE_M02_R8_COACH:coach?'1':'0'})}});
const {prepareV2Copy,copyPrefix}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'));
assert.equal(copyPrefix,namespace);
const reads=[],blank={length:0,getItem:k=>{reads.push(k);return null},setItem:()=>assert.fail('premature write')};
const reject=['http://127.0.0.1:4747/','http://127.0.0.1:4848/',origin+'/',origin+'/index.html?x=1',origin+'/index.html#x',origin+'/preview.html'];
for(const url of reject)assert.throws(()=>prepareV2Copy(blank,url),/存档保护/);
assert.equal(reads.length,0);assert(prepareV2Copy(blank,entry.origin).book.writable);
entry.refusedBeforeRead=reject.length;
if(!audit)run(['tools/m02-unified-web.mjs',...['field-habitat-v1','return.json','shaft.json','flora.json'].map(n=>join(rec,n)),dest],true);
assert.equal(source(root).sha256,digest);
const w=webInventory(dest),r=webInventory(ref);
assert.deepEqual(w.fixed,r.fixed);
assert.deepEqual(json(dest+'.receipt.json').source,json(ref+'.receipt.json').source);
assert.equal(w.manifest.files,97);
const html=text(join(dest,'index.html'));
const main=html.match(/<script\b[^>]*\bsrc=["'](?:\.\/|\/)?(assets\/index-[\w-]+\.js)["']/)?.[1];
assert(main);const graph=new Set([main]);
let js='';
for(const path of graph){
  assert(w.files.some(f=>f.name===path));
  const code=text(join(dest,path));js+=code+'\n';
  for(const m of code.matchAll(/(?:\bfrom\s*|\bimport\s*(?:\(\s*)?)["']\.\/([\w.-]+\.js)["']/g))graph.add('assets/'+m[1]);
}
const owners={frameObservers:(js.match(/__p0Frames55/g)??[]).length};assert.equal(owners.frameObservers,1);
for(const name of ['m02-dual-entry','m02-unified-yard.local','m02-forge-p054.local','p0-owner53','sealed-cells','p0-query56',
  'm02-forge-cold-cohort.local','m02-forge-co-install-recovery.local']){
  const n=owners[name]=[...graph].filter(s=>s.startsWith('assets/'+name+'-')).length;
  assert.equal(n,name.includes('cold-')||name.includes('co-install')?0:1,name);
}
for(const token of ['召唤客车','观景模式','返回银岭','m02Coach'])assert.equal(js.includes(token),coach,token);
assert(js.includes(namespace)&&js.includes(origin)&&js.includes('serviceWorker'));
for(const forbid of ['windstars.m02-coach47.','127.0.0.1:4747','仅允许本机银岭客车入口','yardCoachStart'])assert(!js.includes(forbid));
for(const id of ['__p0Query56','__p0Dock55','__p0Guard53']) {
  // Rollup co-locates the mine certificate with query56. Count installations, excluding reads.
  owners[id]=[...js.matchAll(/Object\.defineProperty\([^,]+,"(__p0\w+)",\{value:/g)].filter(m=>m[1]===id).length;
  assert.equal(owners[id],1,id);
}
const css=w.files.filter(f=>f.name.endsWith('.css')).map(f=>text(join(dest,f.name))).join('\n');
assert(css.includes('.m02-coach-panel')&&js.includes('m02-coach-panel')&&js.includes('coach-actions'));
assert(!css.includes('#m02-unified-yard-controls > '));
if(audit)assert.deepEqual(w.manifest,json(join(here,'web-coach.json')).manifest);
assert(proof.focus.roundTrip&&proof.focus.commit===pin.stage49&&proof.focus.after===pin.focus.after);
assert(js.includes('.stopPropagation()')&&js.includes('.blur()'));
const result={id:pin.id,verifiedExisting:audit,recipe:proof.manifest,mode,status:'PASS_BUILD',node:process.version,source:digest,manifest:w.manifest,receipt:w.receipt,staticIdentical:w.fixed.length,
  graph:graph.size,owners,entry,typecheck:true,scope:scope.cases.length,allowList:enabled,
  buildToolsUnmodified:true,originalR8:r.manifest,privateBundleOnly:true,canonicalBuilder:'tools/m02-unified-web.mjs',worldSourceIdentical:true,android:'NOT RUN',signing:'NOT RUN'};
save(dest+'.json',result);console.log(JSON.stringify(result,null,2));
