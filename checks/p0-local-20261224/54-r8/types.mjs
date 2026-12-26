// Typecheck the complete isolated candidate, including both src and studio.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join,resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
assert.equal(process.argv.length,4,'node types.mjs CANDIDATE SOURCE_RECEIPT');
const root=resolve(process.argv[2]);
const source=JSON.parse(readFileSync(process.argv[3]));
const file=name=>readFileSync(join(root,name));
const hash=name=>createHash('sha256').update(file(name)).digest('hex');
assert.equal(source.changed,17);
assert.equal(Object.keys(source.files).length,source.changed);
for(const [name,digest] of Object.entries(source.files)){
  assert(/^(src|studio)\/[\w./-]+\.ts$/.test(name)&&!name.includes('..'));
  assert.equal(hash(name),digest,name);
}
const versions=Object.fromEntries(['three','@types/three','@dimforge/rapier3d-compat',
  'typescript','vite','playwright','esbuild','@napi-rs/canvas'].map(k=>[k,JSON.parse(file('node_modules/'+k+'/package.json')).version]));
const ts=JSON.parse(file('tsconfig.json'));
assert(ts.compilerOptions.strict&&ts.include.includes('src')&&ts.include.includes('studio'));
const result=spawnSync(process.execPath,['node_modules/typescript/bin/tsc','--noEmit','--pretty','false'],{cwd:root,encoding:'utf8'});
if(result.status!==0)console.error((result.stderr+result.stdout).slice(0,2400));
assert.equal(result.status,0);assert(!result.stdout&&!result.stderr);
console.log(JSON.stringify({scope:'Full isolated R8 candidate, src and studio, tsc --noEmit',candidate:source.candidate,
  checkedDeltas:source.changed,strict:ts.compilerOptions.strict,skipLibCheck:ts.compilerOptions.skipLibCheck,
  tsconfig:hash('tsconfig.json'),node:process.version,versions,exit:result.status,outputBytes:0},null,2));
