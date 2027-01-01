"""Read-only identities and helpers for the W02 desktop sidecar."""
from pathlib import Path,PurePosixPath
import os,sys,json,zipfile,hashlib,base64,zlib,bisect,re,subprocess
if not __debug__:raise SystemExit('Assertions required')
os.umask(0o077)
HERE=Path(__file__).resolve().parent
SOURCE='c0fb5bfd4628709bbc3461ce0abe12157bc0927561c21bfab7c96801d4a0831d'
RAW='b571493a29fe120239530cf64058295e7b2cf7554e58e7fbf815bd73e974c9e1'
A06='e18163093d8ee760eafa37cfe89a64433ff81f04ef4cf89e20bf94e839327c0f'
A06TREE='b5505915bc68c63443e9d652ff64a4c812f1eb2c9017e8e38d69d3e727356578'
W01='ab3f017068bf1bbd0a067d23b1dd5db04d3dbf1d9d7694d9959d13dc2bc88b51'
PZIP='2eb6289d00bb1febc16d104f11694591131e7daf482e3593213ccee9bff23c28'
PINS='828b2026679d8c647c6fcd5c475d1f117e99baf0999ee1b0166c883557e0daf4'
PARENT='WindStars-Journal-Straight-20270101'
NAME='WindStars-Journal-Straight-Trace-W02'
WROOT='WindStars-K876-DryBank-Windows-Trace-Private-20270101'
ART='b2997732e85a4262860b20f54244222073d1f97d52fcbb3eb4178c9ba604e091'
RT='a340a2adca614f8eaf04309fa599d2cf146e21f8521491d1a6d3117af4153a99'
APP='DryBank-877-Journal-Straight'
PROFILE='R8-63-DryBank-877-Journal-Straight-W02-20270101'
DEST='DryBank-877-W02'
PREFIX='windstars.drybank877.wintrace2.'
REC='D877-W02'
ENTRY='assets/index-DIXeZPBr.js'
YARD='assets/m02-unified-yard.local-Drlk6oBR.js'
BASE='assets/index-CNUtIVIA.js'
ASSETS='app/src/main/assets/'
def sha(b):return hashlib.sha256(b).hexdigest()
def h(p):return sha(p.read_bytes())
def load(p):return json.loads(p.read_bytes())
def compact(d):return json.dumps(d,separators=(',',':'),ensure_ascii=False).encode()
def put(p,b):
 p.parent.mkdir(parents=True,exist_ok=True)
 with p.open('xb')as f:f.write(b)
def save(p,v):put(p,(json.dumps(v,ensure_ascii=False,sort_keys=True,indent=1)+'\n').encode())
def safe(k):
 p=PurePosixPath(k)
 assert p.parts and p.as_posix()==k and not p.is_absolute() and '..'not in p.parts and not re.search(r'[\\:\x00-\x1f]',k)
 return k
def inv(d):return {k:sha(v)for k,v in sorted(d.items())}
def tree(root):
 assert root.is_dir() and not root.is_symlink()
 data={}
 for p in root.rglob('*'):
  assert not p.is_symlink(),p.name
  if p.is_file():data[safe(p.relative_to(root).as_posix())]=p.read_bytes()
 return data
def digest(d):
 v=hashlib.sha256()
 for k,b in sorted(d.items()):v.update(k.encode()+b'\0'+b+b'\0')
 return v.hexdigest()
def rows(d):return [dict(name=k,bytes=len(b),sha256=sha(b))for k,b in sorted(d.items())]
def manifest(d):return sha(compact(rows(d)))
def sub(d,s):return {k[len(s):]:v for k,v in d.items()if k.startswith(s)}
def once(s,before,after,n=1):
 assert s.count(before)==n,(before[:68],s.count(before),n)
 return s.replace(before,after)
def archive(p,root,dg,count,pin,select=lambda k:True):
 assert h(p)==dg
 with zipfile.ZipFile(p)as z:
  prefix=root+'/'
  assert len(set(z.namelist()))==len(z.namelist())==count
  raw=z.read(prefix+'SHA256SUMS')
  assert sha(raw)==pin
  checks={safe(k):v for v,k in (line.split('  ',1)for line in raw.decode().splitlines())}
  assert len(checks)==count-1 and set(z.namelist())=={prefix+k for k in [*checks,'SHA256SUMS']}
  out={k:z.read(prefix+k)for k in checks if select(k)}
  assert all(sha(b)==checks[k]for k,b in out.items())
  return dict(out,SHA256SUMS=raw)
def prod(p):return archive(p,PARENT,PZIP,123,PINS)
def run(where,*args,code=0,timeout=75,extra=None):
 env=dict(PATH=os.environ['PATH'],HOME=str(where.parent),TMPDIR=str(where.parent),LANG='C.UTF-8',PYTHONDONTWRITEBYTECODE='1')
 if extra:env.update(extra)
 r=subprocess.run(args,env=env,cwd=where,capture_output=True,timeout=timeout)
 if r.returncode!=code:
  print(r.stdout.decode(errors='replace')[-370:],r.stderr.decode(errors='replace')[-830:],file=sys.stderr)
  raise RuntimeError('unexpected exit '+str(r.returncode))
 return r
