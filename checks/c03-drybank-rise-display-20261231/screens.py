"""Package only the unmodified captured PNGs and a text receipt. No source, profile or player data."""
import hashlib,sys,json,zipfile,os
from pathlib import Path
assert __debug__
os.umask(0o077)
raw,dst,ev=map(Path,sys.argv[1:])
a=json.loads((ev/'summary.json').read_bytes())
alt=lambda b:hashlib.sha256(b).hexdigest()
files={}
for s in a['screens']:
 f=s['name']
 assert f in ('shallow.png','depth.png','resurface.png')and f not in files
 b=(raw/f).read_bytes()
 assert len(b)==s['bytes']and alt(b)==s['sha256']
 assert b[:8]==b'\x89PNG\r\n\x1a\n' and b[16:24]==b'\0\0\x03L\0\0\x01\x86'
 files[f]=b
assert files
receipt=dict(build=json.loads((ev/'build.json').read_bytes())['web'],dateUTC=a['session']['startUTC'],viewport=[844,390],browser=a['session']['version'],windowEvidence=a['screens'],sourceTrace=a['hash'])
files['screens.json']=(json.dumps(receipt,indent=1,ensure_ascii=False)+'\n').encode()
files['README.zh-CN.txt']=(ev/'SCREENS.zh-CN.md').read_bytes()
files['SHA256SUMS']=''.join(alt(v)+'  '+n+'\n'for n,v in sorted(files.items())).encode()
assert not dst.exists()
with zipfile.ZipFile(dst,'x')as z:
 for name,c in sorted(files.items()):
  i=zipfile.ZipInfo(name,(2026,12,31,18,10,38))
  i.external_attr=0o100600<<16
  z.writestr(i,c,compress_type=zipfile.ZIP_STORED)
with zipfile.ZipFile(dst)as z:
 assert len(z.namelist())==len(files)and z.testzip()is None
 assert all(z.read(name)==c for name,c in files.items())
print(json.dumps(dict(sha256=alt(dst.read_bytes()),bytes=dst.stat().st_size,entries=len(files),evidenceImages=len(a['screens'])),indent=1))
