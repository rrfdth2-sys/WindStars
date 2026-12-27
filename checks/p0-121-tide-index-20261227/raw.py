"""Re-read verified 63/64 data, no launch. Outputs small aggregates only."""
import json, gzip, hashlib, itertools, sys, math, collections, statistics
from pathlib import Path
if not __debug__:raise RuntimeError('run without -O')
def sha(b):return hashlib.sha256(b).hexdigest()
def blob(b):return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
def j(p):return json.loads(p.read_bytes())
def check(p,h):
 b=p.read_bytes();assert blob(b)==h,p.name
 return json.loads(b)
def inventory(d):
 out={}
 for p in d.iterdir():
  if p.name=='node_modules':continue
  assert not p.is_symlink()
  for f in [p] if p.is_file() else p.rglob('*'):
   assert not f.is_symlink()
   if f.is_file():out[f.relative_to(d).as_posix()]=f.read_bytes()
 return out
def digest(d):
 h=hashlib.sha256()
 for k,b in sorted(d.items()):h.update(k.encode()+b'\0'+b+b'\0')
 return h.hexdigest()
def pin(h,s):
 b=check(h/'build.json','68159dd80fb1bb0427b123e2f5958b49f38ef109')
 assert b==j(s/'result.json')
 code=inventory(s/'coach');w=inventory(s/'runner/web');r=inventory(s/'runner/runtime')
 a={'web/'+k:v for k,v in w.items()}|{'runtime/'+k:v for k,v in r.items()}|{'play.mjs':(s/'runner/play.mjs').read_bytes(),'web.manifest.json':(s/'manifest.json').read_bytes()}
 assert [len(z) for z in [code,w,r,a]]==[854,101,17,120]
 assert digest(code)==b['source'] and digest(a)==b['current120']
 assert b['web']==sha(a['web.manifest.json'])==sha(json.dumps([dict(name=k,bytes=len(v),sha256=sha(v)) for k,v in sorted(w.items())],ensure_ascii=False,separators=(',',':')).encode())
 for k,v in b['versions'].items():assert j(s/'coach/node_modules'/k/'package.json')['version']==v
 return dict(files=[len(code),len(w),len(a)],source=digest(code),web=b['web'],runtime=digest(a),deps=b['versions'],focus={k:sha(v) for k,v in code.items() if k.rsplit('/',1)[-1] in ['physics.ts','local-index.ts','sealed-cells.ts','m02-world-ride.ts','m02-shaft-host.ts','m02-s43-carrier.ts','m02-lift-through.ts','m02-loaded-lift-mechanics.ts','m02-loaded-lift-device.ts','rail-lift-view.ts','rail-lift.ts']})
def phase(t):
 if not t['phase']:return 'start'
 if t['phase']!='walk':return t['phase']
 if not t['calling']:return 'fault' if t['call']['fault'] else 'ready' if not t['canBoard'] else 'wait'
 return t['call']['block']+('/'+t['l']['phase'] if t['call']['block']=='lift' else '')
def summarize(rows):
 out=[]
 for k,v in itertools.groupby(zip(rows,rows[1:]),key=lambda ab:phase(ab[1])):
  pairs=list(v);first,last=pairs[0][0],pairs[-1][1]
  dt=last['n']-first['n'];deltas=[b['trees']-a['trees'] for a,b in pairs]
  assert min(deltas)>=0
  rec=dict(phase=k,after=first['n'],through=last['n'],samples=len(pairs),steps=dt,trees=sum(deltas),perSimSec=round(60*sum(deltas)/dt,4),deltaHist=dict(sorted(collections.Counter(deltas).items())),railQueries=last['query']-first['query'])
  if 'time' in last:
   cpu=[b['time'][1] for a,b in pairs];wall=sorted(b['time'][0] for a,b in pairs)
   rec.update(threadMsPerSimSec=round(sum(cpu)*60/dt,3),wallStepP95=round(wall[math.ceil(.95*dt)-1],3))
  out.append(rec)
 return dict(first=[rows[0]['n'],rows[0]['trees']],last=[rows[-1]['n'],rows[-1]['trees']],samples=len(rows),steps=rows[-1]['n']-rows[0]['n'],trees=sum(x['trees'] for x in out),segments=out)
def web(a,lane,stamp):
 p=a/lane;idx=check(p/'index.json',stamp);raw=b''
 for block in idx['blocks']:
  b=(p/block['name']).read_bytes();assert sha(b)==block['sha256']
  plain=gzip.decompress(b);assert sha(plain)==block['raw']
  r=list(map(json.loads,plain.splitlines()));assert [len(r),r[0]['n'],r[-1]['n']]==[block['count'],block['first'],block['last']]
  raw+=plain
 assert len(raw)==idx['bytes'] and sha(raw)==idx['rawSHA256']
 rows=list(map(json.loads,raw.splitlines()));assert len(rows)==idx['frames']
 for i,x in enumerate(rows):
  assert x['n']==rows[0]['n']+i*6 and x['frame']==rows[0]['frame']+i and x['fixed']==x['solves']==6
  assert x['active']==106 and x['fleet'][:4]==[5,2,[True,True],7784] and not x['fallback']
  assert x['tide']['body']==803158892473 and x['tide']['live']
  x.update(trees=x['fullIndexes'],call=x['tide'],calling=x['tide']['calling'],l=x['lift'],query=x['queries'])
 result=summarize(rows)
 return result|dict(chunks=len(idx['blocks']),raw=sha(raw),includesFirst=sum(x['fixed'] for x in rows))
def native(h,d):
 ledger=check(h/'raw/ledger.json','5ed398599b8c3d619ff93e32566503460bdfeb16')
 rows=[];allraw=hashlib.sha256()
 for name,n,hsh in ledger:
  data=(d/(name+'.local.jsonl')).read_bytes();assert len(data)==n and sha(data)==hsh
  allraw.update(data)
  for line in data.splitlines():
   x=json.loads(line);t=x['tide']
   assert x['n']==x['solves']==t['n']==len(rows)+1 and x['active']==106 and x['buffers']==[True,True]
   assert x['vehicles']==5 and x['lifts']==2 and not x['fallback'] and not x['guardFallbacks']
   assert x['legacyCount']==8 and not x['perf']['motion']['run']
   rows.append({k:t[k] for k in ['n','phase','calling','canBoard','query']}|dict(call={k:(t['call'] or {}).get(k) for k in ['block','fault']},l=dict(phase=(t['l'] or {}).get('phase')),trees=x['fullIndexes'],time=x['time']))
 assert len(rows)==10449 and allraw.hexdigest()==j(d/'complete.local.json')['reads']['rawHash']
 return summarize(rows)|dict(chunks=len(ledger),raw=allraw.hexdigest())
if __name__=='__main__':
 h,s,a,d=map(Path,sys.argv[1:])
 q=dict(sourceCommit='54946666744e73fb7a04f08e4ecc4f8946621537',webCommit='b25f2767f50e8663a9e01b09d70d26a47baa1f9c',pin=pin(h,s),
 positive=web(a,'positive','dc30b2f7d2115390d652cb3fd32254dbb3d9ab46'),estop=web(a,'estop','a5db2a71d4ef404ca03f3be5cc7231fcfbc62e41'),native=native(h,d))
 assert [q['positive'][k] for k in ['first','last','steps','trees']]==[[48,4],[10884,31100],10836,31096]
 print(json.dumps(q,indent=2))

