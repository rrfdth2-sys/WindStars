// Check the loose recipes that ship next to the editor projects. The native
// scene-plan command must regenerate the same area without custom scene code.
import {join,resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {source,work,json,sha,digest,keep} from './bridge.mjs';

const cwd = join(work,'native-cli'), results=[];
for(const job of json(join(work,'batch.json')).results){
  const id=job.name;
  assert(/^[a-z][a-z0-9-]{1,23}$/.test(id));
  const file=join(work,id,'g04.recipe.json');
  const target=join(cwd,'.studio-build','scene-reviews',id);
  assert.equal(sha(file),job.recipeSHA256);
  const proc=spawnSync(process.execPath,['--max-old-space-size=460','--v8-pool-size=1',
      join(source,'tools/forge.mjs'),'scene-plan','-',file,id],
      {cwd,encoding:'utf8',windowsHide:true});
  if(proc.error) throw proc.error;
  if(proc.status!==0) throw Error('scene-plan exit '+proc.status+' '+proc.stderr.slice(0,500));
  const {out,report,state}=JSON.parse(proc.stdout);
  assert.equal(resolve(cwd,out),target);
  assert(['WRITTEN','UNCHANGED'].includes(state));
  assert.deepEqual(report,json(join(target,'review.json')));
  assert.equal(report.errors,0);
  assert.equal(report.held.length,0);
  const generated=json(join(target,'project.candidate.json'));
  const direct=json(join(work,id,'scene.project.json'));
  // The native recipe describes the area, while compose adds a reusable
  // prefab to the editor library. The rest of the project must be equal.
  assert.equal(generated.prefabs.length,0);
  assert.deepEqual(generated,{...direct,prefabs:[]});
  const districts=json(join(target,'districts.candidate.json'));
  assert.equal(digest(districts),job.districtSHA256);
  assert.equal(sha(file),job.recipeSHA256);
  results.push({name:id,nativeScenePlan:true,sourceUnchanged:true,errors:report.errors,gate:report.state,
    held:report.held.length,recipeSHA256:sha(file),districtSHA256:job.districtSHA256,groupMembers:job.grouped});
  console.log('SCENE PLAN',id,report.state,job.districtSHA256);
}
keep(join(work,'plans.json'),results);
