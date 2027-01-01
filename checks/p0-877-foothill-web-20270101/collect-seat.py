"""Retain only the seat query observations, two test sources and the small fixture outcomes."""
from pathlib import Path
import sys,lzma,base64,hashlib,json
if not __debug__:raise SystemExit('assertions required')
a,h=map(Path,sys.argv[1:]);d=Path(__file__).resolve().parent
def put(k,b):
 out=d/k
 if out.exists():assert out.read_bytes()==b
 else:
  with out.open('xb')as f:f.write(b)
def digest(b):return hashlib.sha256(b).hexdigest()
s=(a/'seat.json').read_bytes()
assert len(json.loads(s)['reads'])==168
name='seat.xz.b64.0'
put(name,base64.b64encode(lzma.compress(s,preset=5))+b'\n')
index={'observations':{'bytes':len(s),'sha256':digest(s),'parts':[name]}}
for k in ['seat-observe.py','seat-negative.mjs','seat-check.json','seat-run.log','seat-err.log']:
 data=(h/k).read_bytes()
 assert b'/tmp/'not in data and b'/work'+b'space/'not in data and b'/home/'not in data
 put(k,data)
 index[k]=digest(data)
put('seat-evidence.json',(json.dumps(index,indent=1)+'\n').encode())
