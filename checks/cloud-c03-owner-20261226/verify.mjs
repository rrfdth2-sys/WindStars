// Reproduce the handoff using private source only. No Vite, browser or simulation.
import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {readFileSync as read,writeFileSync as write,cpSync,copyFileSync,mkdtempSync,
  existsSync,symlinkSync,mkdirSync,rmSync,readdirSync,lstatSync} from 'node:fs';
import {join,resolve,dirname} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';

process.umask(0o077);
assert.equal(process.argv.length,7,'verify.mjs CLEAN P056 M0248 M0248_TOUCH QUERY56_PATCH');
const [clean,p056,m0248,m0248Touch,query]=process.argv.slice(2).map(p=>resolve(p));
const here=dirname(fileURLToPath(import.meta.url)),tool=join(here,'control.mjs');
const m=JSON.parse(read(join(here,'manifest.json'))),sha=b=>createHash('sha256').update(b).digest('hex');
const q=read(query),vite='vite.m02-world.config.ts';
assert.equal(sha(q),m.query56);
const call=(...args)=>JSON.parse(execFileSync(process.execPath,[tool,...args],{encoding:'utf8'}));
const tmp=mkdtempSync(join(tmpdir(),'c03-handoff-'));
const env={PATH:process.env.PATH,GIT_CEILING_DIRECTORIES:tmp,GIT_CONFIG_GLOBAL:'/dev/null',GIT_CONFIG_NOSYSTEM:'1'};
const git=(cwd,...args)=>execFileSync('git',['apply','--whitespace=error-all',...args,'-'],{cwd,input:q,env,encoding:'utf8'});
const tree=(root,k)=>read(join(root,'src',k));
const rejected=[];
function reject(name,reason,...args){
  const result=spawnSync(process.execPath,[tool,...args],{encoding:'utf8'});
  assert.equal(result.status,1,name);
  assert(result.stderr.includes(reason),name+' unexpected failure: '+result.stderr.slice(0,200));
  rejected.push(name);
}
function combine(key,root){
  const dir=join(tmp,key);mkdirSync(dir);
  cpSync(join(root,'src'),join(dir,'src'),{recursive:true});
  copyFileSync(join(root,vite),join(dir,vite));
  assert.deepEqual(git(dir,'--numstat').trim().split('\n').map(x=>x.split('\t')[2].slice(4)).sort(),m.queryFiles);
  git(dir,'--check');git(dir);
  for(const k of m.queryFiles)assert.deepEqual(tree(dir,k),tree(p056,k));
  git(dir,'-R','--check');git(dir,'-R');
  assert.equal(call('check',key==='joint'?'m0248':'m0248Touch',dir).roundTrip,true);
  git(dir);
  return dir;
}
// Same source digest convention as the owner's 829-file R8 baseline.
// Read non-src inputs in place, including the original build configuration.
function full(src,base){
  const list=['src','studio','tools','checks','tests'].flatMap(d=>readdirSync(join(d==='src'?src:base,d),
    {recursive:true}).map(k=>d+'/'+k.replaceAll('\\','/'))).concat(['index.html','package.json','package-lock.json',
    'tsconfig.json','vite.config.ts',vite,'README.md','AGENTS.md']).sort();
  let files=0;const h=createHash('sha256');
  for(const k of list){
    const p=join(k.startsWith('src/')?src:base,k),s=lstatSync(p);
    if(s.isDirectory())continue;
    assert(s.isFile());files++;
    h.update(k+'\0').update(read(p)).update('\0');
  }
  return {files,sha256:h.digest('hex')};
}
try{
  const results=[];
  for(const [key,root] of Object.entries({clean,p056,m0248,m0248Touch})){
    results.push(call('check',key,root));
    assert.equal(full(root,root).sha256,m.lanes[key].full);
  }
  const joint=combine('joint',m0248),jointTouch=combine('jointTouch',m0248Touch);
  for(const [key,root] of Object.entries({joint,jointTouch})){
    assert.equal(full(root,m0248).sha256,m.lanes[key].full);
    const out=join(tmp,key+'-out'),back=join(tmp,key+'-back');
    results.push(call('apply',key,root,out),call('rollback',key,out,back));
    assert.equal(full(back,m0248).sha256,m.lanes[key].full);
    assert.deepEqual(read(join(back,vite)),read(join(root,vite)));
  }
  const out=join(tmp,'joint-out'),tagged=join(tmp,'jointTouch-out');
  const host=full(out,m0248);assert.deepEqual(host,full(tagged,m0248));
  for(const k of m.queryFiles)assert.deepEqual(tree(out,k),tree(p056,k));
  for(const k of ['core/u01-v2-copy.ts','core/save.ts','cartography/active.ts','cartography/m02-dual-entry.ts',
      'cartography/m02-unified-yard.local.ts','physics.ts','animation/beats.ts'])assert.deepEqual(tree(out,k),tree(m0248,k));
  const lines=root=>tree(root,'main.ts').toString().split('\n').filter(s=>
    /prepareV2Copy|VITE_WS_PRIVATE_M02_R8_COACH|armSealedCells|serviceWorker|dataset.ready/.test(s));
  assert(lines(out).length>=9);assert.deepEqual(lines(out),lines(m0248));
  const input=read(join(here,'../cloud-c03-world-motion-20261224/input-ownership.patch'));
  const dup=spawnSync('git',['apply','--check','-'],{cwd:joint,input,env,encoding:'utf8'});
  assert.equal(dup.status,1);assert(dup.stderr.includes('src/main.ts'));
  rejected.push('duplicate input-ownership');
  const absent=join(tmp,'must-not-exist');
  reject('duplicate overlay','STOP already applied','apply','joint',out,absent);
  reject('wrong rollback profile','STOP rollback profile conflict','rollback','jointTouch',out,absent);
  reject('wrong source profile','STOP src conflict','apply','joint',jointTouch,absent);
  reject('destination exists','EEXIST','apply','joint',joint,tagged);
  for(const k of ['main.ts','style.css',m.coach.service,'world/p0-query56.ts']){
    const f=join(joint,'src',k),old=read(f);
    write(f,Buffer.concat([old,Buffer.from('\n')]));
    reject('drift '+k,'STOP src conflict','apply','joint',joint,absent);
    write(f,old);
  }
  write(join(joint,vite),'\n',{flag:'a'});
  reject('Vite config drift','STOP checksum conflict','apply','joint',joint,absent);
  assert(!existsSync(absent));
  for(const k of ['node_modules','studio','checks','tsconfig.json'])symlinkSync(join(m0248,k),join(out,k));
  const req=createRequire(join(out,'package.json')),postcss=req('postcss'),esbuild=req('esbuild');
  const css=tree(out,'style.css').toString(),selectors=[];
  postcss.parse(css).walkRules(r=>{if(r.selector.includes('#m02-unified-yard-controls'))selectors.push(r.selector)});
  assert.equal(selectors.length,22);assert(selectors.every(s=>s.includes('.m02-coach-panel')));
  const compiled=esbuild.transformSync(css,{loader:'css',minify:true,target:'chrome110'});
  assert.equal(compiled.warnings.length,0);
  const ts=JSON.parse(read(join(out,'tsconfig.json')));
  assert(ts.compilerOptions.strict&&ts.include.includes('studio')&&ts.include.includes('src'));
  execFileSync(process.execPath,['node_modules/typescript/bin/tsc','--noEmit','--pretty','false'],{cwd:out});
  const checksums=Object.fromEntries(['control.mjs','manifest.json','overlay.patch','verify.mjs'].map(k=>[k,sha(read(join(here,k)))]));
  console.log(JSON.stringify({checksums,results,host,query56Files:m.queryFiles.length,queryReversed:true,
    preservedEntryLines:lines(out).length,guardedSelectors:selectors.length,cssWarnings:compiled.warnings.length,
    postcss:postcss().version,esbuild:esbuild.version,typescript:req('typescript').version,strictNoEmit:'PASS',
    rejected,combinedWeb:'NOT RUN',combinedGameplay:'NOT RUN',android:'NOT RUN'},null,2));
}finally{rmSync(tmp,{recursive:true,force:true});}
