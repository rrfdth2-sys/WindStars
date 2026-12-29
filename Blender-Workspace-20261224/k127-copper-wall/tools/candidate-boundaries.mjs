// Native negative tests only. Candidate documents must be rejected *at parse
// time*, before creating any runtime output or looking for production tickets.
import {pathToFileURL} from 'node:url';
import {join,resolve} from 'node:path';
import {existsSync,mkdirSync,realpathSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {job,four,withHost,config,digest,read,save,sha} from './context.mjs';
import {study} from './candidate-server.mjs';
import {reviewKernel} from './candidate-kernel.mjs';
const runtime={
 'tools/forge.mjs':'4d7d9c3d8e32616a7705291ce63553459342ea3b1ea38baa9ab9391cb82a9913',
 'tools/forge-loader.mjs':'f417d6b5a413a858250a543d8dec2a4cb0b3e464573cc0fc040c0d480ccf2b79',
 'tools/forge-export.mjs':'039a549469ad0071cda77adc8be09de73aa7144c897abc91e241d5bd4f67f75d',
 'tools/e10b-build.mjs':'b82fbce96b36722db7f829bfe7a430b46a480257e6f4875686a342f6923917ad',
 'src/resources/e10b-approved.json':'219003ba9ec4d49606f26a3a1e9bf36588218e0c58c8901b1e2dd3a24a8f5e59'};
const pins=()=>{for(const [key,h] of Object.entries(runtime))assert.equal(sha(join(four,key)),h);};
pins();
const {planApproved}=await import(pathToFileURL(join(four,'tools/e10b-build.mjs')));
const formal=read(join(four,'src/resources/e10b-approved.json'));
const source=study(job),ref=source.binding.id;
assert(!formal.rows.some(r=>r.id===ref));
const dir=join(job,'boundary');
mkdirSync(dir,{recursive:true});assert.equal(realpathSync(dir),dir);
save(join(dir,'vite.config.mjs'),config);
function blocked(stage,file,suffix,re){
 const target=join(dir,'forbid-'+suffix+'-'+stage);
 assert(!existsSync(target));
 const result=spawnSync(process.execPath,['--max-old-space-size=490','--v8-pool-size=1',
    join(four,'tools/forge.mjs'),stage,file,target],
    {cwd:dir,encoding:'utf8',timeout:60000});
 assert(!result.error&&result.status===1,stage+' '+String(result.error??result.stderr).slice(0,220));
 assert.match(result.stderr,re);
 assert(!existsSync(target),'Publication path must not be created');
 return {stage,exitCode:result.status,reason:stage==='pack'?'unsupported content document':
    (suffix==='direct'?'unapproved model':'unregistered project fields'),outputWritten:false};
}
const proof={base:source.base,formalCatalogSHA256:runtime['src/resources/e10b-approved.json'],
  identity:ref,formalCatalogContainsCandidate:false,runtimeAdmissionBlocked:true,reviewRejected:[],status:'PASS'};
await withHost(four,async load=>{
 const f=await load('/studio/forge/compile.ts');
 const {assetById,requireApproved}=await load('/src/resources/registry.ts');
 const {makePrefab,placePrefab}=await load('/studio/forge/objects.ts');
 const api=reviewKernel(source,{compile:f.compiler(),assetById,requireApproved,makePrefab,placePrefab});
 for(const rec of source.cases){
   const doc=api.build(rec.key,rec.poses.length);
   const label=rec.key;
   const p=join(dir,label+'.review.json');
   save(p,doc);
   const trial=api.prepare(rec.key);
   const before=digest(trial.districts);
   const attempt=structuredClone(trial.districts);
   const first=doc.poses[0];
   attempt[0].features.push({kind:'model',id:first.id,title:first.title,model:ref,points:[first.at],
        scale:first.scale,yaw:first.yaw,solid:false});
   assert.throws(()=>planApproved(attempt,formal),e=>e.message==='Unapproved runtime model '+ref);
   assert.equal(digest(trial.districts),before);
   const failures=['generate','export','pack'].map(stage=>blocked(stage,p,label,
     stage==='pack'?/请使用原协议的独立内容配置/:/工程有缺失或未登记字段：schema world areas prefabs/));
   if(label==='brook'){
     const bare=structuredClone(doc.host);
     bare.areas[0].objects.push(...structuredClone(doc.poses));
     const direct=join(dir,'unapproved-in-ordinary-project.json');save(direct,bare);
     failures.push(blocked('export',direct,'direct',/素材未审核或无可用模型/));
   }
   proof.reviewRejected.push({seed:rec.seed,sha256:sha(p),runtimeModelBlocked:true,commands:failures});
   console.log('FAIL-CLOSED',rec.seed,failures.map(f=>f.stage));
 }
});
pins();
save(join(job,'boundary.json'),proof);
console.log('BOUNDARY PASS',proof.reviewRejected.map(v=>v.sha256));
