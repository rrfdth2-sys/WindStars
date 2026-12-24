// Run at the M03 root with the verified e47e999 host still present.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const hash=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const d=__dirname,p=path.resolve('checks/m03-frame-matrices'),prior=path.join(p,'private/host'),
  priv=path.join(d,'private'),host=path.join(priv,'host');
const read=p=>fs.readFileSync(p),json=p=>JSON.parse(read(p));
const put=(f,b)=>{fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,b,{flag:'wx'})};
assert.equal(fs.realpathSync(d),d);assert(!fs.existsSync(priv));
const original=json(path.join(p,'patch.json')),live=json(path.join(p,'live.json'));
assert.equal(original.sha256,'47add88b8e51099dee70979066b0df17ee8e716dd53e0b260b4eec7843db999d');
assert.equal(hash(read(path.join(p,'runtime.patch'))),original.sha256);
assert.equal(live.result.sha256,'641b0356fbd979aab3d822a83127ba2701fa4125b3dda3afa10f30f7bc57d51b');
const base=json(path.join(p,'private/before-pins.json'));
assert.equal(hash(JSON.stringify(base)),'893dde69380c6749ff8ca8223a2f7234ea5d1c4d7d6d22288fe4844a5121d7ac');
const pins={...base,...original.after};
assert.equal(Object.keys(pins).length,810);
const files=['src/sky.ts','src/main.ts','src/world/m03-static-submit.local.ts','src/world/yard-samples.ts'];
const q1=json(path.join(p,'private/host/checks/p0/matrix.web.json')).cases.find(r=>r.entry==='paired/meadow/1').frame;
assert.equal(q1.draw,6635);assert.equal(q1.counts.reflection.calls,4280);
const priorInfo=json(path.resolve('checks/m03-frame-matrices/branch-final.json'));
assert.equal(priorInfo.head,'e47e9999281e6e4115305f9a882214ffbfaa4eee');
const before={ledger:priorInfo.head,mirrorEnabled:false,revision:priorInfo.head,p014:json(path.join(p,'before.json')).p014,priorPatch:original.sha256,
  files:files.concat(['src/physics.ts']).reduce((o,k)=>({...o,[k]:pins[k]}),{}),
  sourceFiles:Object.keys(pins).length,sourceDigest:hash(JSON.stringify(pins)),originalBuild:live.result,
  q1:{calls:q1.draw,tri:q1.tri,groups:q1.groups,counts:q1.counts,top:Object.entries(q1.subjects).slice(0,4),camera:q1.camera,quaternion:q1.quaternion}};
const ext=['node_modules/three/src/renderers/WebGLRenderer.js','node_modules/three/src/core/Object3D.js'];
before.three=json(path.resolve('node_modules/three/package.json')).version;assert.equal(before.three,'0.180.0');
before.dependencies=Object.fromEntries(ext.map(f=>[f,hash(read(f))]));
const raw=read(path.join(p,'private/host/checks/p0/matrix.web.json'));before.auditHash=hash(raw);
assert.equal(before.auditHash,json(path.join(p,'measurements.json')).raw);
assert.equal(q1.tri,5266048);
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
