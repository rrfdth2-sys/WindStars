// Independent CPU checks using the actual pinned registry, compiler and object tools.
import {inspect,verify} from './candidate-source.mjs';
import {reviewKernel} from './candidate-kernel.mjs';
import {join} from 'node:path';
import {mkdirSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {host,four,job,withHost,save,read,digest,sha,config} from './context.mjs';

const input=JSON.parse(JSON.stringify(await inspect()));
const dir=join(job,'prep');
mkdirSync(dir,{recursive:true});
save(join(job,'review-sources.json'),input);
save(join(dir,'vite.config.mjs'),config);
const proof={base:input.base,binding:input.binding,runtimeApproved:false,hosts:[],browser:'NOT RUN'};
for(const root of [four,host])await withHost(root,async load=>{
 const f=await load('/studio/forge/compile.ts');
 const {placePrefab,makePrefab}=await load('/studio/forge/objects.ts');
 const {assetById,requireApproved}=await load('/src/resources/registry.ts');
 const api=reviewKernel(input,{compile:f.compiler(),assetById,requireApproved,placePrefab,makePrefab});
 const outcomes=[];
 for(const rec of input.cases){
   const pre=digest(rec.project);
   const empty=api.build(rec.key,0),full=api.build(rec.key,rec.poses.length);
   assert.deepEqual(api.parse(JSON.stringify(full)),full);
   assert.deepEqual(api.read(empty),empty);
   assert.deepEqual(full.poses,rec.poses);
   assert.equal(digest(rec.project),pre);
   const bad=[
     ['version',v=>{v.schema='windstars.studio.review.2';}],
     ['scope',v=>{v.scope='release';}],
     ['permission',v=>{v.runtimeApproved=true;}],
     ['asset',v=>{v.binding.id+='-other';}],
     ['fingerprint',v=>{v.binding.fingerprint='0'.repeat(64);}],
     ['geometry digest',v=>{v.binding.geometrySHA256='a'.repeat(64);}],
     ['texture digest',v=>{v.binding.textureSHA256='e'.repeat(64);}],
     ['model digest',v=>{v.binding.glbSHA256='b'.repeat(64);}],
     ['host',v=>{v.host.areas[0].seed++;}],
     ['swapped project',v=>{v.projectKey=rec.key==='glade'?'brook':'glade';}],
     ['foreign anchor',v=>{v.poses[0].at[0]++;}],
     ['duplicate',v=>{v.poses.push(v.poses[0]);}],
     ['collision',v=>{v.poses[0].solid=true;}],
     ['extra field',v=>{v.path='release';}],
   ];
   for(const [name,change] of bad){
     const v=structuredClone(full);change(v);
     assert.throws(()=>api.read(v),undefined,name);
   }
   assert.throws(()=>api.read(rec.project),/禁止打开正式场景/);
   assert.throws(()=>f.parseProject(full));
   const contaminated=structuredClone(rec.project);
   contaminated.areas[0].objects.push(...structuredClone(full.poses));
   assert.throws(()=>f.compiler()(contaminated),/素材未审核/);
   assert.equal(assetById(input.binding.id),undefined);
   assert.throws(()=>requireApproved(input.binding.id),/素材未审核/);
   const seedFile=join(dir,rec.key+'.start.review.json');
   save(seedFile,empty);
   assert.deepEqual(read(seedFile),empty);
   outcomes.push({key:rec.key,seed:rec.seed,slots:full.poses.length,canonicalSHA256:digest(full),
     invalidCasesRejected:bad.length,stableProjectRejected:true,formalModelRejected:true});
 }
 proof.hosts.push({name:root===four?'Four':'Studio',outcomes});
});
assert.deepEqual(proof.hosts[0].outcomes,proof.hosts[1].outcomes);
const disallow=spawnSync(process.execPath,['--v8-pool-size=1',join(four,'tools/forge.mjs'),'validate',join(dir,'brook.start.review.json')],
  {cwd:dir,encoding:'utf8',timeout:30000});
assert(!disallow.error&&disallow.status!==0);
const message=disallow.stderr+' '+disallow.stdout;
assert(/未知|未登记|不是星图|工程不|字段|内容不|不支持|多余|结构|无效/.test(message),message.slice(0,300));
proof.stableCliRejected=true;proof.stableExitCode=disallow.status;
proof.inputs=digest(input);proof.unmodifiedSources=true;
verify();
save(join(job,'contract.json'),proof);
console.log('CONTRACT PASS',proof.inputs,proof.hosts[0].outcomes.map(r=>r.slots),proof.stableExitCode);
