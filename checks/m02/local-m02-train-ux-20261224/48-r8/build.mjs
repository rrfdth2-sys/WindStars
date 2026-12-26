// The default rollback is the exact unmodified P0-55 candidate. No in-place checkout changes.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync,existsSync} from 'node:fs';
import {join,resolve,sep} from 'node:path';
import {createRequire} from 'node:module';
import {text,json,sha,save,p55,p55Web,recovery,source,webInventory,flags,baseEnv,namespace,origin} from './inputs.mjs';
const [work,rec]=process.argv.slice(2,4).map(p=>resolve(p));
const mode=process.argv[4]||'p55';
assert(['p55','coach'].includes(mode)&&process.argv.length<=5,'node build.mjs WORK RECOVERY [p55|coach]');
process.umask(0o077);
const proof=json(join(work,'source.json')),coach=mode==='coach';
const root=join(work,coach?'coach':'p55/candidate'),dest=join(work,'web-'+mode);
const digest=source(root).sha256;
assert.equal(digest,coach?proof.modes.coach.sha256:p55);
assert.equal(sha(readFileSync(join(root,'tools/m02-unified-web.mjs'))),'73cb972374e3e6c4723e0b67a20b388521fe943034266b12fa8a59be3aad93ed');
assert.equal(sha(readFileSync(join(root,'tools/m02-world-preview.mjs'))),'8dcb418869e610a989c86a08ccc451e7da65d45bd41b0020d6f77c7612f8b695');
const ref=recovery(rec);
for(const f of [dest,dest+'.receipt.json',dest+'.json'])assert(!existsSync(f));
const enabled=flags(mode),env={...baseEnv(),...enabled,WS_PRIVATE_C03_MODEL:join(rec,'c03-donor/model/liora.glb')};
assert(!env.VITE_WS_PRIVATE_FORGE_COLD_COHORT&&env.VITE_WS_PRIVATE_P0_FORGE_55==='1');
assert.equal(!!env.VITE_WS_PRIVATE_M02_R8_COACH,coach);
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
run(['tools/m02-unified-web.mjs',...['field-habitat-v1','return.json','shaft.json','flora.json'].map(n=>join(rec,n)),dest],true);
assert.equal(source(root).sha256,digest);
const w=webInventory(dest),r=webInventory(ref);
assert.deepEqual(w.fixed,r.fixed);
if(!coach){
  assert.equal(w.manifest.sha256,p55Web);
  assert.equal(w.receipt,'9c36476a3bb08a0abce4c82b41c58d343a2e12e644e8c049d64076be3ec7cdb7');
}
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
for(const name of ['m02-dual-entry','m02-unified-yard.local','m02-forge-p054.local','p0-owner53','sealed-cells','p0-dock55',
  'm02-forge-cold-cohort.local','m02-forge-co-install-recovery.local']){
  const n=owners[name]=[...graph].filter(s=>s.startsWith('assets/'+name+'-')).length;
  assert.equal(n,name.includes('cold-')||name.includes('co-install')?0:1,name);
}
for(const token of ['召唤客车','观景模式','返回银岭','m02Coach'])assert.equal(js.includes(token),coach,token);
assert(js.includes(namespace)&&js.includes(origin)&&js.includes('serviceWorker'));
for(const forbid of ['windstars.m02-coach47.','127.0.0.1:4747','仅允许本机银岭客车入口','yardCoachStart'])assert(!js.includes(forbid));
const result={mode,status:'PASS_BUILD',node:process.version,source:digest,manifest:w.manifest,receipt:w.receipt,staticIdentical:w.fixed.length,
  graph:graph.size,owners,entry,typecheck:true,scope:scope.cases.length,allowList:enabled,
  buildToolsUnmodified:true,originalR8:r.manifest,privateBundleOnly:true};
save(dest+'.json',result);console.log(JSON.stringify(result,null,2));
