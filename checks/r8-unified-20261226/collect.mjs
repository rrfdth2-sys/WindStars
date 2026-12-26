// Populate a private input cache from an existing authorized checkout with the pinned Git objects.
// No checkout, network operation or prior build is needed.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {resolve,join} from 'node:path';
import {pin,checkedInput,baseEnv} from './inputs.mjs';
assert.equal(process.argv.length,4,'node collect.mjs LOCAL_GIT_REPOSITORY NEW_INPUT_CACHE');
process.umask(0o077);
const [repo,out]=process.argv.slice(2).map(k=>resolve(k));
const items=[];
for(const [name,{ref,path,blob}] of Object.entries(pin.inputs)){
  assert(/^[0-9a-f]{40}$/.test(ref)&&/^[\w.-]+$/.test(name));
  assert(path.startsWith('checks/')&&!path.includes('..'));
  const run=(...args)=>execFileSync('git',args,{cwd:repo,env:{...baseEnv(),GIT_NO_LAZY_FETCH:'1'},encoding:'utf8'});
  assert.equal(run('rev-parse',ref+':'+path).trim(),blob,name);
  items.push([name,run('cat-file','blob',blob)]);
}
mkdirSync(out);
for(const [name,data] of items){
  writeFileSync(join(out,name),data,{flag:'wx'});
  checkedInput(out,name);
}
console.log('Verified',items.length,'pinned inputs');
