"""Verify cached exact production outputs without invoking a compiler. Use an empty private work directory."""
from pathlib import Path
import hashlib,json,subprocess,sys,shutil
assert __debug__
S,B,K,css,dest=map(lambda s:Path(s).resolve(),sys.argv[1:])
def read(p):return json.loads(p.read_bytes())
def h(b):return hashlib.sha256(b).hexdigest()
def git(b):return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
def fs(p):
 out={}
 for top in p.iterdir():
  if top.name=='node_modules':continue
  assert not top.is_symlink()
  for f in ([top] if top.is_file() else top.rglob('*')):
   assert not f.is_symlink()
   if f.is_file():out[f.relative_to(p).as_posix()]=f.read_bytes()
 return out
def root(v):
 sha=hashlib.sha256()
 for k,b in sorted(v.items()):sha.update(k.encode()+b'\0'+b+b'\0')
 return sha.hexdigest()
def mani(v):
 rows=[dict(name=k,bytes=len(b),sha256=h(b)) for k,b in sorted(v.items())]
 return h(json.dumps(rows,ensure_ascii=False,separators=(',',':')).encode())
pins={'candidate.patch':'a075f036cbd7dfb295b1bd87593696227d23cf60','build-lock.patch':'9e75a698f7edcd87775452a58e79144063c7b891','production.json':'f03ed8d39b0138ccdef0e3da79590194aedb7366','SHA256SUMS':'56597d1ae07edc7b2db224680140a20fa09081d5'}
for k,v in pins.items():assert git((K/k).read_bytes())==v
for line in (K/'SHA256SUMS').read_text().splitlines():
 digest,k=line.split()
 assert h((K/k).read_bytes())==digest
record=read(K/'production.json')
a=fs(S/'coach');b=fs(B/'build-on/coach');ssr=fs(B/'coach')
web=fs(S/'runner/web');shared=fs(S/'runner/runtime')
assert len(a)==854 and len(b)==len(ssr)==855 and len(web)==101 and len(shared)==17
assert mani(web)==record['reverse']['manifestInMemory']=='84b734187b5d1213b64965e5cae3a1ad08b603a232fc51af2a4362e9a13f90cb'
assert root(a)==record['reverse']['source'] and root(b)==record['on']['source'] and root(ssr)==record['on']['runtimeSource']
assert root(fs(B/'build-reverse/coach'))==root(a)
assert h(css.read_bytes())==read(S/'result.json')['uiCSS']
assert read(B/'build-on/flags.json')==read(S/'flags.json')|{'VITE_WS_PRIVATE_P0_RETURN_123':'1'}
assert mani(shared)=='a340a2adca614f8eaf04309fa599d2cf146e21f8521491d1a6d3117af4153a99'
play=(S/'runner/play.mjs').read_bytes()
assert h(play)=='e5610cbb69c84a71b6b82b2be56aaf1bbc11fb2df9240c75741f478800ce75ec'
runtime={'web/'+k:v for k,v in web.items()}|{'runtime/'+k:v for k,v in shared.items()}|{'play.mjs':play,'web.manifest.json':(S/'manifest.json').read_bytes()}
assert len(runtime)==120 and root(runtime)==read(S/'result.json')['current120']
assert not dest.exists()
dest.mkdir(mode=0o700)
def put(base,files):
 for k,v in files.items():
  p=base/k;p.parent.mkdir(exist_ok=True,parents=True);p.write_bytes(v)
undo=dest/'reverse';put(undo,b)
for k,expected in [('build-lock.patch',ssr),('candidate.patch',a)]:
 for flags in [['--check'],[]]:
  subprocess.run(['git','apply','--no-index','--reverse','--whitespace=error-all',*flags,'-'],input=(K/k).read_bytes(),check=True,cwd=undo)
 assert fs(undo)==expected
baseline=fs(B/'build-reverse/web')
fixed={k:v for k,v in web.items() if k not in baseline}
assert len(fixed)==70 and {k for k in fixed if k.endswith(('.css','.html','.js'))}=={'basis/basis_transcoder.js'}
def fill(mode):
 m=fs(B/('build-'+mode)/'web')
 assert len(m)==31 and not fixed.keys() & m.keys()
 assert m['index.html'].count(b'  </head>')==1
 m['index.html']=m['index.html'].replace(b'  </head>',b'    <style>'+css.read_bytes()+b'</style>\n  </head>')
 full=m|fixed
 assert mani(full)==record[mode]['manifestInMemory']
 return full
assert fill('reverse')==web
on=fill('on');off=fill('off')
assert len(on)==len(off)==101 and sum(on.get(k)==v for k,v in web.items())==85
assert b'p0.return.band.' in b''.join(on.values()) and b'p0.return.band.' not in b''.join(web.values())
boot=play.replace(mani(web).encode(),mani(on).encode())
assert boot!=play and boot.replace(mani(on).encode(),mani(web).encode())==play
put(dest/'runner/web',on);put(dest/'runner/runtime',shared);put(dest/'runner',{'play.mjs':boot})
assert fs(dest/'runner/web')==on and fs(dest/'runner/runtime')==shared
assert root(fs(B/'build-on/coach'))==root(b) and fs(S/'coach')==a and fs(S/'runner/web')==web
bank='studio/examples/m02/jade-west-return.geometry.json'
fixture='tests/m02-unified-touch.mjs'
assert b'windstars.base.network.jade-valley' in a[fixture] and b'platform.center.map' in a[fixture]
result=dict(base='54946666744e73fb7a04f08e4ecc4f8946621537',candidate='52fb643fbd635bde843fa39deb433fa15c35ba8b',pins=pins,sourceA=root(a),sourceB=root(b),ssrB=root(ssr),manifestA=mani(web),manifestB=mani(on),manifestOff=mani(off),common70=root(fixed),launcherA=h(play),launcherB=h(boot),runtime17=mani(shared),baseline120=root(runtime),sourceUndo854=root(fs(undo)),webUndo101=mani(fill('reverse')),station=h(a[bank]),existingTest=h(a[fixture]),changedSource=sorted(k for k in b if a.get(k)!=b[k]),changedFlag='VITE_WS_PRIVATE_P0_RETURN_123=1',unchangedByPath=85,rebuilt=False)
print(json.dumps(result,indent=2))
