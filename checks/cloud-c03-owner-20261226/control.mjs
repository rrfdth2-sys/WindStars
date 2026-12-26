// Node 24 + Git. Inputs are read-only. Publish only to a fresh directory.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFileSync as read,writeFileSync as write,mkdirSync,mkdtempSync,rmSync,
  readdirSync,lstatSync,realpathSync,existsSync} from 'node:fs';
import {basename,dirname,join,resolve,sep} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';

process.umask(0o077);
const here=dirname(fileURLToPath(import.meta.url));
const sha=b=>createHash('sha256').update(b).digest('hex');
function pinned(path,hash){
  const b=read(path);
  assert.equal(sha(b),hash,'STOP checksum conflict: '+basename(path));
  return b;
}
const m=JSON.parse(pinned(join(here,'manifest.json'),'a661dfd6bddfbeb2674b39f17701ce7da4eb139a4d66574144eb3ac69b59d793'));
const [mode,key,path,dest,...extra]=process.argv.slice(2);
assert(['check','apply','rollback'].includes(mode)&&Object.hasOwn(m.lanes,key)&&path&&
  (mode==='check'?!dest:dest)&&!extra.length,'control.mjs check|apply|rollback PROFILE SOURCE [NEW_DIR]');
const lane=m.lanes[key],reverse=mode==='rollback',root=realpathSync(path);
const vite='vite.m02-world.config.ts',tag='c03-origin.json',service=m.coach.service;
const stamp={profile:key,overlay:m.overlaySHA256,before:lane.before,after:lane.after};
if(reverse)assert.deepEqual(JSON.parse(read(join(root,tag))),stamp,'STOP rollback profile conflict');
else assert(!existsSync(join(root,tag)),'STOP already applied');
const config=pinned(join(root,vite),lane.vite);
const gitRoot=resolve(here,'../..');
const anchor=JSON.parse(pinned(join(gitRoot,m.anchor),m.anchorSHA256));
assert.deepEqual(anchor.order.map(x=>basename(x.path)),m.order);
const steps=anchor.order.map(x=>pinned(join(gitRoot,x.path),x.sha256));
const overlay=pinned(join(here,'overlay.patch'),m.overlaySHA256);
const hash=files=>sha(JSON.stringify(Object.keys(files).sort().map(k=>[k,sha(files[k])])));
function inventory(dir){
  const src=join(dir,'src');
  assert(lstatSync(src).isDirectory(),'STOP expected src directory');
  const files={};
  for(const k of readdirSync(src,{recursive:true}).sort()){
    const file=join(src,k),s=lstatSync(file);
    if(s.isDirectory())continue;
    assert(s.isFile(),'STOP link or special file: '+k);
    files[k.replaceAll('\\','/')]=read(file);
  }
  return files;
}
const files=inventory(root);
assert.equal(hash(files),reverse?lane.after:lane.before,'STOP src conflict: '+key);
assert.equal(Object.keys(files).length,lane.files);
const keys=m.files.filter(k=>k!==service||lane.inputPresent);
const expected=keys.filter(k=>!lane.layoutPresent||!['style.css',service].includes(k));
const scratch=mkdtempSync(join(tmpdir(),'c03-owner-check-'));
const env={PATH:process.env.PATH,GIT_CEILING_DIRECTORIES:dirname(scratch),GIT_CONFIG_NOSYSTEM:'1',GIT_CONFIG_GLOBAL:'/dev/null'};
function apply(bytes,back=false,filter=[]){
  for(const test of [true,false])execFileSync('git',['-c','core.autocrlf=false','apply','--whitespace=error-all',
    ...filter,...(back?['-R']:[]),...(test?['--check']:[]),'-'],{cwd:scratch,env,input:bytes});
}
function save(dir,k,bytes){
  const p=join(dir,'src',k);
  mkdirSync(dirname(p),{recursive:true});
  write(p,bytes,{flag:'wx'});
}
function compact(back){
  // A pre-tagged coach must keep its own layout on rollback.
  const filter=lane.inputPresent&&!lane.layoutPresent?[]:['--exclude=src/style.css','--exclude=src/'+service];
  if(!back&&!lane.inputPresent){apply(steps[0]);apply(steps[9]);}
  apply(overlay,back,filter);
  if(back&&!lane.inputPresent){apply(steps[9],true);apply(steps[0],true);}
}
function replay(){
  // Independent reconstruction of the exact 11 ordered inputs, including M02 touch.mjs.
  for(const [i,b] of steps.entries()){
    if(i===0&&lane.inputPresent){apply(b,true);apply(b);continue;}
    if(i===9&&lane.inputPresent){
      if(lane.layoutPresent)continue;
      const file=join(scratch,'src',service);
      const raw=pinned(file,m.coach.before).toString();
      const id='ui.id="m02-unified-yard-controls";';
      const marked=raw.replace(id,id+'ui.className="m02-coach-panel";');
      assert.equal(sha(marked),m.coach.after);
      write(file,marked);
      const css=b.toString().replaceAll('.yard-mobile-presentation)', '.yard-mobile-presentation, .m02-coach-panel)')
        .replaceAll('#m02-unified-yard-controls > ','#m02-unified-yard-controls:where(:not(.m02-coach-panel)) > ');
      assert.equal(sha(css),m.coach.layout);
      apply(css);continue;
    }
    apply(b);
  }
}
try{
  for(const k of keys)save(scratch,k,files[k]);
  const start=inventory(scratch);
  if(reverse)compact(true);
  const before=inventory(scratch);
  compact(false);
  const after=inventory(scratch);
  assert.equal(hash({...files,...before}),lane.before);
  assert.equal(hash({...files,...after}),lane.after);
  assert.deepEqual(reverse?after:before,start);
  assert.deepEqual(Object.keys(after).filter(k=>!after[k].equals(before[k])),expected);
  assert.equal(sha(before['main.ts']),lane.mainBefore);
  assert.equal(sha(after['main.ts']),lane.mainAfter);
  if(lane.inputPresent){
    assert.equal(sha(after[service]),m.coach.after);
    assert.equal(sha(after['style.css']),m.coach.css);
    const rows=after['style.css'].toString().split('\n').filter(x=>x.includes('#m02-unified-yard-controls'));
    assert.equal(rows.length,m.coach.selectors);
    assert(rows.every(x=>x.includes('.m02-coach-panel')));
  }
  compact(true);assert.deepEqual(inventory(scratch),before);
  replay();assert.deepEqual(inventory(scratch),after);
  const result={...files,...(reverse?before:after)};
  if(dest){
    const out=join(realpathSync(dirname(resolve(dest))),basename(resolve(dest)));
    assert(out!==root&&!out.startsWith(root+sep),'STOP output inside source');
    mkdirSync(out,{mode:0o700}); // exclusive, never replace an existing directory
    for(const [k,b] of Object.entries(result))save(out,k,b);
    write(join(out,vite),config,{flag:'wx'});
    assert.deepEqual(inventory(out),result);
    pinned(join(out,vite),lane.vite);
    if(!reverse)write(join(out,tag),JSON.stringify(stamp,null,2)+'\n',{flag:'wx'});
  }
  console.log(JSON.stringify({mode,profile:key,changed:expected.length,src:hash(result),roundTrip:true,orderedReplay:true}));
}finally{rmSync(scratch,{recursive:true,force:true});}
