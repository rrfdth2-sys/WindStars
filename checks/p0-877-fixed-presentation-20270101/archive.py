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
for file in ["route","station","detail","approach","straight","ground","join","hop","straight-edge","straight-inner","hop-inner","ground-inner","join-inner","approach-inner"]:
 b=(H/(file+'.json')).read_bytes()
 assert isinstance(json.loads(b),dict)
 pack(b,file+'.json')
logs={}
for stem,n in [('route',2),('station',2),('approach',12)]:
 for k in range(1,n+1):
  name=stem+'-'+str(k)+'.log'
  b=(H/name).read_bytes()
  b=re.sub(rb'file://[^ \n()]+/(route|approach)\.mjs',rb'file://<fixture>/\1.mjs',b)
  logs[name]=b.decode()
pack((json.dumps(logs,ensure_ascii=False)+'\n').encode(),'logs.json')
record('raw.json',packed)
print('records',len(packed),'bytes',sum(t['bytes']for t in packed.values()))
