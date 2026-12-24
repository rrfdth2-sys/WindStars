// M03 root. Stage only pinned source and test helpers, never a checkout or asset tree.
const F=require('node:fs'),P=require('node:path'),C=require('node:crypto'),assert=require('node:assert/strict');
const read=p=>F.readFileSync(p),json=p=>JSON.parse(read(p)),hash=b=>C.createHash('sha256').update(b).digest('hex');
const p0='../P0-Performance/',checks=p0+'checks/p0/',d='checks/m03-render-batch',folder=d+'/private',host=folder+'/host';
assert.equal(P.resolve(d),__dirname);
assert(!F.existsSync(folder));assert.equal(F.realpathSync(d),P.resolve(d));
const original=json(checks+'original.sha256.json').original;
const stage='14-samples',last=json(checks+stage+'/manifest.json'),remote=json(checks+stage+'/remote.json');
assert.equal(remote.sha,'7ee4e106d897eaca7d7da8b48dea2b1641c50a6f');
const blob=b=>C.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
for(const [f,v] of Object.entries(remote.files))assert.equal(blob(read(checks+stage+'/'+P.basename(f))),v,f);
const pins={...original},at={};
for(const label of [...last.parents,stage]){
  const m=json(checks+label+'/manifest.json');
  assert.equal(hash(read(checks+label+'/changes.patch')),m.patchSHA256,label);
  for(const [file,v] of Object.entries(m.source)){
    assert.equal(pins[file]??null,v.before??null,file);pins[file]=v.after;at[file]=label;
  }
}
const keys=Object.keys(pins).filter(f=>/^(src|studio|tests|tools|checks)\/.*\.(?:m?ts|m?js|json|css)$/.test(f)||
  /^(?:package(?:-lock)?\.json|index\.html|tsconfig\.json|vite(?:\.m02-world)?\.config\.ts)$/.test(f)).sort();
const from={},used={},restored=[];
for(const f of keys){
  assert(!f.includes('..')&&!f.includes('\\')&&P.resolve(host,f).startsWith(P.resolve(host)+P.sep));
  const original=[at[f]?checks+'work/patch-'+at[f]+'/new/'+f:'../../source/'+f,p0+f]
    .find(p=>F.existsSync(p)&&hash(read(p))===pins[f]);
  assert(original,f);if(at[f])restored.push(f);
  from[f]=original;used[f]=pins[f];
}
const info=json(checks+'samples-clean.build.json');
for(const [f,h] of Object.entries(info.files))assert.equal(used[f],h,f);
const main='src/main.ts',mod='src/world/m03-static-submit.local.ts';
assert(!F.existsSync(p0+mod));
const sample=json(checks+'samples-travel.web.json').cases.find(c=>c.entry==='samples-b/meadow/0').frame;
assert.equal(sample.draw,2767);assert.equal(sample.tri,2249328);
const before={revision:remote.sha,sourceFiles:keys.length,sourceDigest:hash(JSON.stringify(used)),restored,originalBuild:info.receipt.result,
  originalMain:used[main],candidateFile:null,unchangedYardSamples:used['src/world/yard-samples.ts'],physics:used['src/physics.ts'],
  files:info.files,frame:{camera:sample.camera,quaternion:sample.quaternion,viewport:sample.viewport,draw:sample.draw,tri:sample.tri,
  top:Object.entries(sample.subjects).slice(0,5)},reviewScope:'P0-14 Windows source only. Original unredacted evidence stays local.'};
function put(f,b){F.mkdirSync(P.dirname(f),{recursive:true});F.writeFileSync(f,b,{flag:'wx'})}
const data=JSON.stringify(before,null,2)+'\n';
if(F.existsSync(d+'/before.json'))assert.equal(hash(read(d+'/before.json')),hash(data));else put(d+'/before.json',data);
put(folder+'/before-pins.json',JSON.stringify(used,null,2)+'\n');
put(folder+'/original-main.ts',read(from[main]));
put(host+'/checks/p0/original.sha256.json',JSON.stringify({original:used}));
for(const f of keys){const b=read(from[f]);assert.equal(hash(b),used[f]);put(host+'/'+f,b)}
console.log('Pinned P0-14',keys.length,before.sourceDigest,restored);
