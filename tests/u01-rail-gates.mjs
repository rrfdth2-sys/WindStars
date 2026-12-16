// U01 D: exercise only the private composition boundary. No scene claim.
import assert from 'node:assert/strict';
import {readFileSync as read, mkdtempSync, writeFileSync as write,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {railRecipe} from '../tools/u01-rail-mount.mjs';
const field='5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4';
const home='studio/examples/m02',temp=mkdtempSync(join(tmpdir(),'u01-guards-')),negative=[];
const reject=(name,fn,pattern)=>{assert.throws(fn,pattern);negative.push(name)};
try {
  Object.assign(process.env,{WS_U01_JOINT:'1',WS_M02_DUAL:'1',WS_M02_THROUGH:'1',
    WS_M02_TEMPLATE:'',WS_M02_TEMPLATE_OBSTRUCTION:''});
  assert.equal(railRecipe(field,home,''),undefined);
  const approved=railRecipe(field,home,'1');
  assert.equal(approved.length,3);
  reject('unknown selector',()=>railRecipe(field,home,'auto'),/private/);
  for(const key of ['WS_U01_JOINT','WS_M02_DUAL','WS_M02_THROUGH']){
    process.env[key]='';reject('absent '+key,()=>railRecipe(field,home,'1'),/private/);process.env[key]='1';
  }
  process.env.WS_M02_TEMPLATE='hillside';
  reject('isolated layout mixed in',()=>railRecipe(field,home,'1'),/private/);
  process.env.WS_M02_TEMPLATE='';
  reject('other sampled district',()=>railRecipe('0'.repeat(64),home,'1'),assert.AssertionError);
  const inputs=['ridge-tide.manifest',...approved.flatMap(p=>[p.name+'.route',p.name+'.earthwork'])];
  for(const p of inputs)write(join(temp,p+'.json'),read(join(home,p+'.json')),{flag:'wx'});
  reject('absent terrain file',()=>railRecipe(field,join(temp,'absent'),'1'),/ENOENT/);
  for(const p of inputs){
    const f=join(temp,p+'.json'), b=read(f);
    write(f,Buffer.concat([b,Buffer.from(' ')]));
    reject('byte drift '+p,()=>railRecipe(field,temp,'1'),assert.AssertionError);
    write(f,b);
  }
  assert.deepEqual(railRecipe(field,temp,'1'),approved);
  console.log(JSON.stringify({scope:'L0 opt-in, surveyed byte pins and reversible composition only',
    recovered:true,negative},null,2));
}finally{
  // Only the seven test copies created above; no source or record deletions.
  rmSync(temp,{recursive:true,force:true});
}
