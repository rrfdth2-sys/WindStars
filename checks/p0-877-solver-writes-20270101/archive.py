"""Extract anonymous test logs and verify the two immutable desktop file trees. No profile content."""
import hashlib,json,sys,gzip,base64,re
from pathlib import Path
if not __debug__:raise RuntimeError('assertions required')
H,N,P,OUT=[Path(x).resolve()for x in sys.argv[1:]]
old=N/'WindStars-Journal-Straight-20270101';new=H/'trial/WindStars-Solver-Window-20270101'
def sha(b):return hashlib.sha256(b).hexdigest()
def load(p):return json.loads(p.read_bytes())
def append(b,k):
 target=OUT/k
 if target.exists():assert target.read_bytes()==b,k
 else:
  with target.open('xb')as f:f.write(b)
def pack(data,k):
 assert not re.search(rb'(/workspace/|/home/agent/|/mnt/data/|libfile_|BEGIN (RSA |OPENSSH )?PRIVATE|github_pat_)',data)
 append(base64.b64encode(gzip.compress(data,compresslevel=9,mtime=0))+b'\n',k+'.gz.b64')
 packed[k]={'bytes':len(data),'SHA256':sha(data)}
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
for t,h,s in [(old,'c44f41c1b98a1c3ae019919be8336abe636a9e44d018be94526f7360d043c3be','c0fb5bfd4628709bbc3461ce0abe12157bc0927561c21bfab7c96801d4a0831d'),(new,'4e8b03e1daf0c3a0e2b08681d635ddeb4d4a96b3c72ed608601b08dd35d33ae1','de4b32175bb753274169d1abe6ea8b83c61257fb4e49041c85fb017d37c657aa')]:
 f=t.parent/'files.json';assert sha(f.read_bytes())==h and inventory(t)==load(f)
 assert hashSource(t.parent/'source/coach')==s
def norm(d):
 def name(k):return re.sub(r'-[\w-]{8}\.js$','.js',k)
 files={name(p.relative_to(d).as_posix()):p for p in d.rglob('*')if p.is_file()}
 assert len(files)==101
 return files
x=norm(old/'web');y=norm(new/'web')
assert set(x)==set(y)
diff={'same':0,'references':[],'codeChanges':[]}
for k,p in x.items():
 a,b=p.read_bytes(),y[k].read_bytes()
 if a==b:diff['same']+=1;continue
 if k.endswith('.js')or k.endswith('.html'):
  for n in x:
   if n.endswith('.js')and x[n].name!=y[n].name:a=a.replace(x[n].name.encode(),y[n].name.encode())
 diff['references' if a==b else 'codeChanges'].append(k)
for s in ['references','codeChanges']:diff[s].sort()
append((json.dumps(diff,indent=1)+'\n').encode(),'web-diff.json')
for name in ['source','build','launcher','files']:
 append((new.parent/(name+'.json')).read_bytes(),name+'.json')
append((new.parent/'production/manifest.json').read_bytes(),'manifest.json')
for ref in ['A1','B','A2','B2']:
 append((H/ref/'route.json').read_bytes(),'walk-'+ref+'.json')
for name in ['station','station-write']:append((H/'station'/(name+'.json')).read_bytes(),name+'.json')
append((H/'B2/guards.json').read_bytes(),'guards.json')
packed={}
for version in ['A1','B']:pack((H/'pair'/version/'warm.json').read_bytes(),'warm-'+version+'.json')
append((H/'pair/order.json').read_bytes(),'order.json')
original=(P/'station.json').read_bytes()
assert sha(original)=='3ffa15f2894f71ed74154ec26a49dd1f5aa811cfecccfa053a97198e672962ad'
pack(original,'station-prior.json')
append((json.dumps(packed,indent=1)+'\n').encode(),'compressed.json')
print(diff);print(packed)
