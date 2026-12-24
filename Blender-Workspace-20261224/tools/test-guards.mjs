// Read-only regression tests. No new Blender file or browser is launched.
import {existsSync} from 'node:fs';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {inside,checkID,batch,generate} from './dispatch.mjs';
import {verify,sha,work,json} from './prepare.mjs';

const source=verify(),plan=inside('tools/scene-recipes.json'),sample=inside('blends/07_Forge_Villages.blend');
const idx=inside('forge/village-pair/studio-index.json');
assert(existsSync(sample)&&existsSync(idx)&&existsSync(inside('originals/liora.glb')));
const before=[plan,sample,idx].map(sha);
for(const k of ['NUL','com3','..','/tmp','foo/bar','../../inputs','c:','x','é-',undefined,'a'.repeat(36)])
  assert.throws(()=>checkID(k));
assert.equal(checkID('forest-2026'),'forest-2026');
for(const p of ['..','../inputs','/user/temp','cache/../../test','checks/..'])
  assert.throws(()=>inside(p));
assert.throws(()=>generate('village-pair','indigo',8,15,15,.95,'cool'));
assert.throws(()=>generate('scene-recipes','jade',5,8,78,1,'warm'));
for(const params of [['jade',24,1,1,1,'warm'],['jade',5,21,5,1,'warm'],['jade',1,1,0,1,'warm'],
    ['jade',1,1,200,.5,'warm'],['blue',1,2,3,.9,'cool'],['jade',1,1,1,.9,'red']]){
  assert.throws(()=>generate('invalid-params-check',...params));
}
assert(!existsSync(inside('tools/invalid-params-check.json')));
batch('scene-recipes');
const guard=spawnSync(process.execPath,['tools/dispatch.mjs','fresh'],{cwd:work,windowsHide:true,encoding:'utf8'});
assert(guard.status!==0&&guard.stderr.includes('Fresh needs a clean script-only folder.'));
assert.deepEqual([plan,sample,idx].map(sha),before);
assert.deepEqual(json(idx).source,source);
assert.deepEqual(verify(),source);
console.log('GUARDS PASS: IDs, directory bounds, parameters, immutable samples, completed batch reuse, fresh-run protection');
