"""Recheck existing A and B in place. Save anonymized traces, never game/profile directories."""
from pathlib import Path
import sys,json,base64,hashlib,gzip,re,subprocess,os
if not __debug__:raise SystemExit('enable assertions')
here=Path(__file__).resolve().parent
prior=here.parent/'p0-877-before-step-20270101'
H,WEB,A,B,ASSETS,OUT=[Path(x).resolve()for x in sys.argv[1:]]
assert OUT.is_dir() and not any(OUT.is_relative_to(x)for x in (WEB,A,B,ASSETS,prior))
os.umask(0o077)
def sha(b):return hashlib.sha256(b).hexdigest()
def load(p):return json.loads(p.read_bytes())
def append(b,k):
 target=OUT/k
 if target.exists():assert target.read_bytes()==b,k
 else:
  with target.open('xb')as f:f.write(b)
def pack(data,k):
 assert not re.search(rb'(/workspace/|/home/agent/|/mnt/data/|libfile_|BEGIN (RSA |OPENSSH )?PRIVATE|github_pat_)',data)
 stream=base64.b64encode(gzip.compress(data,compresslevel=9,mtime=0))
 parts=[]
 for n in range(0,len(stream),34000):
  part=k+'.gz.b64.'+str(len(parts))
  parts.append(part)
  append(stream[n:n+34000]+b'\n',part)
 packed[k]={'bytes':len(data),'SHA256':sha(data),'parts':parts}
def inventory(x):
 r={}
 for p in sorted(x.rglob('*')):
  assert not p.is_symlink()
  if p.is_file():r[p.relative_to(x).as_posix()]=sha(p.read_bytes())
 return r
def hashSource(root):
 h=hashlib.sha256();files={}
 for x in root.iterdir():
  if x.name=='node_modules':continue
  for p in [x]if x.is_file()else x.rglob('*'):
   assert not p.is_symlink()
   if p.is_file():files[p.relative_to(root).as_posix()]=p
 for k,p in sorted(files.items()):h.update(k.encode()+b'\0'+p.read_bytes()+b'\0')
 assert len(files)==877
 return h.hexdigest()

def record(k,x):append((json.dumps(x,indent=1,ensure_ascii=False)+'\n').encode(),k)
def digest(f):return sha(f.read_bytes())
def checkp(p):return p.is_file()and not p.is_symlink()
pinned='9e14171e81850a148dc4953004fc220c00de4d54aef7b627d5656101f02e89b7'
assert digest(prior/'SHA256SUMS')==pinned
subprocess.run(['sha256sum','--quiet','--check','SHA256SUMS'],cwd=prior,check=True)
src=load(prior/'source.json')
delta=prior/'ranges.patch'
assert digest(delta)==src['patchSHA'] and delta.stat().st_size==10515
art=inventory(ASSETS)
assert len(art)==70
inputs=dict(commit='0382fda55d12c7e6553f3df0f9ffe63b71154849',proof=pinned,
 delta={k:dict(sha256=digest(prior/k),bytes=(prior/k).stat().st_size)for k in ('ranges.patch','source.py','build.py')},
 changed=src['changed'],identical=873)
cases=[('A',A,'WindStars-Journal-Straight-20270101',src['oldSource'],src['oldWeb'],'c44f41c1b98a1c3ae019919be8336abe636a9e44d018be94526f7360d043c3be'),
       ('B',B/'trial','WindStars-Before-Step-20270101',src['source'],load(prior/'launcher.json')['web'],'e822e7b52e0612252adfda2da454606f9318378017b06f18fe8b3ae159bb88f1')]
for key,root,dirname,expected,web,files in cases:
 tree=root/'source/coach'
 app=root/dirname
 assert hashSource(tree)==expected
 for f,hashes in src['changed'].items():assert digest(tree/f)==hashes['old'if key=='A'else'new']
 assert digest(tree/'package-lock.json')==src['lock']
 assert digest(root/'files.json')==files
 actual=inventory(app)
 assert actual==load(root/'files.json') and len(actual)==121
 manifest=load(root/'production/manifest.json')
 assert len(manifest)==101==sum(p.startswith('web/')for p in actual)
 assert len(set(m['name']for m in manifest))==101
 for m in manifest:
  assert actual['web/'+m['name']]==m['sha256'] and (app/'web'/m['name']).stat().st_size==m['bytes']
 for k,v in art.items():assert actual['web/'+k]==v
 launch=load(root/'launcher.json');build=load(root/'build.json')
 assert launch['source']==expected==build['source'] and build['manifest']==launch['web']==web and launch['launcher']==actual['play.mjs']
 assert not launch['memoryOverlay'] and build['direct'] and build['typecheck'] and build['flagsAdded']==[]
 assert build['effective']==57 and build['storage']==30 and build['rejected']==6
 if key=='B':
  for f in ('launcher.json','build.json'):
   assert digest(root/f)==digest(prior/f)==digest(here/f)
  assert digest(root/'production/manifest.json')==digest(prior/'manifest.json')
 result=subprocess.check_output(['node','play.mjs','--verify'],cwd=app,text=True,env={'HOME':str(H),'TMPDIR':str(H),'LANG':'C.UTF-8','PATH':os.environ['PATH']}).strip()
 assert result=='OK 101 '+web
 assert inventory(app)==actual
 cmd=['git','apply','--no-index','--whitespace=error','--check']
 direction=['--reverse']if key=='B'else []
 subprocess.run(cmd+direction,cwd=tree,input=delta.read_bytes(),check=True)
 assert subprocess.run(cmd+([]if direction else['--reverse']),cwd=tree,input=delta.read_bytes(),capture_output=True).returncode!=0
 inputs[key]=dict(source=expected,sourceFiles=877,web=web,webFiles=101,runtimeFiles=len(actual),fileList=files,identicalArt=len(art),
  launcher=launch['launcher'],profile=launch['profile'],index=build['indexSHA'],css=build['cssSHA'],saveBridge=actual['desktop-save.mjs'],
  manifestFile=digest(root/'production/manifest.json'),lock=src['lock'],verify=result,patchCheck='reverse'if direction else 'forward',wrongDirectionRejected=True)
assert hashSource(B/'applied')==inputs['B']['source']and hashSource(B/'rolled')==inputs['A']['source']
assert inputs['A']['saveBridge']==inputs['B']['saveBridge'] and inputs['A']['css']==inputs['B']['css'] and inputs['A']['profile']!=inputs['B']['profile']
inputs.update(applied=hashSource(B/'applied'),rolled=hashSource(B/'rolled'),dom=digest(H/'dom.json'),nativeDriver=digest(here/'cold.mjs'),browserDriver=digest(here/'smoke.mjs'))
record('integration.json',inputs)
packed={}
for phase in ['B','A']:pack((H/phase/'cold.json').read_bytes(),phase+'.json')
pack((WEB/'smoke.jsonl').read_bytes(),'smoke.jsonl')
for phase in ['A','B']:
 text=(H/phase/'trace.log').read_bytes()
 assert b'WARNING: Multiple instances of Three.js being imported.'in text and b"using deprecated parameters"in text
 if re.search(rb'(?:https?://|[/](?:home|workspace|mnt)[/]|PRIVATE KEY|token=)',text):raise ValueError('unexpected local output')
 append(text,phase+'.trace.log')
lease=load(WEB/'lease.json')
assert lease['driver']==inputs['browserDriver']and lease['candidate']==inputs['B']['web']and lease['exit']==0
append((WEB/'lease.json').read_bytes(),'lease.json')
record('compressed.json',packed)
print('OK 2x877 sources, 2x121 files, 2x101 verified, 70 identical assets, exact forward and reverse.',list(packed))
