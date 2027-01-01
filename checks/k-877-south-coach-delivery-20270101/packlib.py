"""Generate deterministic Windows-compatible archives. Normal player files carry no profile data."""
from pathlib import Path,PurePosixPath
import io,hashlib,stat,json,zipfile,re,os
if not __debug__:raise SystemExit('enable assertions')
GAME='WindStars-Journal-Straight-20270101'
DELTA='WindStars-Journal-Straight-Offline-Delta-20270101'
TERRAIN='WindStars-DryBank-Terrain-Offline-20270101'
BASE='WindStars-DryBank-Integrated-Offline-20270101'
TERRAIN_SHA='2be7ef59d08e98e380ddba5b25ad4e45cd8571169f61c16c84e169d89b729a6d'
SOURCE='c0fb5bfd4628709bbc3461ce0abe12157bc0927561c21bfab7c96801d4a0831d'
WEB='b571493a29fe120239530cf64058295e7b2cf7554e58e7fbf815bd73e974c9e1'
INDEX='c44f41c1b98a1c3ae019919be8336abe636a9e44d018be94526f7360d043c3be'
PROFILE='R8-63-127K-Journal-Straight-20270101'
def sha(b):return hashlib.sha256(b).hexdigest()
def h(p):return sha(p.read_bytes())
def load(p):return json.loads(p.read_bytes())
def text(x):return (json.dumps(x,ensure_ascii=False,indent=1)+'\n').encode()
def checkkey(k):
 p=PurePosixPath(k)
 assert p.as_posix()==k and not p.is_absolute()and len(k)<210
 assert not re.search(r'[:*?"<>|\\\x00-\x1f]',k)
 assert not set(('.git','.env','.ssh','node_modules','Profile','Default','userdata','saves','.cache','Local Storage')).intersection(p.parts)
 assert all(not t.startswith('.')and not t.endswith((' ','.'))and t!='..' for t in p.parts)
 assert not re.search(r'(?i)\.(apk|keystore|jks|pfx|pem|priv|key|p12|pyc|sqlite|db|log|map)$',k)
def directory(root):
 assert root.is_dir()and not root.is_symlink()
 found={}
 for f in sorted(root.rglob('*')):
  assert not f.is_symlink()
  if f.is_file():
   key=f.relative_to(root).as_posix()
   checkkey(key)
   found[key]=f.read_bytes()
 assert len(set(k.casefold()for k in found))==len(found)
 return found
def hashes(entries):return {k:sha(v)for k,v in entries.items()}
def sums(entries):
 return ''.join(sha(data)+'  '+name+'\n'for name,data in sorted(entries.items())).encode()
def verified(entries):
 assert entries['SHA256SUMS']==sums({k:v for k,v in entries.items()if k!='SHA256SUMS'})
def archive(label,entries):
 assert len(entries)==len(set(n.casefold()for n in entries))
 verified(entries)
 target=io.BytesIO()
 with zipfile.ZipFile(target,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6)as z:
  for k,b in sorted(entries.items()):
   checkkey(k)
   assert not re.search(rb'-----BEGIN (?:RSA |EC |DSA |OPENSSH |ENCRYPTED )?'rb'PRIVATE KEY-----',b),k
   f=zipfile.ZipInfo(label+'/'+k,(2027,1,1,0,0,0))
   f.create_system=3;f.external_attr=0o100644<<16
   z.writestr(f,b,compress_type=zipfile.ZIP_DEFLATED,compresslevel=6)
 raw=target.getvalue()
 with zipfile.ZipFile(io.BytesIO(raw))as z:
  assert z.testzip()is None and [label+'/'+n for n in sorted(entries)]==z.namelist()
  assert all(z.read(label+'/'+name)==b for name,b in entries.items())
 return raw
def writezip(dest,label,entries):
 raw=archive(label,entries);p=dest/(label+'.zip')
 with p.open('xb')as out:out.write(raw)
 assert raw==p.read_bytes()and not any(x.startswith('user.library-')for x in os.listxattr(p))
 return dict(name=p.name,sha256=sha(raw),bytes=len(raw),members=len(entries),manifestSHA=sha(entries['SHA256SUMS']))
def unpack(p,root,label,count):
 assert not (root/label).exists() and not p.is_symlink()
 with zipfile.ZipFile(p)as z:
  names=z.namelist()
  assert len(names)==len(set(k.casefold()for k in names))==count
  for f in z.infolist():
   assert f.filename.startswith(label+'/')and not f.is_dir()and stat.S_ISREG(f.external_attr>>16)
   checkkey(f.filename[len(label)+1:])
  assert z.testzip()is None
  z.extractall(root)
  for name in names:assert z.read(name)==(root/name).read_bytes()
 d=root/label
 verified(directory(d))
 return d
