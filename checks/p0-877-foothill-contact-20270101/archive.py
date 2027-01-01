"""Package allowlisted native records only. Local installation paths never leave the fixture."""
from pathlib import Path
import os,sys,base64,hashlib,json,lzma,re
if not __debug__:raise SystemExit('enable assertions')
here=Path(__file__).resolve().parent
root=here.parent
H,OUT,OLD=[Path(x).resolve()for x in sys.argv[1:]]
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
 stream=base64.b64encode(lzma.compress(data,preset=5))
 parts=[]
 for n in range(0,len(stream),34000):
  part=k+'.xz.b64.'+str(len(parts))
  parts.append(part)
  append(stream[n:n+34000]+b'\n',part)
 packed[k]={'bytes':len(data),'SHA256':sha(data),'parts':parts}

def record(k,x):append((json.dumps(x,indent=1,ensure_ascii=False)+'\n').encode(),k)

def dump(x):return (json.dumps(x,ensure_ascii=False,separators=(',',':'))+'\n').encode()
def digest(x):return sha(json.dumps(x,sort_keys=True,separators=(',',':')).encode())
def add(dst,name,path):
 b=path.read_bytes()
 assert name not in dst
 dst[name]=b.decode()
data={};log={};other={};history={}
modes=['straight','approach','hop','ground','join']
historical=load(OLD/'raw.json')
for key in modes+['approach-inner','hop-inner']:
 k=key+'.json'
 r=historical[k]
 b=lzma.decompress(base64.b64decode(b''.join((OLD/x).read_bytes().strip()for x in r['parts']),validate=True))
 assert sha(b)==r['SHA256'] and len(b)==r['bytes']
 j=json.loads(b)
 history[k]=dict(raw=sha(b),steps=digest(j['steps']),frames=digest(j['frames']),actions=digest(j['actions']))
for tag,suffix in [('live',''),('check','-repair'),('dock','-repair')]:
 for name in modes:
  k=f'{tag}/{name}{suffix}.json'
  add(data,k,H/k)
for k in ['pairs.json','guard.json','continue.json']:add(data,k,H/k)
for k in ['live/a-'+n+'.log' for n in ['straight','follow','join','hop','ground']]+['check/b-'+n+'.log'for n in ['straight','follow','join','hop','ground']]+['dock/test-'+n+'.log'for n in modes]+['linked/hook.log','linked/b-straight.log','live/stock-straight.log','shape-1.log','guard-1.log','pairs.log','continue.log']:
 s=(H/k).read_text()
 s=re.sub(r'(?:file://)?/[^\s()]+/(env|linked|approach|candidate|dock)\.mjs',r'<fixture>/\1.mjs',s)
 log[k]=s
for k in ['bind.py','source.py','build.json','live-build.json','live-source.json','source.json','pinsB.json','pins-live.json','rail-footing.ts','footing.patch','live.patch','candidate.mjs','linked.mjs','check-hooks.mjs']:
 add(other,k,here/k)
for k,x in [('native',data),('diagnostic',log),('failed-wiring',other)]:
 pack(dump(x),k)
 packed[k]['sha']={a:sha(v.encode())for a,v in x.items()}
record('history.json',history)
record('raw.json',packed)
print('items',len(data),len(log),len(other),'raw',sum(x['bytes']for x in packed.values()),'chunks',sum(len(x['parts'])for x in packed.values()))
