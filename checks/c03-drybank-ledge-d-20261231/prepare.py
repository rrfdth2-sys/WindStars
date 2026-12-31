"""Reuse the pinned full-world CPUOnly observer. Only input paths and expected build digests change."""
from pathlib import Path
import json,hashlib,sys,os,subprocess
assert __debug__
os.umask(0o077)
obs,kit,base,dry,candidate,dest=[Path(n).resolve()for n in sys.argv[1:]]
def sha(b):return hashlib.sha256(b).hexdigest()
def h(p):return sha(p.read_bytes())
def load(p):return json.loads(p.read_bytes())
stamp=load(candidate/'receipt.json')
assert stamp['DOnly']==['src/cartography/props.ts'] and stamp['after']==load(Path(__file__).with_name('bake.json'))['after']
assert stamp['source']=='6d216453c11fc514327e0903eaa03cfe4e886a64887c1c096c25eac0c361ff6a'
assert stamp['base']=='34267cc88a3c14bd32276e876be7d350b503556814c215638df50d0540e6d145'
assert stamp['webA']=='574e2a40605c3647f4a923c9104b78c85f83a2d3c0a764126ae6c4fca6fe28ee'
assert h(obs/'build.py')=='306c1620c8fd696c049670aa51ffa0555d0c8efc8522661a30ac91a588f008be'
assert h(obs/'overlay.mjs')=='99938ca04e0907f23103cdede68d8c7bad8ec2b7267b322bd7cb06051134ba8a'
assert h(obs/'frame-core.mjs')=='1715a10778689614e30214e69f8d456f91acd61306549d6fc0ae6e198444a79a'
d={}
dest.mkdir()
for arm,v in [('D',candidate)]:
 work=dest/arm
 work.mkdir()
 # A tiny mount table prevents a second source snapshot or duplicate dependency installation.
 u=work/'mount';u.mkdir()
 for rel,src in [('brook',v),('CloudBrook-Private',v/'CloudBrook-Private'),('node_modules',base/'node_modules'),('public',base/'public')]:
  (u/rel).symlink_to(src,target_is_directory=True)
 for k in ['overlay.mjs','frame-core.mjs']:(work/k).write_bytes((obs/k).read_bytes())
 # Isolate Vite temporary output outside the dependency library. Reuse immutable files.
 source=work/'source';source.mkdir()
 for top in (v/'coach').iterdir():
  if top.name=='node_modules':continue
  for f in ([top]if top.is_file()else top.rglob('*')):
   if f.is_file():
    p=source/f.relative_to(v/'coach');p.parent.mkdir(parents=True,exist_ok=True)
    assert not f.is_symlink();os.link(f,p)
 deps=source/'node_modules';deps.mkdir()
 for f in (base/'node_modules').iterdir():
  if not f.name.startswith('.vite'):(deps/f.name).symlink_to(f,target_is_directory=f.is_dir())
 s=(obs/'build.py').read_text()
 for old,new in [('9040000a2119be6af4e44487781c897398890d60aab8d9d20800bdeac1a523b3',stamp['base'if arm=='A'else'source']),
 ('df1be56ee50f45b8656c6f781482c472be0a85fb7af144b202ec68acb158e72e',stamp['web'+arm]),
 ('9b253ca6be0a06f9103151fb4a3fd347fc44bd819c2a81d2ce52f1fc73577974',stamp['launcher'+arm])]:
  assert s.count(old)==1;s=s.replace(old,new)
 (work/'build.py').write_text(s)
 subprocess.run([sys.executable,'-B',work/'build.py',kit,u,work,'stock'],check=True)
 d[arm]=load(work/'stock/trace-build.json')
 d[arm]['dom']=h(work/'stock/dom.json')
 assert d[arm]['raw']==stamp['web'+arm]
 assert d[arm]['flags']==57 and d[arm]['fixed']==70 and d[arm]['files']==101
assert d['D']['observed']!=d['D']['raw']
(dest/'observers.json').write_text(json.dumps(d,indent=1)+'\n')
