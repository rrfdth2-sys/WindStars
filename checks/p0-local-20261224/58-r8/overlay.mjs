// Materialize only the two changed TS files, outside WORK57. Nothing is written to the installation.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {mkdirSync,readFileSync,writeFileSync,realpathSync} from 'node:fs';
import {join,resolve,relative,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {load,sub,sha,read,json,save,here,digest,prod} from './host.mjs';

export const files={
  'src/world/p0-owner53.ts':['97643ca035edba1b291da3b33f5b489ad444541f37d1f5d23ded46fbab2f9fc2','ef98b2ee45197949066ccc7564eedf85ad7563c1aeb6b9fdbc14e5bb85a01b23'],
  'studio/forge/p0-playable-guarded.ts':['137fd7ce41d027ea7200b0f2d6592b1591b7f54252b4e32a4a4cdff3b41421d5','e1ec48e3ac1f2f34811368d5a5fc350fedc4fb02d0e678f1328e93a57ddf1a1e']
};
export function view(env,out){
  const {root,src}=env,hash=createHash('sha256');
  assert.equal(src.sha256,digest);
  for(const [key,id] of Object.entries(src.files).sort(([a],[b])=>a<b?-1:a>b?1:0)){
    const changed=Object.hasOwn(files,key);
    const bytes=readFileSync(join(changed?out:root,key));
    if(changed)assert.equal(id,files[key][0]);
    assert.equal(sha(bytes),changed?files[key][1]:id,key);
    hash.update(key+'\0').update(bytes).update('\0');
  }
  return hash.digest('hex');
}
export function install(env,out){
  const {root,src,baseEnv}=env;
  const patch=join(here,'player58.patch');
  const patchSHA=sha(readFileSync(patch));
  assert.equal(patchSHA,'ed12f4a1baffa33c3ddea9077e98584c68a5da8d6243bbad9583a64ffe14b623');
  const rel=relative(realpathSync(dirname(root)),realpathSync(dirname(out)));
  assert(rel==='..'||rel.startsWith('../'));
  mkdirSync(out,{mode:0o700});
  for(const k of Object.keys(files)){
    const path=join(out,k);
    mkdirSync(dirname(path),{recursive:true});
    writeFileSync(path,readFileSync(join(root,k)),{flag:'wx'});
  }
  const git=(...args)=>execFileSync('git',['apply',...args,patch],{cwd:out,env:baseEnv()});
  git('--check');git();
  const candidate=view(env,out);
  git('-R','--check');git('-R');
  for(const k of Object.keys(files))assert.equal(sha(readFileSync(join(out,k))),files[k][0]);
  git();assert.equal(view(env,out),candidate);

  // Preserve the real module filenames and resolution. Only the two read results differ.
  const req=createRequire(join(root,'package.json')),ts=req('typescript');
  const cfg=ts.readConfigFile(join(root,'tsconfig.json'),ts.sys.readFile);
  assert(!cfg.error);
  const parsed=ts.parseJsonConfigFileContent(cfg.config,ts.sys,root,{noEmit:true});
  assert(parsed.options.strict&&parsed.errors.length===0);
  const host=ts.createCompilerHost(parsed.options),readTS=host.readFile;
  const seen=new Set();
  host.readFile=(p)=>{
    const key=relative(root,p).replaceAll('\\','/');
    if(!Object.hasOwn(files,key))return readTS.call(host,p);
    seen.add(key);return read(join(out,key));
  };
  const project=ts.createProgram(parsed.fileNames,parsed.options,host);
  const errors=ts.getPreEmitDiagnostics(project);
  if(errors.length)throw Error(ts.formatDiagnostics(errors.slice(0,12),host));
  assert.deepEqual([...seen].sort(),Object.keys(files).sort());
  const proof={source:digest,webReference:prod,sourceCount:src.count,candidate,files,patchSHA,reverse:true,replay:true,
    typecheck:{node:process.version,typescript:ts.version,strict:true,skipLibCheck:parsed.options.skipLibCheck,
      roots:parsed.fileNames.length,diagnostics:errors.length,emit:false}};
  save(join(out,'overlay.json'),proof);return proof;
}
export function useOverlay(code,env,variant,dir){
  assert(['original','off','on'].includes(variant));
  const candidate=variant==='original'?digest:view(env,dir);
  if(variant==='original')return code;
  assert.equal(candidate,json(join(dir,'overlay.json')).candidate);
  const marker='const report = {lane,source:"'+digest+'",';
  code=sub(code,marker,'const report = {lane,source:"'+candidate+'",');
  if(variant==='on')code=sub(code,'const v = await createServer({',
    "flags.PRIVATE_P0_FORGE_58='1';\nconst v = await createServer({");
  return sub(code,'  plugins: [',[
    '  plugins: [{name:"two-file-overlay",enforce:"pre",load(id){',
    '    const expected='+JSON.stringify(files)+';',
    '    for(const [key,ids] of Object.entries(expected))if(id===join(root,key)){',
    '      assert.equal(sha(read(id)),ids[0]);',
    '      const data=read(join('+JSON.stringify(dir)+',key),"utf8");assert.equal(sha(data),ids[1]);',
    '      (report.overlay??={})[key]=ids[1];return data;',
    '    }',
    '    return null;',
    '  }},'
  ].join('\n'));
}
if(fileURLToPath(import.meta.url)===resolve(process.argv[1])){
  assert.equal(process.argv.length,7,'node overlay.mjs CHECKS57 WORK57 RECOVERY SYNTHETIC_SEED NEW_OVERLAY');
  const [checks,work,rec,seed,out]=process.argv.slice(2).map(x=>resolve(x));
  console.log(JSON.stringify(install(await load(checks,work,rec,seed),out)));
}
