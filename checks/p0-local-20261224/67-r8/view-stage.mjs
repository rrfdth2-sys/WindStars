// Apply only the optional presentation delta to a verified P0-67 candidate.
import {mkdirSync,readFileSync as read,copyFileSync,linkSync,symlinkSync} from 'node:fs';
import {resolve,dirname,join} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
process.umask(0o077);
const [c57,base,dir]=process.argv.slice(2).map(p=>resolve(p));
assert.equal(process.argv.length,5,'node view-stage.mjs CHECKS57 CANDIDATE NEW_VIEW_SOURCE');
const sha=f=>createHash('sha256').update(read(f)).digest('hex'),input=join(c57,'inputs.mjs');
assert.equal(sha(input),'a2430837ec2f331132e46f5c5d8099816e08228e881c7d255349cad56bbb3262');
const {source,baseEnv}=await import(pathToFileURL(input)),src=source(base);
assert.equal(src.sha256,JSON.parse(read(new URL('native.json',import.meta.url))).stage.candidate);
const files=['src/cartography/m02-coach-service.local.ts','src/cartography/m02-passenger-preview.ts'];
const patch=fileURLToPath(new URL('view-on-67.patch',import.meta.url));
assert.deepEqual([...read(patch,'utf8').matchAll(/^diff --git a\/(\S+) b\/\1$/gm)].map(m=>m[1]),files);
mkdirSync(dir);
for(const rel of Object.keys(src.files)){
 const dest=join(dir,rel);mkdirSync(dirname(dest),{recursive:true});
 (files.includes(rel)?copyFileSync:linkSync)(join(base,rel),dest);
}
symlinkSync(join(base,'node_modules'),join(dir,'node_modules'),'dir');
const run=(cmd,args)=>execFileSync(cmd,args,{cwd:dir,env:baseEnv(),stdio:'inherit'});
const apply=(...args)=>run('git',['apply','--whitespace=error-all',...args,patch]);
apply('--check');apply();
const next=source(dir);
assert.equal(next.count,src.count);
assert.deepEqual(Object.keys(next.files).filter(k=>src.files[k]!==next.files[k]).sort(),files);
apply('-R');assert.deepEqual(source(dir),src);
apply();assert.deepEqual(source(dir),next);
run(process.execPath,['node_modules/typescript/bin/tsc','--noEmit','-p','tsconfig.json']);
assert.deepEqual(source(base),src);assert.deepEqual(source(dir),next);
console.log('PASS reversible view-only delta',sha(patch),next.sha256);
