"""Archive allowlisted telemetry only. Compressed parts retain complete UTF-8 source rows."""
import sys,re,lzma,json,hashlib
from pathlib import Path
assert __debug__
root=Path(__file__).resolve().parent
def sha(b):return hashlib.sha256(b).hexdigest()
def load(p):return json.loads(p.read_bytes())
def safe(b):
 assert not re.search(rb'[/]workspace[/]|libfile_|-----BEGIN |github_pat_|ghp_|[/]home[/]|Profile[/]|localStorage|sessionStorage|"(?:password|savedata|storage|cookies|windstars.save.2|wind-stars-v1)"',b,re.I)
def put(f,b):
 safe(b)
 if f.exists():assert f.read_bytes()==b, f
 else:f.write_bytes(b)
def dump(f,data):put(f,(json.dumps(data,ensure_ascii=False,indent=2)+'\n').encode())
def block(dst,key,blob):
 safe(blob)
 body=lzma.compress(blob,preset=5)
 assert len(body)<=72000 and lzma.decompress(body)==blob
 p=dst/key
 if p.exists():assert p.read_bytes()==body
 else:p.write_bytes(body)
 return dict(file=key,bytes=len(body),sha256=sha(body))
def seal(dst,name,raw):
 safe(raw)
 lines=raw.splitlines(keepends=True)
 assert all(x.endswith(b'\n') for x in lines)
 for x in lines:json.loads(x)
 i=0;parts=[]
 while i<len(lines):
  n=min(2100,len(lines)-i)
  while True:
   plain=b''.join(lines[i:i+n])
   size=len(lzma.compress(plain,preset=5))
   if size<=72000:break
   n=int(n*63000/size);assert n
  parts.append(dict(**block(dst,name+'-%03d.jsonl.xz'%(len(parts)+1),plain),rows=n))
  i+=n
 return dict(rows=i,bytes=len(raw),sha256=sha(raw),parts=parts)
def setup(src):
 # Only report evidence of the pre-control failure, not filesystem paths or private host code.
 assert not any((src/k).exists() for k in ('visits.jsonl','steps.jsonl','start.json'))
 log=src.with_suffix('.log').read_bytes()
 assert b'ReferenceError: copy is not defined' in log and b'Original source and Web rechecked 1' in log
 fields=load(src/'identity.json')
 dump(root/'setup.json',dict(status="Stopped at first save in CPU harness before input",reason="ReferenceError: copy is not defined",steps=0,attempts=0,gameEdit=False,logDigest=sha(log),origin=fields['source'],inputs=fields['inputs'],remedy="Pass prepareV2Copy's own object into the test binding. Use a separate blank profile."))
def cpu(src):
 dst=root/'cpu';dst.mkdir(exist_ok=True)
 log=src.with_suffix('.log').read_bytes()
 assert b'Original source and Web rechecked 0' in log
 info=load(src/'identity.json')
 for f,h in info['inputs'].items():assert sha((root/f).read_bytes())==h
 assert not (src/'actions.jsonl').read_bytes()
 for k in ['start','end','identity','catalog']:
  x=(src/(k+'.json')).read_bytes()
  json.loads(x);put(dst/(k+'.json'),x)
 streams={k:seal(dst,k,(src/(s+'.jsonl')).read_bytes()) for k,s in [('frames','steps'),('touch','gestures'),('changes','changes'),('events','visits')]}
 assert streams['frames']['sha256']==load(dst/'end.json')['hash']
 dump(dst/'streams.json',dict(streams=streams,prePostVerified=True,rawLogHash=sha(log)))
def web(src):
 dst=root/'web';dst.mkdir(exist_ok=True)
 lease=load(src/'lease.json')
 assert lease['attempts']==1 and 'exit' in lease
 put(dst/'lease.json',(src/'lease.json').read_bytes())
 f=src/'profile-run/receipt.json'
 if not f.exists():return
 body=f.read_bytes();p=json.loads(body)
 assert p['driver']==lease['driver']==sha((root/'touch.mjs').read_bytes())
 assert p['web']==lease['web'] and p['source']==lease['source']
 assert all(set(s)<=set('doc name n count session keys info'.split()) for s in p['stores'])
 for s in p['stores']:
  assert all(set(e)<=set('key size sha256'.split()) for e in s['keys'].values())
  if s['info']: assert all(re.fullmatch(r'[0-9a-f]{64}',v) for v in s['info']['fields'].values())
 digest=block(dst,'receipt.json.xz',body)
 dump(dst/'streams.json',dict(part=digest,bytes=len(body),sha256=sha(body),counts={k:len(p[k]) for k in ['touch','frames','events','stores','changes']}))
if __name__=='__main__':
 fn,path=sys.argv[1:]
 dict(cpu=cpu,web=web,setup=setup)[fn](Path(path).resolve())
