// Compare production candidates in separate offline native processes.
// Inspect the same files that produced the Web packages; no browser slot.
import assert from 'node:assert/strict';
import {readFileSync as read,existsSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {join} from 'node:path';
import {runDir,verify} from '../../tools/m04-c/web.mjs';
import {json,sha,save,repo} from './host.mjs';
const [tag,file]=process.argv.slice(2);
const dir=runDir(tag),candidate=join(dir,'candidate');
const web=verify(dir);
const stock=join(dir,'native-stock.json');
if(!existsSync(stock)){
  const run=spawnSync(process.execPath,['tests/m04-c/survey.mjs',stock],{cwd:repo,
    windowsHide:true,stdio:'inherit',env:{...process.env,M04C_SOURCE:join(dir,'original'),
      GOMAXPROCS:'1',UV_THREADPOOL_SIZE:'1',RAYON_NUM_THREADS:'1'}});
  if(run.error)throw run.error;
  assert.equal(run.status,0);
}
const clean=json(stock);
assert.equal(clean.source['src/main.ts'],web.original.main);
assert.equal(clean.source['studio/forge/settlement-trial.ts'],web.original.settlement);
function one(mode){
  const pristine=mode==='stock',code=pristine?web.original:web.candidate;
  const source=pristine?join(dir,'original'):candidate;
  const name=join(dir,'native-'+(pristine?'original':mode==='1'?'on':'off')+'.json');
  if(!existsSync(name)){
    const run=spawnSync(process.execPath,['tests/m04-c/accept.mjs',mode,name],{cwd:repo,
      windowsHide:true,stdio:'inherit',env:{...process.env,M04C_SOURCE:source,M04C_STOCK:stock,
        GOMAXPROCS:'1',UV_THREADPOOL_SIZE:'1',RAYON_NUM_THREADS:'1'}});
    if(run.error)throw run.error;
    assert.equal(run.status,0);
  }
  const report=json(name);
  assert.equal(report.status,'PASS_NATIVE');assert.equal(report.mode,mode);
  assert.equal(report.source['src/main.ts'],code.main);
  assert.equal(report.source['studio/forge/m04-c-cottages.json']??null,code.recipe);
  assert.equal(report.source['studio/forge/settlement-trial.ts'],code.settlement);
  for(const [path,pin] of Object.entries(report.source))assert.equal(sha(read(join(source,path))),pin);
  return report;
}
const original=one('stock'),off=one('0'),on=one('1');
assert.deepEqual(off.routes.map(({waypoints,...row})=>row),clean.routes);
for(const k of ['routes','rapierBeforeWalk','rapierAfterWalk','bodiesAndColliders','afterRelease',
  'syntheticSaveKeysPreserved','versions'])assert.deepEqual(original[k],off[k],k);
for(const k of ['routes','identicalFixedSteps','rapierBeforeWalk','rapierAfterWalk','bodiesAndColliders',
  'afterRelease','syntheticSaveKeysPreserved','versions','source'])assert.deepEqual(off[k],on[k],k);
assert.equal(off.recipes.length,0);assert.equal(on.recipes.length,json(join(candidate,'studio/forge/m04-c-cottages.json')).lots.length);
const receipt={status:'PASS_WEB_SOURCE_NATIVE_PAIR',lane:web.lane,world:web.world,layer:web.layer,
  target:web.target,stockSource:clean.source,foundationOrder:original.foundationOrder,builds:{stock:web.bundles.stock.sha256,off:web.bundles.off.sha256,on:web.bundles.on.sha256},source:on.source,versions:on.versions,
  bodiesAndColliders:on.bodiesAndColliders,afterRelease:on.afterRelease,rapierBeforeWalk:on.rapierBeforeWalk,
  rapierAfterWalk:on.rapierAfterWalk,syntheticSaveKeysPreserved:on.syntheticSaveKeysPreserved,
  identicalFixedSteps:on.identicalFixedSteps,routes:on.routes.map(({waypoints,...row})=>row),
  lots:on.recipes.map(({id,tile,mesh,screen,role,sourceAsset,matrix,scale,pivot,trace})=>
    ({id,tile,mesh,screen,role,sourceAsset,matrix,scale,pivot,levels:trace.filter(r=>r.stats)})),
  scope:'Native WorldCore and Forge on staged source. No renderer, train dispatch, signing or client storage.',
  browser:'NOT RUN',android:'NOT RUN'};
if(file)save(file,receipt);
console.log(receipt.status,web.target,on.identicalFixedSteps,on.bodiesAndColliders);
