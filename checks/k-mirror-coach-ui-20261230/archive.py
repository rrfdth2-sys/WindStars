"""Whitelist only the touch, frame and lease streams from this two-run comparison."""
from pathlib import Path
import sys,lzma,json,hashlib,re,os
assert __debug__
os.umask(0o077)
v,out=(Path(x).resolve()for x in sys.argv[1:])
root=Path(__file__).resolve().parent
sha=lambda b:hashlib.sha256(b).hexdigest()
j=json.loads
assert out.is_dir() and (out==root or not any(out.iterdir()))
ref='534901f6afc0e6538972a02b05fb947496c3819838c35da4fef7bb969942d10c'
def clean(b):
 assert not re.search(rb'(/work[s]pace/|/home/|[a-zA-Z]:\\\\|https?://|file:/{2}|data:image|[Bb]earer |BEGIN .*PRIVATE KEY|libfile[_]|windstars[.]save|fileName)',b)
 return b
def put(name,b):
 with (out/name).open('xb')as f:f.write(b)
records={'scope':'Two independent local profiles, no combined route.','runs':{}}
if (v/'original/once.json').is_file():
 blocked=clean((v/'original/once.json').read_bytes())
 b=j(blocked)
 assert not b['started'] and not b['attempts'] and b['exit']==73 and b['input']==ref
 records.update(priorBusy=b,priorBusyHash=sha(blocked))
for key in ['base','fixed']:
 r=v/key
 lease=clean((r/'once.json').read_bytes())
 a=j(lease)
 assert a['exclusive'] and a['started'] and a['attempts']==1 and a['exit']==0
 assert a['driver']==sha((root/'desk.mjs').read_bytes()) and a['walk']==sha((root/'walk.mjs').read_bytes())
 assert a['original']==(key=='base') and a['input']==(ref if a['original'] else j((root/'delta.json').read_bytes())['manifest'])
 data=records['runs'][key]=dict(lease=a,leaseSHA256=sha(lease),streams={})
 for stream in ['receipt.json','frames.jsonl']:
  raw=clean((r/'touch'/stream).read_bytes())
  if stream=='receipt.json':
   p=j(raw)
   assert p['complete'] and p['fresh'] and p['documents']==1 and p['manifest']==a['input']
   assert p['touch'] and all(e['trusted']for e in p['touch'])
  xz=lzma.compress(raw,preset=4)
  assert lzma.decompress(xz)==raw and len(xz)<93000
  name=key+'-'+stream+'.xz'
  data['streams'][name]=dict(size=len(raw),sha256=sha(raw),packed=len(xz),packedSHA256=sha(xz))
  put(name,xz)
  print(name,len(raw),len(xz),sha(raw))
put('records.json',(json.dumps(records,indent=2,ensure_ascii=False)+'\n').encode())
