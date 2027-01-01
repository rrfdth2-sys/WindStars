"""Produce or verify a private, five-entry ZIP. Inputs are the three QA files and instructions only."""
from pathlib import Path
import sys,os,json,hashlib,zipfile,io
if not __debug__:raise SystemExit('enable assertions')
os.umask(0o077)
source,dest=map(lambda p:Path(p).resolve(),sys.argv[1:3])
here=Path(__file__).resolve().parent
plan=json.loads((here/'build.json').read_bytes())
root='WindStars-DryBank-P1-Driving-QA-Delta-20270101'
assert dest.name==root+'.zip'
assert source.name=='P1-Driving-QA'and not source.is_symlink()
def sha(b):return hashlib.sha256(b).hexdigest()
assert sorted(p.name for p in source.iterdir())==sorted(plan['added'])
files={}
for name,expected in plan['added'].items():
 p=source/name
 assert p.is_file()and not p.is_symlink()
 b=p.read_bytes()
 assert dict(bytes=len(b),sha256=sha(b))==expected
 files[source.name+'/'+name]=b
guide=(here/'START.zh-CN.txt').read_text().strip()
assert plan['profile']in guide and plan['web']in guide
files['START.zh-CN.txt']=(guide.replace('\n','\r\n')+'\r\n').encode('utf-8-sig')
files['SHA256SUMS']=''.join(sha(b)+'  '+n+'\n'for n,b in sorted(files.items())).encode()
assert len(files)==5
zout=io.BytesIO()
with zipfile.ZipFile(zout,'w')as z:
 for name,b in sorted(files.items()):
  i=zipfile.ZipInfo(root+'/'+name,(2027,1,1,0,0,0));i.create_system=3;i.external_attr=0o100644<<16
  z.writestr(i,b,compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)
data=zout.getvalue()
assert len(data)<20000
if len(sys.argv)==3:
 with dest.open('xb')as f:f.write(data)
else:
 assert sys.argv[3]=='--check'
assert dest.read_bytes()==data
with zipfile.ZipFile(dest)as z:
 assert z.testzip()is None
 assert z.namelist()==[root+'/'+k for k in sorted(files)]
 for k,b in files.items():assert z.read(root+'/'+k)==b
print(json.dumps(dict(name=dest.name,bytes=len(data),sha256=sha(data),format='zip',includesOriginalGame=False,
 added=plan['added'],docs={n:dict(bytes=len(b),sha256=sha(b))for n,b in files.items()if '/'not in n},
 inputWeb=plan['p1'],effectiveWeb=plan['web'],source=plan['sourceAfter']),indent=1))
