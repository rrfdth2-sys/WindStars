// Reuse the unchanged real 57.1 controller harness with a new set of pinned
// input identities, isolated cache and the two candidate flags. No renderer.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
process.umask(0o077);
const [checks,base,work,recovery,seed,out]=process.argv.slice(2,8).map(x=>resolve(x));
const cache=process.argv[8]?resolve(process.argv[8]):null;
assert([8,9].includes(process.argv.length),'node native.mjs CHECKS57 WORK57 WORK REC SYNTHETIC_SEED NEW_OUT [PRIOR_RUNS]');
const hash=b=>createHash('sha256').update(b).digest('hex');
assert.equal(hash(readFileSync(join(checks,'inputs.mjs'))),'a2430837ec2f331132e46f5c5d8099816e08228e881c7d255349cad56bbb3262');
assert.equal(hash(readFileSync(join(checks,'pinned.json'))),'c168483b2b0ac7733885117bda3f25fcf459b9ca4cbc7efa6044ce7b0dd69a30');
const {text,json,sub,source,webInventory,save,runtime,baseEnv,seedSHA}=await import(pathToFileURL(join(checks,'inputs.mjs')));
assert.equal(hash(readFileSync(seed)),seedSHA);
const src=join(work,'coach'),web=join(work,'web-coach');
const candidate=source(src),w=webInventory(web),proof=json(join(work,'web-coach.json'));
assert.equal(candidate.sha256,'7c966296ece92e10d10aa9848f03febe1f2df0dbaa57f54c7e8a9d9c3c777d21');
assert.equal(w.manifest.sha256,'8f3adf48df6422f40712a63c67a6c534116b2094d343194d0ff261708391c78e');
const flags=Object.fromEntries(Object.entries(proof.allowList).filter(([k])=>k.startsWith('VITE_WS_')).map(([k,v])=>[k.slice(8),v]));
assert.deepEqual(flags,{...runtime('coach'),PRIVATE_P0_FORGE_58:'1',PRIVATE_P0_TERRAIN59:'1'});
const summary={source:candidate.sha256,web:w.manifest.sha256,syntheticOnly:true,mode:'Node real R8 physics, simulated DOM, no rendering',lanes:{}};
mkdirSync(out);
for(const [lane,pin] of Object.entries({fault:'3627049819bb13de5f9cdb5f2b7d253f273c0bac07a02179b41911b5986e293f',dash:'c35ac34ae78afc4d7f8baca68d7112dfec85be52e2fe4ee302eae92589a7d64f',brake:'882cda189ebf973210025247455079c0daba0eb9a4b00a603a5b65c0509b8cdc'})){
 const ref=json(join(checks,'native-'+lane+'.json')),dir=join(out,lane);
 const host=text(join(base,lane,'host.ts')),script=text(join(base,lane,'yard.mjs'));
 assert.equal(hash(host),'ec3698a99b01d1c6524917e3342c70f653506d7b13c0cc9814f253b4599770ef');
 assert.equal(hash(script),pin);assert.equal(hash(script+host),ref.test);
 mkdirSync(dir);const path=join(dir,'yard.mjs');
 let code=sub(script,ref.source,candidate.sha256);
 code=sub(code,ref.inputs.manifest,w.manifest.sha256);
 code=sub(code,'R8-57.1 P0-56','R8-61 P0-58.1 + P0-59');
 code=sub(code,JSON.stringify(runtime('coach')),JSON.stringify(flags));
 code=sub(code,'  configFile: false,','  cacheDir: new URL("./cache/",import.meta.url).pathname,\n  configFile: false,');
 code=sub(code,'  let firstFallback;','  let firstFallback;report.samples=[];');
 code=sub(code,'    if(s.fallback&&!firstFallback)report.firstFallback=',[
  '    const z=canvas.__p0SolverRead();',
  '    report.samples.push({tick:report.ticks,active:s.active,masked:z.masked,bypass:z.bypass,buffers:s.buffers,full:s.fullIndexes});',
  '    if(s.fallback&&!firstFallback)report.firstFallback='
 ].join('\n'));
 writeFileSync(join(dir,'host.ts'),host,{flag:'wx'});writeFileSync(path,code,{flag:'wx'});
 if(lane==='brake'){
  const input=json(join(base,lane,'input.json'));
  assert.equal(hash(JSON.stringify(input)),json(join(checks,'native-survey.json')).fixture);
  save(join(dir,'input.json'),input);
 }
 let report;
 if(cache&&lane!=='brake'){
  assert.equal(text(join(cache,lane,'yard.mjs')),code);assert.equal(text(join(cache,lane,'host.ts')),host);
  report=json(join(cache,lane,'private.json'));
 }else{
 const q=spawnSync(process.execPath,[path,src,web,join(recovery,'field-habitat-v1/districts.json'),join(recovery,'flora.json'),seed],
  {cwd:dir,env:baseEnv(),encoding:'utf8',stdio:['ignore','pipe','inherit'],maxBuffer:4*1024*1024});
 const line=q.stdout?.split('\n').find(x=>x.startsWith('C03_REPORT '));assert(line);
 report=JSON.parse(line.slice(11));save(join(dir,'private.json'),report);
 assert.equal(q.status,0,report.error);
 }
 assert.equal(report.test,hash(code+host));assert.equal(report.main,candidate.files['src/main.ts']);
 assert.equal(report.source,candidate.sha256);
 assert.deepEqual(report.inputs,{...ref.inputs,manifest:w.manifest.sha256});
 for(const k of ['state','bootstrap','path','contacts','candidateKeys','ticks'])assert.deepEqual(report[k],ref[k],k);
 const strip=({p0,...rest})=>rest;
 assert.deepEqual(report.events.map(strip),ref.events.map(strip));
 const rows=report.samples;
 assert(report.settlement&&report.path.noRescueWarp&&report.ticks===report.path.worldSteps&&rows.length===report.ticks);
 assert(rows.every(x=>x.buffers.length===2&&x.buffers.every(Boolean)));
 if(lane==='fault'){
  assert.deepEqual(report.firstFallback,ref.firstFallback);
  assert.deepEqual(report.events,ref.events);assert.equal(rows.at(-1).active,7784);
 }else if(lane==='brake'){
  assert.deepEqual(report.events,ref.events);assert(!report.firstFallback&&rows.every(x=>x.active===106));
 }else{
  assert.equal(rows[35].active,1181);assert(!report.firstFallback);assert(rows.every(x=>x.active<7784&&x.bypass===0));assert.equal(rows[39].masked,4670);
 }
 const ev=report.events.at(-1),peak=Math.max(...rows.map(x=>x.active));
 const result={state:report.state,driver:pin,test:report.test,ticks:report.ticks,trace:report.path.trace,
  sameTrajectoryAndEventsExceptP0:true,settlement:true,empty:report.bootstrap.empty,activeInitially:report.bootstrap.active,
  buffersAlwaysSolid:true,noRescueWarp:true,peak,last:rows.at(-1),firstFallback:report.firstFallback??null,
  ...(lane==='brake'?{restored:report.bootstrap.restored,approachM:report.events.find(x=>x.s==='choose').walkedM,emergency:ev}:lane==='fault'?{atEdit:report.events.at(-2).p0,restoredShape:ev.restoredShape}:{distanceM:ev.distanceM,peakStepM:ev.peakStepM,
  positions:ev.positions,actions:ev.actions,tick36:rows[35],tick40:rows[39],referenceFallback:ref.firstFallback})};
 summary.lanes[lane]=result;console.log(JSON.stringify(result));
}
save(join(out,'native.json'),summary);
