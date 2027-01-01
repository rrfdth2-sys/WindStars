"""Save only the runner receipt and the public UI / read-only observations. Never traverse a browser profile."""
import sys,json,base64,lzma,hashlib,re,os
from pathlib import Path
if not __debug__:raise SystemExit('assertions required')
os.umask(0o077)
d=Path(__file__).resolve().parent
src=Path(sys.argv[1]).resolve()
def write(name,s):
 p=d/name
 if p.exists():assert p.read_bytes()==s
 else:
  with p.open('xb') as f:f.write(s)
def sha(b):return hashlib.sha256(b).hexdigest()
def clean(b):
 assert not re.search(rb'(/work[s]pace/|/h[o]me/|/t[m]p/|/m[n]t/|lib[f]ile_|(OPENSSH|RSA) PRIV[A]TE|github_p[a]t_|file://)',b)
 return b
manifest={}
for prefix,path,driver in [('menu.',Path(sys.argv[2]).resolve(),'initial.mjs'),('',src,'touch.mjs')]:
 b=clean((path/'lease.json').read_bytes())
 lease=json.loads(b)
 assert lease['attempts']==1 and 'exit' in lease and lease['started']
 for f,k in [(driver,'driver'),('lane.mjs','lane'),('fixture.json','fixture'),('launch.json','build')]:
  assert lease[k]==sha((d/f).read_bytes())
 write(prefix+'lease.json',b)
 rec=clean((path/'record.jsonl').read_bytes())
 events=[json.loads(line) for line in rec.splitlines()]
 assert events[0]['kind']=='opening'
 log=clean((path/'smoke.log').read_bytes())
 for key,raw in [(prefix+'record',rec),(prefix+'runner',log)]:
  parts=[]
  stream=base64.b64encode(lzma.compress(raw,preset=5))
  for n in range(0,len(stream),32000):
   k=key+'.xz.b64.'+str(len(parts))
   write(k,stream[n:n+32000]+b'\n')
   parts.append(k)
  manifest[key]=dict(bytes=len(raw),sha256=sha(raw),lines=len(raw.splitlines()),parts=parts)
write('evidence.json',(json.dumps(manifest,indent=1)+'\n').encode())
print(manifest)
