// All writes are confined to a new private directory. Recreate R8 + 54 from
// the checked-in recipe, then apply only the owner and observer allowlist.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,lstatSync,readdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
assert.equal(process.argv.length,4,'node prepare.mjs CLEAN_R8 NEW_DIRECTORY');
const clean=resolve(process.argv[2]),out=resolve(process.argv[3]),root=join(out,'candidate');
const file=name=>fileURLToPath(new URL(name,import.meta.url));
const sha=b=>createHash('sha256').update(b).digest('hex');
const read=name=>readFileSync(name,'utf8').replace(/\r\n/g,'\n');
const previous=file('../54-r8/prepare.mjs');
assert.equal(sha(read(previous)),'e5f20a011743b884c38cb01dfeec306ecf109c02be6f121151ab3160832a309e');
const prior=JSON.parse(execFileSync(process.execPath,[previous,clean,out],{encoding:'utf8'}));
assert.equal(prior.candidate,'4c2ac86149312fe31afb72d10bbd83eaec6e2ca683685f6e3557b2a1fef0d325');
const patch=read(file('owner55.patch'));
const env={...process.env,GIT_CEILING_DIRECTORIES:out};
for(const k of ['GIT_DIR','GIT_WORK_TREE','GIT_INDEX_FILE'])delete env[k];
const apply=(...options)=>execFileSync('git',['-c','core.autocrlf=false','apply','--whitespace=error-all',...options,'-'],
  {cwd:root,env,input:patch,encoding:'utf8'});
const allow=['src/world/p0-dock55.ts','src/world/p0-trace55.ts','src/world/p0-owner53.ts',
  'src/world/sealed-cells.ts','src/cartography/m02-unified-yard.local.ts'];
assert.deepEqual(apply('--numstat').trim().split('\n').map(line=>line.split('\t')[2]),allow);
apply('--check');apply();apply('--check','--reverse');
// Keep the private source out of the delta. Extend the existing meter only
// for TEST captures. Its original button, 10 s limit and UI are unchanged.
const meter='src/cartography/m02-full-world-perf.local.ts',path=join(root,meter);
let s=read(path);
assert.equal(sha(s),'2305fb9c727caf1c0232a485f66d3826f8a39b40a6435333e107d0d6aed4e205');
const sub=(a,b)=>{assert.equal(s.split(a).length,2);s=s.replace(a,()=>b)};
s='import {traceFrames55} from "../world/p0-trace55";\n'+s;
sub('let stepDepth=0;', 'let stepDepth=0;\n const trace=import.meta.env.VITE_WS_PRIVATE_P0_BENCH55==="1"?traceFrames55(world,canvas,()=>!!sample):null;');
sub('if(!active)return;if(document.hidden)', 'if(!active&&!trace)return;trace?.begin();if(document.hidden)');
sub('if(!active||!s)return;s.render=', 'if(!s)return;s.render=');
sub('frames.push(s);','trace?.end(s);if(!active)return;frames.push(s);');
writeFileSync(path,s);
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
assert.deepEqual(Object.keys(files).sort(),[...new Set([...Object.keys(prior.files),...allow,meter])].sort());
for(const [k,v] of Object.entries(prior.files))if(!allow.includes(k))assert.equal(files[k],v);
console.log(JSON.stringify({scope:'R8 + opt-in P0-55, no input patch in source',inputs:prior.inputs,
  source:orig.digest,parentCandidate:prior.candidate,patch:sha(patch),candidate:stage.digest,
  changed:Object.keys(files).length,files},null,2));
