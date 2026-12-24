const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{spawnSync}=require('node:child_process');
const d=__dirname,root=path.join(d,'private'),host=path.join(root,'host'),read=p=>fs.readFileSync(p);
const sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const before=JSON.parse(read(path.join(d,'before.json'))),scratch=path.join(root,'replay');
assert.equal(fs.realpathSync(host),host);assert(!fs.existsSync(scratch));
function git(cwd,args,status=0,input){
 const r=spawnSync('git',['-c','core.autocrlf=false','-c','core.safecrlf=false',...args],
   {cwd,input,windowsHide:true,encoding:'utf8',maxBuffer:1048576});
 assert.equal(r.status,status,r.stderr.slice(0,500));return r.stdout;
}
const main='src/main.ts',mod='src/world/m03-static-submit.local.ts',original='original-main.ts';
assert.equal(sha(read(path.join(root,original))),before.originalMain);
const map={};let patch='';
for(const file of [main,mod]){
 const prior=file===main?original:'/dev/null',after='host/'+file;
 const piece=git(root,['diff','--no-index','--full-index','--unified=3','--no-ext-diff','--',prior,after],1)
   .replaceAll('a/'+(file===main?prior:after),'a/'+file).replaceAll('b/'+after,'b/'+file);
 assert(piece.startsWith('diff --git a/'+file+' b/'+file+'\n'));
 assert(!/^\+.*[ \t]+$/m.test(piece));patch+=piece;
 map[file]=sha(read(path.join(host,file)));
}
const pins=JSON.parse(read(path.join(root,'before-pins.json')));
for(const [name,h] of Object.entries(pins))if(name!==main)assert.equal(sha(read(path.join(host,name))),h,name);
const apply=(folder,...opts)=>git(folder,['apply','--whitespace=error-all',...opts,'-'],0,patch);
const resolve=p=>path.join(scratch,p);
fs.mkdirSync(resolve('src'),{recursive:true});fs.copyFileSync(path.join(root,original),resolve(main));
apply(host,'--reverse','--check');apply(scratch,'--check');apply(scratch);
for(const [file,h] of Object.entries(map))assert.equal(sha(read(resolve(file))),h);
apply(scratch,'--reverse','--check');apply(scratch,'--reverse');
assert.equal(sha(read(resolve(main))),before.originalMain);assert(!fs.existsSync(resolve(mod)));
const output=path.join(d,'runtime.patch');
if(fs.existsSync(output))assert.equal(sha(read(output)),sha(patch));else fs.writeFileSync(output,patch,{flag:'wx'});
const result={base:before.revision,beforeMain:before.originalMain,after:map,patchSHA256:sha(patch),bytes:Buffer.byteLength(patch),
  applied:'PASS',reverseRestored:'PASS',otherPinnedUnchanged:Object.keys(pins).length-1};
fs.writeFileSync(path.join(root,'patch.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(result);
