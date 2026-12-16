// U01 D to G: exercise only the private composition boundary. No scene claim.
import assert from 'node:assert/strict';
import {readFileSync as read, mkdtempSync, writeFileSync as write,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {railRecipe} from '../tools/u01-rail-mount.mjs';
const field='5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4';
const home='studio/examples/m02',temp=mkdtempSync(join(tmpdir(),'u01-guards-')),negative=[];
const reject=(name,fn,pattern)=>{assert.throws(fn,pattern);negative.push(name)};
try {
  Object.assign(process.env,{WS_U01_G:'',WS_U01_MANUAL_LIFT:'',WS_U01_MANUAL_LIFT_UPPER:'',WS_U01_V2_COPY:'',WS_U01_JOINT:'1',WS_M02_DUAL:'1',WS_M02_THROUGH:'1',
    WS_M02_TEMPLATE:'',WS_M02_TEMPLATE_OBSTRUCTION:'',WS_U01_NORTH:'',WS_U01_SIGHT:''});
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
  process.env.WS_U01_NORTH='auto';
  reject('invalid extension selector',()=>railRecipe(field,home,'1'),/North Ring/);
  process.env.WS_U01_NORTH='1';
  reject('no parent service',()=>railRecipe(field,home,''),/North Ring/);
  const extended=railRecipe(field,home,'1');
  process.env.WS_U01_SIGHT='auto';
  reject('camera unrecognized',()=>railRecipe(field,home,'1'),/Rider sight/);
  process.env.WS_U01_SIGHT='1';process.env.WS_U01_NORTH='';
  reject('camera outside private extension',()=>railRecipe(field,home,'1'),/Rider sight/);
  process.env.WS_U01_NORTH='1';assert.deepEqual(railRecipe(field,home,'1'),extended);
  process.env.WS_U01_SIGHT='';
  assert.deepEqual(extended.slice(0,-1),approved);
  assert.equal(extended.at(-1).name,'north-ring');
  const inputs=['ridge-tide.manifest','north-ring.alignment',...extended.flatMap(p=>[p.name+'.route',p.name+'.earthwork'])];
  for(const p of inputs)write(join(temp,p+'.json'),read(join(home,p+'.json')),{flag:'wx'});
  reject('absent terrain file',()=>railRecipe(field,join(temp,'absent'),'1'),/ENOENT/);
  for(const p of inputs){
    const f=join(temp,p+'.json'), b=read(f);
    write(f,Buffer.concat([b,Buffer.from(' ')]));
    reject('byte drift '+p,()=>railRecipe(field,temp,'1'),assert.AssertionError);
    write(f,b);
  }
  assert.deepEqual(railRecipe(field,temp,'1'),extended);
  Object.assign(process.env,{WS_U01_G:'1',WS_U01_V2_COPY:'1',WS_U01_SIGHT:'1'});
  reject('missing G donor',()=>railRecipe(field,temp,'1'),/ENOENT/);
  const extensions=['silver-foothills.alignment','silver-foothills.route','silver-foothills.earthwork','jade-west-return.geometry'];
  for(const n of extensions)write(join(temp,n+'.json'),read(join(home,n+'.json')),{flag:'wx'});
  const candidate=()=>railRecipe(field,temp,'1'), expected=candidate();
  assert.deepEqual(expected.slice(0,4),extended);
  assert.deepEqual(expected.slice(4).map(p=>p.closed),['m02.silver-foothills.west','m02.jade-west-return.future-west']);
  for(const [key,value] of Object.entries({WS_U01_G:'auto',WS_U01_MANUAL_LIFT:'1',WS_U01_MANUAL_LIFT_UPPER:'1',
    WS_U01_V2_COPY:'',WS_U01_JOINT:'',WS_M02_THROUGH:'',WS_M02_DUAL:'',WS_U01_SIGHT:'',WS_U01_NORTH:'',
    WS_M02_TEMPLATE:'hillside',WS_M02_TEMPLATE_OBSTRUCTION:'1'})){
    const old=process.env[key];process.env[key]=value;reject('incompatible G '+key,candidate,assert.AssertionError);process.env[key]=old;
  }
  reject('G without regional assembly',()=>railRecipe(field,temp,''),assert.AssertionError);
  for(const n of extensions){
    const path=join(temp,n+'.json'),source=read(path),doc=JSON.parse(source);
    if(n.endsWith('.geometry'))doc.seam.newPortId='m02.jade-west-return.future-west';
    else if(n.endsWith('.route'))doc.map.links[0].from.portId='m02.silver-foothills.west';
    else doc.unknownRevision=2;
    write(path,JSON.stringify(doc));reject('refuse drift '+n,candidate,/fingerprint/);write(path,source);
  }
  assert.deepEqual(candidate(),expected);
  Object.assign(process.env,{WS_U01_G:'',WS_U01_V2_COPY:'',WS_U01_SIGHT:''});
  assert.deepEqual(candidate(),extended);
  process.env.WS_U01_NORTH='';
  assert.deepEqual(railRecipe(field,temp,'1'),approved);
  console.log(JSON.stringify({scope:'L0 opt-in, surveyed byte pins and reversible composition only',
    recovered:true,negative},null,2));
}finally{
  // Only the local test copies created above; no source or record deletions.
  rmSync(temp,{recursive:true,force:true});
}
