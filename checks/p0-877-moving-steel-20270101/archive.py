"""Package allowlisted native records only. Local installation paths never leave the fixture."""
from pathlib import Path
import os,sys,base64,hashlib,json,lzma,re
if not __debug__:raise SystemExit('enable assertions')
here=Path(__file__).resolve().parent
root=here.parent
H,OUT=[Path(x).resolve()for x in sys.argv[1:]]
assert OUT.is_dir() and not OUT.is_relative_to(H)
packed={}
os.umask(0o077)
def sha(b):return hashlib.sha256(b).hexdigest()
def load(p):return json.loads(p.read_bytes())
def append(b,k):
 target=OUT/k
 if target.exists():assert target.read_bytes()==b,k
 else:
  with target.open('xb')as f:f.write(b)
def pack(data,k):
 assert not re.search(rb'(/workspace/|/home/agent/|/mnt/data/|libfile_|BEGIN (RSA |OPENSSH )?PRIVATE|github_pat_)',data)
 stream=base64.b64encode(lzma.compress(data,preset=3))
 parts=[]
 for n in range(0,len(stream),34000):
  part=k+'.xz.b64.'+str(len(parts))
  parts.append(part)
  append(stream[n:n+34000]+b'\n',part)
 packed[k]={'bytes':len(data),'SHA256':sha(data),'parts':parts}

def record(k,x):append((json.dumps(x,indent=1,ensure_ascii=False)+'\n').encode(),k)
assert (H/'pins.json').read_bytes()==(here/'pins.json').read_bytes()
for file in ('apply.json','reverse.json','test/source.json','test/build.json','test/launcher.json'):
 x=load(H/file)
 record(Path(file).name,x)
reference=root/'p0-877-journal-straight-20270101'/'station.json'
prior=root/'p0-877-before-step-20270101'/'members.csv'
assert sha(reference.read_bytes())=='3ffa15f2894f71ed74154ec26a49dd1f5aa811cfecccfa053a97198e672962ad'
assert sha(prior.read_bytes())=='9aa89c23c09bf79a9f1185060817f50bc93e86d47e2392ef01adffb3c544b2a1'
for f in ('audit-A.json','audit-B.json','route-A1.json','route-B.json','route-A2.json','station.json','before-kcc.json','turnout.json','paired.json','contacts.json'):
 b=(H/f).read_bytes()
 assert isinstance(json.loads(b),dict)
 pack(b,f)
pack((H/'test/files.json').read_bytes(),'files.json')
pack(reference.read_bytes(),'station-base.json')
pack(prior.read_bytes(),'previous-members.csv')
logs={}
for f in ['build.log','log-a.txt','log-b.txt','station.log','paired.log','route-A1.log','route-B.log','route-A2.log']+['turnout-%s.log'%k for k in range(1,7)]:
 data=(H/f).read_bytes()
 data=re.sub(rb'file://[^ \n()]+/turnout\.mjs',b'file://<fixture>/turnout.mjs',data)
 logs[f]=data.decode('utf8')
pack((json.dumps(logs,ensure_ascii=False)+'\n').encode(),'logs.json')
record('raw.json',packed)
print('records',len(packed),'bytes',sum(t['bytes']for t in packed.values()))
