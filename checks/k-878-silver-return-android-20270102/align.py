"""Offline 878 Silver Return source adapter for the pinned, previously rebuilt A06 tree.
No Gradle, credentials, device, fetch, player files, or install operations."""
import hashlib,sys,os,json,zipfile,subprocess,shutil,platform,types
from pathlib import Path
if not __debug__: raise SystemExit('checks required')
os.umask(0o077)
here=Path(__file__).resolve().parent
if len(sys.argv)!=4:raise SystemExit('python3 -B align.py ORIGINAL_A06_ZIP REBUILT_A06 NEW_ROOT')
az,prior,out=map(lambda x:Path(os.path.abspath(x)),sys.argv[1:])
def sha(b):return hashlib.sha256(b).hexdigest()
def h(p):return sha(p.read_bytes())
def require(p,v):
 assert p.resolve()==p and p.is_file() and h(p)==v,p.name
 return p.read_bytes()
require(az,'1324610094427d940231054aca139cc5b3a73173341cb589a763843e9cfd32fc')
assert platform.system()=='Linux' and platform.machine()=='x86_64' and subprocess.check_output(['node','-v']).strip()==b'v24.24.0'
assert prior.resolve()==prior and prior.is_dir()
assert out.resolve()==out and out.parent.is_dir() and not out.exists() and not out.is_symlink()
assert not any(out.is_relative_to(k)for k in (prior,here)) and shutil.disk_usage(out.parent).free>460*1024**2
with zipfile.ZipFile(az)as z:
 assert len(z.namelist())==11
 code=z.read('WindStars-Journal-Straight-Android-Source-A06/build.py')
assert sha(code)=='e46f7697c04965d461d024fefcf121b795dbbfc472d02324fd130fd1eaec27fd'
m=types.ModuleType('exact_A06');m.__file__=str(here/'build.py')
exec(compile(code,'A06/build.py','exec'),m.__dict__)
tree,digest,manifest,put,save=m.tree,m.digest,m.manifest,m.put,m.save
assert h(prior/'android.json')=='9a6b028a0930df01300f22252cd25b4c740643e2624bc36801c0d5f3b8747d77'
a06=m.load(prior/'android.json')
kit=tree(prior/'android-kit')
seed=tree(prior/'inputs/coach')
assert len(kit)==12 and digest(kit)=='9540710ec23fb93546ede732f813bd26b7a4fadfc184bea4fd99455aab5dc12f'
assert len(seed)==877 and digest(seed)==m.SOURCE==a06['source'] and a06['desktopReference']==m.WEB
assert digest(tree(prior/'AndroidProject'))==a06['projectTree']
assert manifest(tree(prior/'AndroidProject'/m.ASSETS))==a06['androidWeb']
assert len(tree(prior/'inputs/kit/node_modules'))==3234
assert h(prior/'inputs/SHA256SUMS')=='32da9a8a3c165830942ed0890b7beaca89894ec4060f6914d32a7b5ef55176f1'
assert manifest(tree(prior/'inputs/public'))==m.ART
STAGES=[
('k-877-south-coach-walk-20270101','walk.patch','591ba76db4473bd311d04ecf605587337d1348371cbd78827d10c694bcd5fe78','94a55e144e25a955e7b8ee03349955dfe90514923c164a205b6e9fb9b6b83735',877,103),
('k-878-south-foothill-20270101','dock.patch','10116cb538a20012d0530961a5e332644dcd4c45935ffbf154fcfc4d19636f40','60324d9f6141d3f3eec49150504e12092735899e57c7536342d22e2b51e68041',878,105),
('k-878-silver-to-tide-20270101','return.patch','f9a8d1f8ea089c2dcdf8add7ba11c618519494d81bc1dcbe00c7ca68312c6f04','5cb5bdcd19431db0ccfe3d9c0e7ce5f7bf16382f828192f9c4afca26a22bb219',878,105)]
target=STAGES[-1][3]
web='781bdc8e9b83e1d8d3b1b0cc7d8eeadac86451729c1a91cbcfea27db0089ac62'
inputs=[require(here.parent/k/n,d)for k,n,d,*_ in STAGES]
desk=require(here/'silver-web.json','451ed00f884b871cbc9fcda5e951d6af5c127a0f224ea89358ced8b45985feb6')
assert sha(m.compact(json.loads(desk)))==web and len(json.loads(desk))==101
out.mkdir()
job=out/'inputs';source=job/'coach';a=out/'android-kit'
for k,v in seed.items():put(source/k,v)
for k in ('SHA256SUMS','flags.json'):put(job/k,(prior/'inputs'/k).read_bytes())
put(job/'manifest.json',desk)
shutil.copytree(prior/'inputs/kit',job/'kit',symlinks=True)
shutil.copytree(prior/'inputs/public',job/'public')
(job/'node_modules').symlink_to(job/'kit/node_modules',target_is_directory=True)
assert manifest(tree(job/'public'))==m.ART
def check(expected,count,pins):
 raw=tree(source)
 assert len(raw)==count and digest(raw)==expected
 table=json.loads(raw['tools/m04-69.mjs'].split(b'const proof=')[1].split(b'\nfunction attachRidge')[0])['files']
 assert len(table)==pins and all(sha(raw[k])==v for k,v in table.items())
 return raw
states=[(m.SOURCE,877,103)]+[v[3:]for v in STAGES]
for i,delta in enumerate(inputs):
 m.apply(source,delta);check(*states[i+1]);m.apply(source,delta,again=True)
for i in (2,1,0):
 m.apply(source,inputs[i],reverse=True);check(*states[i])
assert tree(source)==seed
for i,delta in enumerate(inputs):m.apply(source,delta);current=check(*states[i+1])
assert current.keys()-seed.keys()=={'src/world/rail-footing.ts'}and not seed.keys()-current.keys()
changed={k:[sha(seed[k]) if k in seed else None,sha(v)]for k,v in current.items()if seed.get(k)!=v}
assert len(changed)==10
assert h(source/'package-lock.json')=='42709e94cc046b50e3cc48bd459e8b8b19d0668e77df05e8fe71bee9c64de30f'
# A06 package, storage identifiers, and wire schemas stay unchanged.
ver='878.DryBank.Silver.Return.Trace.6';rec='D878-A06';label='DryBank-878-Silver-Return'
ident=[(m.SOURCE,target),(m.REC,rec),(m.LABEL,label)]
observer='e6670753621aba3c51896612de887f844f379f9290a32f6d16ec89e2b78a8560'
updates={
 'observer/build.py':[(m.OBS,observer),('Journal Straight 877','Silver Return 878'),(m.SOURCE,target),(m.WEB,web),('len(base)==877','len(base)==878'),('len(locked)==103','len(locked)==105')],
 'observer/frame-core.mjs':ident,
 'project/'+m.JAVA+'FrameTransfer.java':ident,
 'project/'+m.JAVA+'Game.java':[(m.VER,ver)],
 'project/app/build.gradle':[(m.VER,ver)],
 'project/app/src/main/AndroidManifest.xml':[(m.VER,ver),('游记路基逐帧','银岭返程逐帧')],
 'reader/read-trace.mjs':[('5c6965cca85cfa34dca9f3bbaf2307cfe5951c6c988ddf23b33a0d00c19c599e','918e4ac67a78fd6fdc52df8f4df4c41f35127914665b5d6a7d5af6ab8fda96c5')],
 'reader/check-report.mjs':ident+[('DryBank 877 A06','DryBank 878 A06')]}
def adapt(data,pairs,back=False):
 for x,y in pairs:
  if back:x,y=y,x
  assert data.count(x.encode())==1 and y.encode()not in data,x
  data=data.replace(x.encode(),y.encode())
 return data
for k,v in kit.items():
 sub=updates.get(k,[])
 value=adapt(v,sub)
 assert adapt(value,sub,True)==v
 put(a/k,value)
new=tree(a)
assert {k for k in new if kit[k]!=new[k]}==updates.keys()
assert h(a/'observer/android-port.mjs')=='42c3317d5e4aeb16ede50252d398f85c1c4bfbc8e2f6522810e03f0fc77feb21'
assert h(a/'observer/overlay.mjs')=='8e43b98eed1eb13c24030bf716ae5818fa863114e6e6f3f88d96b8585696f4c4'
assert new['reader/read-trace.mjs'].count(sha(new['reader/check-report.mjs']).encode())==1
save(out/'lineage.json',dict(originalKit=digest(kit),kit=digest(new),sourceSteps=states,steps=[v[:3]for v in STAGES],
  sourceChanges=changed,identityChanges=sorted(updates),unchanged=sorted(kit.keys()-updates.keys()),
  applicationId=m.APP,namespaceChanged=False,reverseSource=True,reverseHost=True,duplicateRejected=True,
  originalReference=m.WEB,desktop=web,source=target,oldWire=m.REC,oldVersion=m.VER,lock=h(source/'package-lock.json')))
print('All three reversible deltas, dependencies and A06 identity checks passed',flush=True)
m.OBS=observer;m.SOURCE=target;m.WEB=web;m.VER=ver;m.REC=rec;m.LABEL=label
# The unchanged A06 observer runs its own 30 save-scope checks and all original host assertions.
meta=m.android(out,job,a)
def attestation(root):return m.load(root/'compilation/build/observed.json')
before,after=attestation(prior),attestation(out)
assert h(prior/'compilation/build/observed.json')==a06['observer']
assert {k for k in before.keys()|after.keys() if before.get(k)!=after.get(k)}=={'transformedMain'}
meta.update(sourceFiles=len(current),sourcePins=105)
(out/'android.json').write_text(json.dumps(meta,ensure_ascii=False,sort_keys=True,indent=1)+'\n')
entry=(out/'AndroidProject'/m.ASSETS/meta['entry']).read_bytes()
for txt in ['换乘银岭客车','沿站台走向外坡','已到松岭南站 · 请留在站台内','走上银岭站台']:
 assert txt.encode() in entry or json.dumps(txt,ensure_ascii=True)[1:-1].encode() in entry,txt
assert all(x.encode()not in entry for x in [a06['source'],a06['build'],a06['recorder']])
assert digest(tree(prior/'android-kit'))==digest(kit) and tree(prior/'inputs/coach')==seed
assert digest(tree(prior/'AndroidProject'))==a06['projectTree']
for k in ['android.json','lineage.json','project-files.json']:
 if (here/k).exists():assert (out/k).read_bytes()==(here/k).read_bytes(),k
print('Pinned source only. No Gradle, package or device.',flush=True)
