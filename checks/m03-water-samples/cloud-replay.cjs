// Run in a fresh isolated cloud working copy. Read only the user's verified local source package and GitHub patch chain.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),assert=require('node:assert/strict');
const d=__dirname,priv=path.join(d,'private'),host=path.join(priv,'host'),dir=path.resolve('checkout');
const read=f=>fs.readFileSync(f),json=f=>JSON.parse(read(f)),sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const put=(f,b)=>{fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,b,{flag:'wx'})};
const delta=path.join(d,'runtime.patch'),ref=json(path.resolve('checks/m03-frame-matrices/measurements.json'));
const root=json(path.join(d,'checkpoint.json')),files=['src/sky.ts','src/main.ts','src/world/m03-static-submit.local.ts','src/world/yard-samples.ts'];
assert.equal(sha(read(delta)),root.patch.sha256);
const archive=path.resolve(process.argv[2]);
assert(!fs.existsSync(host));assert.equal(fs.realpathSync(priv),priv);
const packageDigest='26b33bf6d49e63a65ec6a7366d24fec174cf86bd56b508af6a9cec0656665811';
cp.execFileSync('python3',['-c',String.raw`
from pathlib import Path
import sys,zipfile,hashlib,re
z,root,expected=sys.argv[1:]
with open(z,'rb') as f: assert hashlib.file_digest(f,'sha256').hexdigest()==expected
root=Path(root)
with zipfile.ZipFile(z) as manifest:
 for k in manifest.namelist():
  if not k.startswith('source/'): continue
  name=k[7:]
  if not re.fullmatch(r'(src|studio|tests|tools|checks)/.*\.(m?ts|m?js|json|css)|package(-lock)?\.json|index\.html|tsconfig\.json|vite(\.m02-world)?\.config\.ts',name):continue
  assert not '\\' in name and '..' not in name and (root/name).resolve().is_relative_to(root)
  (root/name).parent.mkdir(exist_ok=True,parents=True)
  with (root/name).open('xb') as f:f.write(manifest.read(k))
`,archive,host,packageDigest],{stdio:'inherit'});
assert.equal(fs.realpathSync(host),host);assert.equal(root.priorOnly.auditHash,ref.raw);
const evidence={packageDigest,p0:'7ee4e106d897eaca7d7da8b48dea2b1641c50a6f',revision:root.base,priorWindows:ref.raw,stages:[],entry:root.entry,mirrorEnabled:false};
for(const [k,expected] of Object.entries({'flora.json':'6dfcb5e33583a30bc7e730e3010c4a9a2188f3e94e620caf76ce272f26685b5c','liora.glb':'c2b450c4da6da32c73ddd0527d7e95f69133e4d8b05be9b4452778aa74aa4588','field-habitat-v1/districts.json':'5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4',
  'shaft.json':'4677cfc2ae3910c69fa8c5bbf40c958051edca38982b0aa26a8a67cb614abd40',
  'return.json':'33c3546382de0fc80de75d4b37e500555c8a88d14a4898dff21b6969fe6b0868'}))assert.equal(sha(read(path.join('inputs',k))),expected,k);
const key=f=>{assert(!f.startsWith('/')&&!f.includes('..')&&!f.includes('\\'));return path.join(host,f)};
const get=f=>fs.existsSync(key(f))?sha(read(key(f))):null;
function patch(file,expected){
  assert.equal(sha(read(file)),expected,file);
  for(const extra of [['--check'],[],['--reverse','--check']]){
    cp.execFileSync('git',['-c','core.autocrlf=false','apply','--whitespace=nowarn',...extra,file],{cwd:host,stdio:'inherit'});
  }
}
const stage='14-samples',labels=[...json(path.join(dir,stage+'.json')).parents,stage];
assert.equal(labels.length,14);
for(const label of labels){
  const m=json(path.join(dir,label+'.json'));
  assert.equal(m.stage,label);
  for(const [name,v]of Object.entries(m.source))assert.equal(get(name),v.before??null,label+' '+name);
  patch(path.join(dir,label+'.patch'),m.patchSHA256);
  for(const [name,v]of Object.entries(m.source))assert.equal(get(name),v.after,label+' '+name);
  evidence.stages.push({label,hash:m.patchSHA256});
}
const keys=fs.readdirSync(host,{recursive:true}).filter(k=>fs.statSync(key(k)).isFile()).sort();
const pins=Object.fromEntries(keys.map(k=>[k,get(k)]));
assert.equal(keys.length,809);
const runtime={
  "tools/m02-world-preview.mjs": "9471c860736d85de72de0f0aeda132b288b818a4195492def4a7481d252819db",
  "tools/m02-unified-web.mjs": "73cb972374e3e6c4723e0b67a20b388521fe943034266b12fa8a59be3aad93ed",
  "tests/p0-build.mjs": "f89777fe6b162933b8407a7984f06909a2cefc8e6fd3fe9abeb10b8a573d4cdc",
  "src/world/scenery.ts": "2561ec312e26c50500a7e597e51a3330d3b98bc771a3937c1c0b5cd6eaa3d3ac",
  "src/eco.ts": "951afc746daa626da9517560b341cb86e8e6e81101109ede1a1a39cb949264e4",
  "src/nature.ts": "25ae94240a21b4d6db031b9703fd0da235a3a4027385f7956d87ff9f5eb74be8",
  "src/scatter-trial.ts": "5b02e99a18b45442c39b768d3faa1e696c439ead0a189e3fa18c785c3a8a4684",
  "src/land.ts": "04d036108e00a7d6473d42d98dac7fc78f7980b18104b178d81d81fdd751befb",
  "src/physics.ts": "cde4c5373701f1b5cd08d533a27417f99981dc4f812c822c04c2cca16837cc27",
  "src/main.ts": "39e218c2fc3d2765792368684e21e4ddc594139e91f395c163e19145132c4a86",
  "studio/forge/m02-underground-batch.ts": "446fb042ba4997ddf094b13759fd56f10e0233fe913c90bde3ff49bee1f4f72b",
  "src/world/surface-cells.ts": "af4ba64f5b86f475b6a49f0a30e3f4121b4ad6ed526db526d8afa417fcef95cc",
  "src/world/scatter-ahead.ts": "a6572c3cf1647a56446d1999a4252feef32260afea96a20db87e0fa907c7c26c",
  "src/world/parked-steel.ts": "ed700d566a924c83e4f93f85dd5817be014ea13a5dd02cacef62682c13cf0b43",
  "src/cartography/m02-s43-carrier.ts": "dd2a53c2f24d0866387124f9883e814fa2a34316c691e3315630d35789a825f0",
  "tests/p0-audit-plugin.mjs": "c43e21aa7a6334886e43f67f5613633e2d8d28426837f42f6934a22952cd77de",
  "tests/p0-audit.mjs": "f2e4d27402298715efe7fca125650205be857b38b48877d870472e73355918c6",
  "tests/p0-visibility.mjs": "997b597b8d7d8e841ed883b0aaa291c193d9949df165c04c0bb03217037bb8fa",
  "tests/p0-replay.mjs": "99cf23944d4ded51cf9547e71ec8e92880cf414c2a900dff49555289fce8739e",
  "tests/p0-projection.mjs": "97d3af6cb50a3b62915ac2bb6c739bca5b3516dc797c9195d1f5716fd32104d1",
  "tests/p0-sync-watch.mjs": "56abb2066b61f5adf7f0c9607ec49b6a51d1ebd5d2f7c1f11522aa90d13c9816",
  "src/cartography/m02-loaded-field-preview.ts": "d7265911e4228ae02d24e19101bd1612a303d2d36864b9f94f0bf443d29002a2",
  "src/cartography/m02-shaft-entry.ts": "eda162a2d43249975a0cd33e8d9c3e0436878cdf2f164dd118c1bd1902b2d7b1",
  "studio/forge/rustic-fronts.ts": "d38dbca37ba5c794cbd291c1f6b54b9f00280b1e0fe70715789d18c7109aa870",
  "tests/p0-height-watch.mjs": "d270b2ecb9b5d261c0d1e4b74fc2dbb7e856792dd780de465be625f69647c83d",
  "src/world/height-pages.ts": "f11cc7cd5eef4251dbbb1f5955af5065d3e889779c5c57c3a274dd8099cb488f",
  "src/world/ground-cover.ts": "1fad061924de275aa4cc3cf63ab10b7aa81e3b5c84368b99547c4bbed2c85c84",
  "src/world/yard-samples.ts": "0b630292a3c72426c7a748d23fc42a55b607e1c5391a45d43307122c42125ec4",
  "src/world/sealed-cells.ts": "ef845173e1dbafcfd3724764b0c8e68b63c9f1e586036c55e13b2e77efc0a932",
  "src/cartography/m02-forge-co-install-recovery.local.ts": "2fbea08ff01279b40c6622fd37d5527f9da92887d60c1df877ae4c74d12f56ef"
};
for(const [f,hash]of Object.entries(runtime))assert.equal(get(f),hash,f);
evidence.runtimeAnchors=Object.keys(runtime).length;
evidence.p014=sha(JSON.stringify(pins));assert.equal(evidence.p014,'15078723e057169de41aca473bf2e9b05d198acf0f41442ae28a85de4877ca20');
evidence.windowsP014='deccb6cbad36d0c099c87dd4b14de559b52faffd679bbefa535e24c2688ce3b2';
for(const [label,hash]of [['m03-render-batch','0828c8f35a35bd7f9e441269c61b3b0b1d2cf0ec4604d1f9acb2532e983c8e81'],['m03-frame-matrices','47add88b8e51099dee70979066b0df17ee8e716dd53e0b260b4eec7843db999d']]){
  patch(path.join(dir,label+'.patch'),hash);
  for(const f of files)if(get(f))pins[f]=get(f);
  evidence.stages.push({label,hash});
}
for(const [f,hash]of Object.entries({
  "src/main.ts": "b2f163cd3b01bfa4565b20b7de3e3a6ba339544b83a1439fe18650a7884d5a47",
  "src/world/m03-static-submit.local.ts": "1c113ea19fb7d4b311b26d0aded58a332ecf99ac9920ff9d8bc62e063f445166",
  "src/sky.ts": "97921797667b4e7628ec4745b6d13cc3d88c6d53d1b23ea8307e7e53f67864c3",
  "src/world/yard-samples.ts": "0b630292a3c72426c7a748d23fc42a55b607e1c5391a45d43307122c42125ec4"
}))assert.equal(get(f),hash,f);
const cloudDigest=sha(JSON.stringify(pins));
assert.equal(cloudDigest,'395fcf6774bc6e0b5642615329a68b5599d3624ec76d0421609a9fedd3c4ae11');
evidence.windowsDigest=root.sourceDigest;evidence.windowsParity=cloudDigest===root.sourceDigest?'PASS':'HOLD';
assert.equal(Object.keys(pins).length,810);
for(const f of files)put(path.join(priv,'stock',f),read(key(f)));
const live=json(path.resolve('checks/m03-frame-matrices/live.json'));
const before={revision:root.base,sourceDigest:cloudDigest,files:Object.fromEntries(files.map(k=>[k,pins[k]])),originalBuild:live.result,
    q1:{camera:ref.camera,quaternion:ref.rotation,counts:ref.passes}};
put(path.join(priv,'before-pins.json'),JSON.stringify(pins,null,2)+'\n');
put(key('checks/p0/original.sha256.json'),JSON.stringify({original:pins}));
put(path.join(d,'before.json'),JSON.stringify(before,null,2)+'\n');
patch(delta,root.patch.sha256);
for(const [f,h]of Object.entries(pins))assert.equal(get(f),root.patch.after[f]||h,f);
fs.mkdirSync(key('node_modules'));evidence.sourceDigest=cloudDigest;evidence.inputs=810;evidence.patch=root.patch;evidence.verification='PASS';
put(path.join(d,'cloud-chain.json'),JSON.stringify(evidence,null,2)+'\n');
console.log('PASS',evidence.stages.length,'prior patches, 810 fingerprints',evidence.sourceDigest);
