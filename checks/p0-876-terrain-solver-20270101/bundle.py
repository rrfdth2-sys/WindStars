"""Private source hand-off and reduced evidence only. No renderer package, saved games or world meshes."""
import os,sys,hashlib,json,zipfile
from pathlib import Path
if not __debug__:raise RuntimeError('assertions required')
os.umask(0o077)
here=Path(__file__).resolve().parent
h,helper,terrain=[Path(v).resolve()for v in sys.argv[1:]]
payload={}
def add(name,f):
 assert Path(name).is_relative_to('.') and '..'not in Path(name).parts and name not in payload
 assert f.is_file()and not f.is_symlink()
 payload[name]=f.read_bytes()
def include(path,keys):
 for key in keys.split():add('checks/'+path.name+'/'+key,path/key)
sha=lambda x:hashlib.sha256(x).hexdigest()
for line in (here/'SHA256SUMS').read_text().splitlines():
 sig,name=line.split('  ',1)
 assert sha((here/name).read_bytes())==sig and '/'not in name
 include(here,name)
include(here,'SHA256SUMS')
include(terrain,'build-land.py terrain.patch land-pin.patch rollback.patch')
for f in ('env.mjs','lists.mjs','dom.json'):add('helper/'+f,helper/f)
for m in ['A1','B','A2']:
 for k in ['route.json','proof.json']:add('raw/'+m+'/'+k,h/m/k)
for m in ['station-B','station-A1']:add('raw/'+m+'/station.json',h/m/'station.json')
for k in ['route1/route.json','safe.json','guarded.json','support.json','isolated.json','observed/census/trace-build.json','candidate/straight/trace-build.json']:
 add('raw/'+k,h/k)
add('README.zh-CN.md',here/'README.zh-CN.md')
for k,v in payload.items():
 assert all(d not in v for d in [b'/work'+b'space/',b'/home/'+b'agent',b'lib'+b'file_',b'PRIVATE'+b' KEY',b'github'+b'_pat_']),k
assert sum(map(len,payload.values()))<2000000
payload['SHA256SUMS']=''.join(sha(v)+'  '+k+'\n'for k,v in sorted(payload.items())).encode()
label='WindStars-DryBank-876-Straight-Bed-Source-QA-20270101'
z=h/(label+'.zip')
with zipfile.ZipFile(z,'x',compression=zipfile.ZIP_DEFLATED,compresslevel=7)as f:
 for name,buf in sorted(payload.items()):
  q=zipfile.ZipInfo(label+'/'+name,(2027,1,1,0,0,0));q.compress_type=zipfile.ZIP_DEFLATED;q.external_attr=0o600<<16
  f.writestr(q,buf)
with zipfile.ZipFile(z)as f:
 assert f.testzip()is None and len(payload)==len(f.infolist()) and all(f.read(label+'/'+k)==v for k,v in payload.items())
print(json.dumps(dict(name=z.name,size=z.stat().st_size,sha256=sha(z.read_bytes()),entries=len(payload),unpacked=sum(map(len,payload.values())))))
