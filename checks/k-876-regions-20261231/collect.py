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
def seal(dst,name,raw,prior=None):
 safe(raw)
 lines=raw.splitlines(keepends=True)
 assert all(x.endswith(b'\n') for x in lines)
 for x in lines:json.loads(x)
 i=0;parts=[]
 if prior:
  # Reuse the immutable archived prefix. Reject altered or non-contiguous data.
  for part in prior['parts']:
   count=part['rows']
   b=(dst/part['file']).read_bytes()
   assert sha(b)==part['sha256'] and lzma.decompress(b)==b''.join(lines[i:i+count])
   i+=count;parts.append(part)
  assert i==prior['rows'] and sha(b''.join(lines[:i]))==prior['sha256']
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
def cpu(src,prefix=False):
 deep=prefix=='deep'
 dst=root/'cpu';dst.mkdir(exist_ok=True)
 log=src.with_suffix('.log').read_bytes()
 if not prefix:assert b'Original source and Web rechecked 0' in log
 info=load(src/'identity.json')
 for f,h in info['inputs'].items():assert sha((root/f).read_bytes())==h
 assert not (src/'actions.jsonl').read_bytes()
 for k in (['start','identity','catalog'] if prefix else ['start','end','identity','catalog']):
  x=(src/(k+'.json')).read_bytes()
  json.loads(x);put(dst/(k+'.json'),x)
 data={k:(src/(s+'.jsonl')).read_bytes()for k,s in [('frames','steps'),('touch','gestures'),('changes','changes'),('events','visits')]}
 boundary=2518 if deep else 1968
 if prefix:
  data['frames']=b''.join(data['frames'].splitlines(keepends=True)[:boundary])
  assert sha(data['frames'])==('ffee64335d28b412e67e331b516fbdbf99d0e8675c85b443def9b0c33c4141ea' if deep else 'b9a6f7919b34df2392adc8e57f784a0f2444f3db7668632e34cec4a382933779')
  for k,test in [('touch',lambda g:g[0]<boundary),('changes',lambda g:g['n']<=boundary),('events',lambda g:g['through']<=boundary)]:
   data[k]=b''.join(x for x in data[k].splitlines(keepends=True)if x.endswith(b'\n') and test(json.loads(x)))
  assert json.loads(data['events'].splitlines()[-1])['through']==boundary
  if deep and not (dst/'prefix.json').exists():cpu(src,True)
  previous=load(dst/'prefix.json')['streams'] if deep else {}
  dump(dst/('deep.json' if deep else 'prefix.json'),dict(through=boundary,preflightVerified=True,postCheckPending=True,streams={k:seal(dst,k,b,previous.get(k))for k,b in data.items()}))
  return
 if not (dst/'deep.json').exists():cpu(src,'deep')
 base=load(dst/'deep.json')
 streams={k:seal(dst,k,b,base['streams'][k])for k,b in data.items()}
 assert streams['frames']['sha256']==load(dst/'end.json')['hash']
 dump(dst/'streams.json',dict(streams=streams,prePostVerified=True,rawLogHash=sha(log),prefixSha=sha((dst/'prefix.json').read_bytes()),deepSha=sha((dst/'deep.json').read_bytes())))
def stopped(src):
 # Bounded exit at the 32nd completed menu request. Keep and hash the 9 unscored solves.
 dst=root/'cpu';tail=root/'tail';tail.mkdir(exist_ok=True)
 assert not (src/'end.json').exists() and (src/'identity.json').read_bytes()==(dst/'identity.json').read_bytes()
 pre=load(dst/'deep.json')['streams']
 data={k:(src/(s+'.jsonl')).read_bytes()for k,s in [('frames','steps'),('touch','gestures'),('changes','changes'),('events','visits')]}
 end=json.loads(data['events'].splitlines()[-1])
 assert end['seq']==32 and end['through']==2906 and end['outcome']=='PASS' and end['stopped']['ground']
 n=end['through']
 assert sha(data['frames'])=='dbdf816d0a678e16f3da898e751a7e7c294f5d5f87e289a7fee5dcdbb594ceae'
 rows=data['frames'].splitlines(keepends=True)
 live={'frames':b''.join(rows[:n]),'changes':b''.join(x for x in data['changes'].splitlines(keepends=True) if json.loads(x)['n']<=n),'events':data['events'],'touch':data['touch']}
 assert all(json.loads(x)[0]<n for x in live['touch'].splitlines())
 assert sha(live['frames'])==end['chain']
 streams={k:seal(dst,k,b,pre[k]) for k,b in live.items()}
 rest={k:seal(tail,k,data[k][len(live[k]):]) for k in ['frames','changes']}
 dump(tail/'streams.json',dict(streams=rest,counted=False,hashFull={k:sha(v)for k,v in data.items()},reason="Controlled stop, slow observer. Incomplete L0 site-4 has no walking pair here."))
 dump(dst/'streams.json',dict(streams=streams,scored=n,last=len(rows),exit=130,completed=False,stop='Bounded CPU run. Next site unscored. See tail.',deepSha=sha((dst/'deep.json').read_bytes()),prefixSha=sha((dst/'prefix.json').read_bytes())))
def surface(src):
 dst=root/'surface';dst.mkdir(exist_ok=True)
 log=src.with_suffix('.log').read_bytes()
 assert b'Checked original 876 and Web after independent surface session' in log
 for k in ['start','end','catalog','identity']:
  x=(src/(k+'.json')).read_bytes();json.loads(x);put(dst/(k+'.json'),x)
 assert (src/'catalog.json').read_bytes()==(root/'cpu/catalog.json').read_bytes()
 streams={k:seal(dst,k,(src/(s+'.jsonl')).read_bytes())for k,s in [('frames','steps'),('touch','gestures'),('changes','changes'),('events','visits')]}
 assert streams['frames']['sha256']==load(src/'end.json')['hash']
 dump(dst/'streams.json',dict(streams=streams,prePostVerified=True,rawLogHash=sha(log),newProfile=True))
def fix(job):
 dst=root/'candidate';dst.mkdir(exist_ok=True)
 log=job.with_suffix('.log').read_bytes()
 assert b'Unchanged original, verified isolated inputs' in log
 src=job/'run'
 for k in ['start','end','identity','catalog']:
  x=(src/(k+'.json')).read_bytes();json.loads(x);put(dst/(k+'.json'),x)
 assert (src/'catalog.json').read_bytes()==(root/'cpu/catalog.json').read_bytes()
 streams={k:seal(dst,k,(src/(s+'.jsonl')).read_bytes())for k,s in [('frames','steps'),('touch','gestures'),('changes','changes'),('events','visits')]}
 assert streams['frames']['sha256']==load(src/'end.json')['hash']
 dump(dst/'streams.json',dict(streams=streams,prePostVerified=True,rawLogHash=sha(log),separateCandidate=True))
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
 dict(cpu=cpu,prefix=lambda p:cpu(p,True),deep=lambda p:cpu(p,"deep"),web=web,setup=setup,fix=fix,stopped=stopped,surface=surface)[fn](Path(path).resolve())
