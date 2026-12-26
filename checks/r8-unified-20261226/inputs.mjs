// WindStars R8-57. Inventory and isolated storage checks carried over from M02-48.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync as read,readdirSync,lstatSync,writeFileSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

export const here=dirname(fileURLToPath(import.meta.url));
export const sha=b=>createHash('sha256').update(b).digest('hex');
export const text=p=>read(p,'utf8');
export const json=p=>JSON.parse(read(p));
export const save=(p,v)=>writeFileSync(p,JSON.stringify(v,null,2)+'\n',{mode:0o600,flag:'wx'});
export function pinned(p,id){
  const b=text(p).replace(/\r\n/g,'\n');
  assert.equal(createHash('sha1').update('blob '+Buffer.byteLength(b)+'\0').update(b).digest('hex'),id,p);
  return b;
}
export function sub(s,a,b,n=1){
  assert.equal(s.split(a).length,n+1,'anchor: '+a);
  return s.replaceAll(a,()=>b);
}
export const pin=json(join(here,'pinned.json'));
export const seedSHA=pin.reference.syntheticSeed, origin=new URL(pin.origin).origin;
export const namespace=pin.prefix,slot=namespace+'windstars.save.2';
const originalWeb=pin.reference.web,recoveryPins=pin.recovery;
export function recovery(root){
  for(const [f,h] of Object.entries(recoveryPins))assert.equal(sha(read(join(root,f))),h,f);
  const ref=join(root,'c03-composite-r8-on');
  assert.equal(webInventory(ref).manifest.sha256,originalWeb);
  assert.equal(sha(read(ref+'.receipt.json')),pin.reference.receipt);
  return ref;
}
export function source(root){
  const entries=['src','studio','tools','checks','tests'].flatMap(d=>{
    assert(lstatSync(join(root,d)).isDirectory());
    return readdirSync(join(root,d),{recursive:true}).map(k=>d+'/'+k.replaceAll('\\','/'));
  }).concat(['index.html','package.json','package-lock.json','tsconfig.json','vite.config.ts','vite.m02-world.config.ts','README.md','AGENTS.md']).sort();
  const hash=createHash('sha256'),files={};
  for(const k of entries){
    const p=join(root,k),s=lstatSync(p);
    if(s.isDirectory())continue;
    assert(s.isFile(),k);
    const b=read(p);hash.update(k+'\0').update(b).update('\0');files[k]=sha(b);
  }
  return {files,count:Object.keys(files).length,sha256:hash.digest('hex')};
}
export const delta=(a,b)=>Object.fromEntries(Object.entries(b.files).filter(([k,v])=>a.files[k]!==v));
export function webInventory(dir){
  const files=readdirSync(dir,{recursive:true}).map(k=>k.replaceAll('\\','/')).sort().flatMap(name=>{
    const file=join(dir,name),s=lstatSync(file);assert(!s.isSymbolicLink(),name);
    return s.isFile()?[{name,bytes:s.size,sha256:sha(read(file))}]:[];
  });
  const manifest={files:files.length,bytes:files.reduce((s,x)=>s+x.bytes,0),sha256:sha(JSON.stringify(files))};
  const receipt=json(dir+'.receipt.json');
  assert.deepEqual(receipt.result,manifest);
  assert.equal(receipt.android,'NOT RUN');assert.equal(receipt.signing,'NOT RUN');
  const fixed=files.filter(f=>!f.name.startsWith('assets/')&&f.name!=='index.html');
  assert.equal(fixed.length,70);
  return {manifest,files,fixed,receipt:sha(read(dir+'.receipt.json'))};
}
// Keep only system essentials. No inherited WS, VITE, Node options, Git options or npm jobs.
export function baseEnv(){
  return {...Object.fromEntries(Object.entries(process.env).filter(([k])=>
    /^(PATH|HOME|TMP|TEMP|TMPDIR|LANG|LC_ALL|SystemRoot|USERPROFILE|WINDIR|COMSPEC|PATHEXT)$/i.test(k))),
    GOMAXPROCS:'2',GIT_CONFIG_NOSYSTEM:'1',GIT_CONFIG_GLOBAL:process.platform==='win32'?'NUL':'/dev/null'};
}
export function flags(mode='coach'){
  assert.equal(mode,'coach');
  const list=pin.flags;
  assert.equal(Object.keys(list).length,29);
  for(const [k,v] of Object.entries(list)){
    assert(/^(?:VITE_)?WS_[A-Z0-9_]+$/.test(k)&&v==='1',k);
    assert(!/COLD_COHORT|CO_INSTALL|M02_WALK_CLIMB|PRIVATE_R20|PRIVATE_M02_COACH/.test(k));
  }
  assert.equal(Object.keys(list).filter(k=>k.startsWith('VITE_WS_PRIVATE_P0_')).length,13);
  assert(list.VITE_WS_PRIVATE_P0_FORGE_56&&list.VITE_WS_PRIVATE_M02_R8_COACH);
  return {...list};
}
export function runtime(mode){
  return Object.fromEntries(Object.entries(flags(mode)).filter(([k])=>k.startsWith('VITE_WS_')).map(([k,v])=>[k.slice(8),v]));
}
export function checkedInput(dir,name){
  assert(Object.hasOwn(pin.inputs,name));
  return pinned(join(dir,name),pin.inputs[name].blob);
}
