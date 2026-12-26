// Prepare a six-file virtual view. Original private installation and 58.1 stay read-only.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,realpathSync} from 'node:fs';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {join,resolve,relative,dirname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
process.umask(0o077);
assert.equal(process.argv.length,9,'node prepare.mjs PROFILE58 OVERLAY58 CHECKS57 WORK57 RECOVERY SEED NEW_OUTPUT');
const [profile,prior,checks,work,rec,seed,out]=process.argv.slice(2).map(x=>resolve(x));
const local=dirname(fileURLToPath(import.meta.url));
const sha=x=>createHash('sha256').update(x).digest('hex');
const hashes={host:'4099f4420a26fd040a8663fa4b5ae0368692c668edaeb9a65c2f9844d9b81666',
 overlay:'98071855350d9a91d9c617ae754a5f6dc082cc0521b4341765e454abcddea74d',
 meter:'359cda78922c11a8a31a0df99ec60bb5d1001a9bd477716e8125134552e0e33f',
 native:'27e590fddde8f89e95093ff621a3afe39180c1afb1399c5ad19f92f8fc96dd6b',
 field:'b2480fd499dd25663754ba0e24dfbf44b2d15252406b142cb0357300d1657c0b'};
const scripts={};
for(const [k,id] of Object.entries(hashes)){
  const s=readFileSync(join(profile,k+'.mjs'),'utf8');
  assert.equal(sha(s),id);scripts[k]=s;
}
const {load,sub,save,read,prod}=await import(pathToFileURL(join(profile,'host.mjs')));
const {view,files:original}=await import(pathToFileURL(join(profile,'overlay.mjs')));
const env=await load(checks,work,rec,seed);
const {root,src,baseEnv}=env;
const before=view(env,prior);
assert.equal(before,'bc7a57f7d739273a75e8987e0f77e56352bf1e166947f25d6e364172efaad3c8');
for(const x of [work,rec,prior,profile,checks]){
  const rel=relative(realpathSync(x),realpathSync(dirname(out)));
  assert(rel==='..'||rel.startsWith('../'),'isolated private output only');
}
const changed=['src/world/solver-regions.ts','src/world/sealed-cells.ts','src/physics.ts','src/cartography/m02-loaded-field-preview.ts'];
const keys=[...new Set([...Object.keys(original),...changed])];
const patch=join(local,'static60.patch'),patchSHA=sha(readFileSync(patch));
const files={},refs={};
mkdirSync(out,{mode:0o700});
const put=(name,data)=>writeFileSync(join(out,name),data,{flag:'wx',mode:0o600});
for(const key of keys){
  mkdirSync(dirname(join(out,key)),{recursive:true});
  const data=readFileSync(join(Object.hasOwn(original,key)?prior:root,key));
  refs[key]=sha(data);
  put(key,data);
}
const git=(...args)=>execFileSync('git',['apply',...args,patch],{cwd:out,env:baseEnv()});
git('--check');git();
for(const key of keys){
  const id=sha(readFileSync(join(out,key)));
  assert.equal(id!==refs[key],changed.includes(key));files[key]=[src.files[key],id];
}
git('-R','--check');git('-R');
for(const key of keys)assert.equal(sha(readFileSync(join(out,key))),refs[key]);
git();
for(const key of keys)assert.equal(sha(readFileSync(join(out,key))),files[key][1]);
const {overlay}=scripts,start=overlay.indexOf('export const files='),end=overlay.indexOf('export function view');
assert(start>0&&end>start);
let adapter=overlay.slice(0,start)+'export const files='+JSON.stringify(files,null,2)+';\n'+
  overlay.slice(end,overlay.indexOf('export function install'))+overlay.slice(overlay.indexOf('export function useOverlay'),overlay.indexOf('if(fileURLToPath(import.meta.url)==='));
adapter=sub(adapter,"flags.PRIVATE_P0_FORGE_58='1';","flags.PRIVATE_P0_FORGE_58='1';flags.PRIVATE_P0_STATIC_60='1';")
 .replaceAll('four-file-overlay','static60-overlay');
put('overlay.mjs',adapter);
put('host.mjs',scripts.host);put('native.mjs',scripts.native);put('field.mjs',scripts.field);
put('meter.mjs',sub(scripts.meter,'tick:i,active:s.active,','tick:i,count:w.colliders.len(),extra:z.static60,active:s.active,'));
const candidate=(await import(pathToFileURL(join(out,'overlay.mjs')))).view(env,out);
const ts=createRequire(join(root,'package.json'))('typescript');
const cfg=ts.readConfigFile(join(root,'tsconfig.json'),ts.sys.readFile);assert(!cfg.error);
const parsed=ts.parseJsonConfigFileContent(cfg.config,ts.sys,root,{noEmit:true});
assert(parsed.options.strict&&parsed.errors.length===0);
const host=ts.createCompilerHost(parsed.options),readTS=host.readFile,seen=new Set();
host.readFile=p=>{
  const key=relative(root,p).replaceAll('\\','/');
  if(!Object.hasOwn(files,key))return readTS.call(host,p);
  seen.add(key);return read(join(out,key));
};
const project=ts.createProgram(parsed.fileNames,parsed.options,host);
const errors=ts.getPreEmitDiagnostics(project);
if(errors.length)throw Error(ts.formatDiagnostics(errors.slice(0,12),host));
assert.deepEqual([...seen].sort(),keys.slice().sort());
assert.equal(view(env,prior),before);
const proof={original:src.sha256,before,webReference:prod,sourceCount:src.count,candidate,files,changed,
  patchSHA,bytes:readFileSync(patch).length,reverse:true,replay:true,inputsUnchanged:true,
  typecheck:{node:process.version,typescript:ts.version,strict:true,skipLibCheck:parsed.options.skipLibCheck,
    roots:parsed.fileNames.length,diagnostics:errors.length,emit:false}};
save(join(out,'overlay.json'),proof);console.log(JSON.stringify(proof));
