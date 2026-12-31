"""Reuse the pinned full-world CPUOnly observer. Only input paths and expected build digests change."""
from pathlib import Path
import json,hashlib,sys,os,subprocess
assert __debug__
os.umask(0o077)
obs,kit,base,dry,dest=[Path(n).resolve()for n in sys.argv[1:]]
def sha(b):return hashlib.sha256(b).hexdigest()
def h(p):return sha(p.read_bytes())
def load(p):return json.loads(p.read_bytes())
stamp=load(dry/'receipt.json')
assert stamp['source']=='b3086ab6c10fe5ea023a94eb9ebd0266036d624c38b033d17b0dcc24f81594dc' and stamp['patch']=='e19223730ce5b10f2b515ea543ba067944334642dd8649f32588028903ab6eee'
assert h(obs/'build.py')=='306c1620c8fd696c049670aa51ffa0555d0c8efc8522661a30ac91a588f008be'
assert h(obs/'overlay.mjs')=='99938ca04e0907f23103cdede68d8c7bad8ec2b7267b322bd7cb06051134ba8a'
assert h(obs/'frame-core.mjs')=='1715a10778689614e30214e69f8d456f91acd61306549d6fc0ae6e198444a79a'
d={}
dest.mkdir()
for arm,v in [('B',dry)]:
 work=dest/arm
 work.mkdir()
 # A tiny mount table prevents a second source snapshot or duplicate dependency installation.
 u=work/'mount';u.mkdir()
 for rel,src in [('brook',v),('CloudBrook-Private',v/'CloudBrook-Private'),('node_modules',base/'node_modules'),('public',base/'public')]:
  (u/rel).symlink_to(src,target_is_directory=True)
 for k in ['overlay.mjs','frame-core.mjs']:(work/k).write_bytes((obs/k).read_bytes())
 # The candidate's private read adapter still enforces a single exact entry digest.
 probe=work/'overlay.mjs'
 prev='e703aadceaf4cae5f5b46180b0dfe7c5c79038eeea714f23bbcb111ded304289'
 nxt='b919021bd04bcb22ada3a72ddd716d40c4b0c2fecc86eedc991a07551d7bb844'
 assert probe.read_text().count(prev)==1 and h(v/'coach/src/main.ts')==nxt
 probe.write_text(probe.read_text().replace(prev,nxt))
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
 for old,new in [('93ffd64a18bb4acece1d0fad05c87780ea06636131bd0db242c9667d2330bcb2','e14f8e58809641fba50b880f829745c39a45d90c254dc9af220dd07dca862384'),('9040000a2119be6af4e44487781c897398890d60aab8d9d20800bdeac1a523b3',stamp['source']),
 ('df1be56ee50f45b8656c6f781482c472be0a85fb7af144b202ec68acb158e72e',stamp['web'+arm]),
 ('9b253ca6be0a06f9103151fb4a3fd347fc44bd819c2a81d2ce52f1fc73577974',stamp['launcher'+arm])]:
  assert s.count(old)==1;s=s.replace(old,new)
 (work/'build.py').write_text(s)
 subprocess.run([sys.executable,'-B',work/'build.py',kit,u,work,'stock'],check=True)
 d[arm]=load(work/'stock/trace-build.json')
 d[arm]['dom']=h(work/'stock/dom.json')
 assert d[arm]['raw']==stamp['web'+arm]
 assert d[arm]['flags']==57 and d[arm]['fixed']==70 and d[arm]['files']==101
assert d['B']['dom']=='1ac0cf826b602236006013124bd72156c41d48a3d6c06f972a3771ff3ec1dde2'
assert d['B']['observed']=='0b86220c71bcb353bb53eedcd62c7ff78661a7578f86d9e3589ab56127aa6633'
dom=(work/'stock/dom.json').read_bytes()
assert sha(dom.replace(b'./assets/index-qOYvzeOH.js',b'./assets/index-GP0WrtUG.js'))=='8eaa0f4a3757def19ce2765f142e0bc034b0d5a44de855d8df55ef3c0a7a141a'
(dest/'observers.json').write_text(json.dumps(d,indent=1)+'\n')
