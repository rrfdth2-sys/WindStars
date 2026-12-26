// Create a reversible private working set using read-only original inputs.
// Only the three editable inputs are copied. All other source files stay unchanged.
import assert from 'node:assert/strict';
import {mkdirSync,readFileSync as read,copyFileSync,linkSync,symlinkSync,statSync} from 'node:fs';
import {resolve,dirname,join} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
process.umask(0o077);
const strict=process.argv.length===6&&process.argv[5]==='--proof';
assert(process.argv.length===5||strict,'node prepare.mjs CHECKS57 WORK65 NEW_DIR_ON_SAME_FILESYSTEM [--proof]');
const [c57,work,out]=process.argv.slice(2).map(p=>resolve(p));
const root=join(work,'coach'),dir=join(out,'candidate'),inputs=join(c57,'inputs.mjs');
const digest=f=>createHash('sha256').update(read(f)).digest('hex');
assert.equal(digest(inputs),'a2430837ec2f331132e46f5c5d8099816e08228e881c7d255349cad56bbb3262');
const {source,webInventory,baseEnv,save}=await import(pathToFileURL(inputs));
const base=source(root),web=webInventory(join(work,'web-coach')).manifest;
assert.equal(base.sha256,'e7e760101cc69290c3f646a91bc1e2a87b6508b70a48a72b2c2396f2835f9e3d');
assert.equal(web.sha256,'d310977ee054925ca7608f2a5bbb91c2ad0ceac30c3ae60be991dc331221b406');
const patch=fileURLToPath(new URL('coach-on-65.patch',import.meta.url));
const delta=['src/cartography/m02-coach-service.local.ts','src/world/p0-coach67.ts','src/world/p0-dock55.ts','src/world/p0-owner53.ts'];
assert.deepEqual([...read(patch,'utf8').matchAll(/^diff --git a\/(\S+) b\/\1$/gm)].map(m=>m[1]),delta);
mkdirSync(out);mkdirSync(dir);
assert.equal(statSync(root).dev,statSync(dir).dev,'use a new directory on the same filesystem');
for(const [rel] of Object.entries(base.files)){
 const p=join(dir,rel);mkdirSync(dirname(p),{recursive:true});
 (delta.includes(rel)?copyFileSync:linkSync)(join(root,rel),p);
}
symlinkSync(join(root,'node_modules'),join(dir,'node_modules'),'dir');
const env=baseEnv(),run=(cmd,args)=>execFileSync(cmd,args,{cwd:dir,env,encoding:'utf8'});
const extra=fileURLToPath(new URL('proof-on-67.patch',import.meta.url));
const apply=(...flags)=>{
  const patches=!strict?[patch]:flags.includes('-R')?[extra,patch]:[patch,extra];
  for(const p of patches){
    run('git',['apply','--whitespace=error-all',...flags,'--check',p]);
    run('git',['apply','--whitespace=error-all',...flags,p]);
  }
};
assert.equal(source(dir).sha256,base.sha256);
apply();
const next=source(dir);
assert.equal(next.count,849);
assert.deepEqual(Object.keys(next.files).filter(k=>next.files[k]!==base.files[k]).sort(),delta);
apply('-R');assert.deepEqual(source(dir),base);
apply();assert.deepEqual(source(dir),next);
run(process.execPath,['node_modules/typescript/bin/tsc','--noEmit','-p','tsconfig.json']);
const tests=JSON.parse(run(process.execPath,['tests/u01-v2-scope.mjs']));
assert.equal(tests.status,'PASS');assert.equal(tests.cases.length,30);
assert.deepEqual(source(dir),next);assert.deepEqual(source(root),base);
const result={base:base.sha256,web:web.sha256,patch:digest(patch),...(strict?{proof:digest(extra)}:{}),candidate:next.sha256,originalFiles:base.count,
  changed:delta.map(path=>({path,before:base.files[path]??null,after:next.files[path]})),
  forwardReverseForward:true,untouched:base.count-3,typecheck:true,saveCases:tests.cases.length,node:process.version};
save(join(out,'stage.json'),result);
console.log(result);

