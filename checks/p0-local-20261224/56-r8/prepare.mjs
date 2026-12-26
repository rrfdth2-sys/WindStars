// All writes are confined to a new private directory. Recreate R8 + 55 from
// the checked-in recipe, then apply only the mobile leaf allowlist.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFileSync,lstatSync,readdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
assert.equal(process.argv.length,4,'node prepare.mjs CLEAN_R8 NEW_DIRECTORY');
const clean=resolve(process.argv[2]),out=resolve(process.argv[3]),root=join(out,'candidate');
const file=name=>fileURLToPath(new URL(name,import.meta.url));
const sha=b=>createHash('sha256').update(b).digest('hex');
const read=name=>readFileSync(name,'utf8').replace(/\r\n/g,'\n');
const previous=file('../55-r8/prepare.mjs');
assert.equal(sha(read(previous)),'2f643016f181bbdf3c4c9b457d120ec3e0d7a899691acbe8d48d0d03ff7a1212');
const prior=JSON.parse(execFileSync(process.execPath,[previous,clean,out],{encoding:'utf8'}));
assert.equal(prior.candidate,'b8f49a3954f40d2b6a103e8e7d50f17963777da05a991007cca99c1ae03ad149');
const patch=read(file('query56.patch'));
const env={...process.env,GIT_CEILING_DIRECTORIES:out};
for(const k of ['GIT_DIR','GIT_WORK_TREE','GIT_INDEX_FILE'])delete env[k];
const apply=(...options)=>execFileSync('git',['-c','core.autocrlf=false','apply','--whitespace=error-all',...options,'-'],
  {cwd:root,env,input:patch,encoding:'utf8'});
const allow=['src/world/p0-query56.ts','src/world/local-index.ts','src/world/p0-dock55.ts','src/world/sealed-cells.ts',
  'src/cartography/m02-transfer-native-fixture.ts'];
assert.equal(sha(read(join(root,allow.at(-1)))),'98b5f7dc9a7a5dc2ecba953748fe9f2935a8c513721c60bcbd104a3c748e7cf7');
assert.deepEqual(apply('--numstat').trim().split('\n').map(line=>line.split('\t')[2]),allow);
apply('--check');apply();apply('--check','--reverse');
const inventory=dir=>{
  const list=['src','studio','tools','checks','tests'].flatMap(d=>
    readdirSync(join(dir,d),{recursive:true}).map(k=>d+'/'+k.replaceAll('\\','/')))
    .concat(['index.html','package.json','package-lock.json','tsconfig.json','vite.config.ts','vite.m02-world.config.ts','README.md','AGENTS.md'])
    .filter(k=>{const f=lstatSync(join(dir,k));assert(f.isDirectory()||f.isFile());return f.isFile()}).sort();
  const hash=createHash('sha256'),rows={};
  for(const k of list){const b=readFileSync(join(dir,k));hash.update(k+'\0').update(b).update('\0');rows[k]=sha(b)}
  return {digest:hash.digest('hex'),rows};
};
const orig=inventory(clean),stage=inventory(root);
assert.equal(orig.digest,prior.source);
const files=Object.fromEntries(Object.entries(stage.rows).filter(([k,h])=>orig.rows[k]!==h));
assert(Object.keys(orig.rows).every(k=>k in stage.rows));
assert.deepEqual(Object.keys(files).sort(),[...new Set([...Object.keys(prior.files),...allow])].sort());
for(const [k,v] of Object.entries(prior.files))if(!allow.includes(k))assert.equal(files[k],v);
console.log(JSON.stringify({scope:'R8 + opt-in P0-56, no input patch in source',inputs:prior.inputs,
  source:orig.digest,parentCandidate:prior.candidate,patch:sha(patch),candidate:stage.digest,
  sourceFiles:Object.keys(orig.rows).length,candidateFiles:Object.keys(stage.rows).length,changed:Object.keys(files).length,files},null,2));
