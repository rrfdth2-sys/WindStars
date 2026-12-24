// From the M03 Windows root. Only write a new, ignored directory below this check.
const assert=require('node:assert/strict'),{spawnSync}=require('node:child_process');
const F=require('node:fs'),P=require('node:path'),hash=b=>require('crypto').createHash('sha256').update(b).digest('hex'),base='../../source',core='../M02-Train-UX',c='../../M04-C-20261224',art='.',out='checks/m03-preview-content';
const fl=(r,s)=>F.readdirSync(P.join(r,s),{recursive:true}).map(f=>s+'/'+f.replaceAll('\\','/')).filter(f=>/\.(?:ts|css|mts|mjs|json)$/.test(f)),files=r=>[...fl(r,'src'),...fl(r,'studio/forge'),...fl(r,'studio/examples'),'index.html','package.json','package-lock.json','tsconfig.json','vite.config.ts','vite.m02-world.config.ts','tools/m02-unified-web.mjs','tools/m02-world-preview.mjs','tools/u01-rail-mount.mjs','tools/m02-shaft-pin.mjs','tools/u01-mask-offline-source.mjs','tools/u01-surface-flora.mjs','tests/m02-shaft-touch.mjs','checks/v01-f/e/layout.json','checks/v01-f/lots/garden-layout.json','checks/m02/ridge-tide-link.handover.json'].sort();
const pins=r=>Object.fromEntries(files(r).map(f=>[f,hash(F.readFileSync(P.join(r,f)))]));
const tag=process.argv[2];
assert(/^[a-z][a-z0-9-]{0,22}$/.test(tag||''));
assert.equal(P.resolve(out),__dirname);
const priv=out+'/private',run=priv+'/'+tag,host=run+'/host';
for(const p of ['checks',out,priv])if(F.existsSync(p))assert.equal(F.realpathSync(p),P.resolve(p));
assert(!F.existsSync(run));
const read=p=>F.readFileSync(p),sha=p=>hash(read(p)),pin=JSON.parse(read(out+'/before.json'));
const put=(name,b)=>{assert(P.resolve(name).startsWith(P.resolve(run)+P.sep));F.mkdirSync(P.dirname(name),{recursive:true});F.writeFileSync(name,b,{flag:'wx'})};
const save=(n,x)=>put(run+'/'+n,JSON.stringify(x,null,2)+'\n');
const artFiles=['src/main.ts',...Object.keys(pin.m03Blobs)];
const village=Object.keys(pin.m04Blobs).filter(f=>f==='vite.config.ts'||f.startsWith('studio/forge/'));
const paths=[...artFiles,...village].sort();
assert.equal(paths.length,12);
const before=pins(base),original=pins(core);
assert.equal(hash(JSON.stringify(before)),pin.world.sha256);
assert.equal(hash(JSON.stringify(original)),pin.cabin.sha256);
const code={};
for(const f of paths){
  const [donor,group]=artFiles.includes(f)?[art,'m03']:[c,'m04'];
  assert.equal(sha(P.join(donor,f)),pin[group].select[f],f);
  if(f!=='src/main.ts')assert.equal(before[f],original[f],f);
  code[f]=pin[group].select[f];
}
function git(args,cwd=process.cwd(),input,status=0){
  const res=spawnSync('git',['-c','core.autocrlf=false','-c','core.safecrlf=false',...args],
    {cwd,input,windowsHide:true,encoding:'utf8',maxBuffer:2**20});
  if(res.error)throw res.error;
  assert.equal(res.status,status,res.stderr.slice(0,500));
  return res.stdout;
}
let patch='';
for(const f of paths){
  const a=before[f]?'../../source/'+f:'/dev/null',b=artFiles.includes(f)?f:c+'/'+f;
  const diff=git(['diff','--no-index','--full-index','--unified=2','--no-ext-diff','--',a,b],undefined,undefined,1)
    .replaceAll('a/'+(before[f]?a:b),'a/'+f).replaceAll('b/'+b,'b/'+f);
  assert(diff.startsWith('diff --git a/'+f+' b/'+f+'\n')&&diff.includes('+++ b/'+f+'\n'),f);
  patch+=diff;
}
assert(!/[a-z]:[\\/]|file:\/\/\/|data:(?:audio|image|model)|BEGIN [A-Z]+ KEY|^\+.*[ \t]+$/mi.test(patch));
if(F.existsSync(out+'/runtime.patch'))assert.equal(hash(patch),sha(out+'/runtime.patch'));
put(run+'/runtime.patch',patch);
const apply=(cwd,...options)=>git(['apply','--whitespace=error-all',...options,'-'],cwd,patch);
const report={patch:{bytes:Buffer.byteLength(patch),sha256:hash(patch)},paths,inputs:pin.sources};
for(const [key,root,scratch,stock] of [['world',base,run+'/world',before],['cabin',core,host,original]]){
  for(const f of key==='world'?paths.filter(f=>stock[f]):Object.keys(stock)){
    const data=read(P.join(root,f));assert.equal(hash(data),stock[f],f);
    put(scratch+'/'+f,data);
  }
  const inspect=()=>Object.fromEntries(paths.map(p=>[p,F.existsSync(P.join(scratch,p))?sha(P.join(scratch,p)):null]));
  const starting=inspect();
  apply(scratch,'--check');apply(scratch);
  const installed=inspect();
  for(const f of paths)if(key==='world'||f!=='src/main.ts')assert.equal(installed[f],code[f],f);
  apply(scratch,'--reverse','--check');apply(scratch,'--reverse');
  assert.deepEqual(inspect(),starting);
  report[key]={starting,installed,apply:'PASS',reverseRestored:'PASS'};
  if(key==='cabin'){
    assert.deepEqual(pins(scratch),stock);
    apply(scratch,'--check');apply(scratch);
    const next=pins(scratch);assert.deepEqual(next,{...stock,...installed});
    report.cabin.hostFiles=Object.keys(next).length;report.cabin.hostSHA256=hash(JSON.stringify(next));
    assert.equal(sha(scratch+'/tools/m02-world-preview.mjs'),original['tools/m02-world-preview.mjs']);
  }
}
save('replay.json',report);
console.log('PASS',report.patch,report.cabin.hostFiles,report.cabin.hostSHA256);
