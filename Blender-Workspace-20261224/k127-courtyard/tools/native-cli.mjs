import {spawnSync} from 'node:child_process';
import {join} from 'node:path';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
import {work,source,json,digest,keep} from './bridge.mjs';

// Use the unchanged Forge CLI in a private working directory. Keep every Vite cache local.
const dir=join(work,'native-cli');
mkdirSync(dir,{recursive:true});
keep(join(dir,'vite.config.mjs'),"export default {root:process.env.WS_FORGE,cacheDir:process.cwd()+'/.vite',envFile:false,publicDir:false,resolve:{alias:{'@dimforge/rapier3d-compat':process.env.WS_FORGE+'/node_modules/@dimforge/rapier3d-compat/rapier.es.js'}}};\n");
const receipts=[];
for(const job of json(join(work,'batch.json')).results){
 const base=join(work,job.name),project=join(base,'scene.project.json'),dest=join(base,'native-generated');
 const run=command=>{
   const params=[join(source,'tools/forge.mjs'),command,project,...(command==='generate'?[dest]:[])];
   const p=spawnSync(process.execPath,['--max-old-space-size=460','--v8-pool-size=1',...params],{cwd:dir,encoding:'utf8',windowsHide:true});
   if(p.error)throw p.error;
   if(p.status!==0)throw Error(command+' exit '+p.status+' '+p.stderr.slice(0,1024));
   const r=JSON.parse(p.stdout);
   assert(r.ok&&r.project===job.bodySHA256&&r.districts===job.districtSHA256);
   return r;
 };
 const a=run('validate'),b=run('generate');assert.deepEqual(a,b);
 assert.equal(digest(json(join(dest,'districts.json'))),job.districtSHA256);
 assert.deepEqual(json(join(dest,'report.json')),b);
 receipts.push({job:job.name,validate:true,generate:true,project:a.project,districts:a.districts,playtest:a.playtest});
 console.log('ORIGINAL CLI PASS',job.name);
}
keep(join(work,'cli.json'),receipts);
