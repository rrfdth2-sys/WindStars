// Run at the M03 root with the verified 5c06ce2 host still present.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const hash=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const d=__dirname,p=path.resolve('checks/m03-render-batch'),prior=path.join(p,'private/host'),
  priv=path.join(d,'private'),host=path.join(priv,'host');
const read=p=>fs.readFileSync(p),json=p=>JSON.parse(read(p));
const put=(f,b)=>{fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,b,{flag:'wx'})};
assert.equal(fs.realpathSync(d),d);assert(!fs.existsSync(priv));
const original=json(path.join(p,'patch.json')),live=json(path.join(p,'live.json'));
assert.equal(original.patchSHA256,'0828c8f35a35bd7f9e441269c61b3b0b1d2cf0ec4604d1f9acb2532e983c8e81');
assert.equal(hash(read(path.join(p,'runtime.patch'))),original.patchSHA256);
assert.equal(live.result.sha256,'399f9b6b70276bd748b0e438ca5bd2e9237668d4aea0e4a3d39d041a8d6ee625');
const base=json(path.join(p,'private/before-pins.json'));
assert.equal(hash(JSON.stringify(base)),'deccb6cbad36d0c099c87dd4b14de559b52faffd679bbefa535e24c2688ce3b2');
const pins={...base,...original.after};
assert.equal(Object.keys(pins).length,810);
const files=['src/sky.ts','src/main.ts','src/world/m03-static-submit.local.ts'];
const q1=json(path.join(p,'private/host/checks/p0/ordered.web.json')).cases.find(r=>r.entry==='order/meadow/1').frame;
assert.equal(q1.draw,6635);assert.equal(q1.counts.reflection.calls,4280);
const priorInfo=json(path.resolve('checks/m03-mirror-submit/branch-final.json'));
assert.equal(priorInfo.head,'299805f18ea04cc69a81a95b7d1e34da1a7baf40');
const before={ledger:priorInfo.head,mirrorEnabled:false,revision:'5c06ce22cfc652ad7afcfe46483022dbfa714515',p014:original.base,priorPatch:original.patchSHA256,
  files:files.concat(['src/physics.ts','src/world/yard-samples.ts']).reduce((o,k)=>({...o,[k]:pins[k]}),{}),
  sourceFiles:Object.keys(pins).length,sourceDigest:hash(JSON.stringify(pins)),originalBuild:live.result,
  q1:{counts:q1.counts,top:Object.entries(q1.subjects).slice(0,4),camera:q1.camera,quaternion:q1.quaternion}};
const ext=['node_modules/three/src/renderers/WebGLRenderer.js','node_modules/three/src/core/Object3D.js'];
before.three=json(path.resolve('node_modules/three/package.json')).version;assert.equal(before.three,'0.180.0');
before.dependencies=Object.fromEntries(ext.map(f=>[f,hash(read(f))]));
const record=JSON.stringify(before,null,2)+'\n';
if(fs.existsSync(path.join(d,'before.json')))assert.equal(hash(read(path.join(d,'before.json'))),hash(record));
else put(path.join(d,'before.json'),record);
put(path.join(priv,'before-pins.json'),JSON.stringify(pins,null,2)+'\n');
for(const [f,h] of Object.entries(pins)){
  const dest=path.resolve(host,f);assert(dest.startsWith(host+path.sep));
  const bytes=read(path.join(prior,f));assert.equal(hash(bytes),h,f);
  if(files.includes(f))put(path.join(priv,'stock',f),bytes);
  put(dest,bytes);
}
put(path.join(host,'checks/p0/original.sha256.json'),JSON.stringify({original:pins}));
console.log(before.sourceDigest,before.files);
