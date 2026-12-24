// Build the two-file delta and test the actual M02 anchor files in private scratch copies.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{spawnSync}=require('node:child_process');
const d=__dirname,root=path.join(d,'private'),host=path.join(root,'host'),stock=path.join(root,'stock');
const read=f=>fs.readFileSync(f),json=f=>JSON.parse(read(f)),sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const before=json(path.join(d,'before.json')),pins=json(path.join(root,'before-pins.json'));
assert.equal(fs.realpathSync(host),host);assert.equal(sha(JSON.stringify(pins)),before.sourceDigest);
const sky='src/sky.ts',mod='src/world/m03-static-submit.local.ts',main='src/main.ts';
function git(cwd,args,status=0,input){
 const r=spawnSync('git',['-c','core.autocrlf=false','-c','core.safecrlf=false',...args],{cwd,input,windowsHide:true,encoding:'utf8',maxBuffer:1048576});
 if(r.error)throw r.error;
 assert.equal(r.status,status,r.stderr.slice(0,500));return r.stdout;
}
const after={};let patch='';
for(const f of [sky,main]){
 assert.equal(sha(read(path.join(stock,f))),pins[f]);
 const part=git(root,['diff','--no-index','--full-index','--unified=3','--no-ext-diff','--','stock/'+f,'host/'+f],1)
   .replaceAll('a/stock/'+f,'a/'+f).replaceAll('b/host/'+f,'b/'+f);
 assert(part.startsWith('diff --git a/'+f+' b/'+f+'\n'));assert(!/^\+.*[ \t]+$/m.test(part));
 patch+=part;after[f]=sha(read(path.join(host,f)));
}
for(const [f,h] of Object.entries(pins))if(!(f in after))assert.equal(sha(read(path.join(host,f))),h,f);
const prior=read(path.resolve('checks/m03-render-batch/runtime.patch')).toString();
assert.equal(sha(prior),before.priorPatch);
const apply=(folder,body,...args)=>git(folder,['apply','--whitespace=error-all',...args,'-'],0,body);
const result={ledger:before.ledger,base:before.revision,sha256:sha(patch),bytes:Buffer.byteLength(patch),after,
   unchangedPinned:Object.keys(pins).length-2,replay:{},scope:'Scratch copies of actual source anchors. No M02 build or drive.'};
apply(host,patch,'--reverse','--check');
for(const label of ['stock','mirror-off','Unified-Core-7ee4e10-M02','Unified-Map-7ee4e10-M02']){
 const home=label==='stock'?stock:label==='mirror-off'?path.resolve('checks/m03-mirror-submit/private/host'):path.resolve('../M02-Train-UX',label);
 if(!fs.existsSync(home)){result.replay[label]={status:'NOT RUN'};continue}
 const scratch=path.join(root,'replay',label);assert(!fs.existsSync(scratch));
 const installed=fs.existsSync(path.join(home,mod)),names=[sky,main,...(installed?[mod]:[])];
 const hashes=()=>Object.fromEntries(names.map(f=>[f,sha(read(path.join(scratch,f)))]));
 for(const f of names){
  const to=path.join(scratch,f);fs.mkdirSync(path.dirname(to),{recursive:true});
  fs.copyFileSync(path.join(home,f),to,fs.constants.COPYFILE_EXCL);
 }
 const initial=hashes();
 if(!installed){apply(scratch,prior,'--check');apply(scratch,prior)}
 if(label==='stock')for(const f of [main,sky,mod])assert.equal(sha(read(path.join(scratch,f))),pins[f]);
 apply(scratch,patch,'--check');apply(scratch,patch);
 if(label==='stock')for(const f of [main,sky])assert.equal(sha(read(path.join(scratch,f))),after[f]);
 apply(scratch,patch,'--reverse','--check');apply(scratch,patch,'--reverse');
 if(!installed){apply(scratch,prior,'--reverse','--check');apply(scratch,prior,'--reverse');assert(!fs.existsSync(path.join(scratch,mod)))}
 assert.deepEqual(hashes(),initial);
 result.replay[label]={initial,appliedPrior:!installed,forward:'PASS',reverse:'PASS'};
}
const output=path.join(d,'runtime.patch');
if(fs.existsSync(output))assert.equal(sha(read(output)),sha(patch));else fs.writeFileSync(output,patch,{flag:'wx'});
fs.writeFileSync(path.join(root,'patch.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log('PASS',result.sha256,result.bytes,Object.keys(result.replay));
