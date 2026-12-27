"""Project lossless movement and proof channels from the private 60 Hz records.
The only generated files are under the supplied fresh evidence directory.
No real saves or private runtime are copied.
"""
import json, hashlib, sys
from pathlib import Path
def raw(p):return p.read_bytes()
def read(p):return json.loads(raw(p))
def sha(b):return hashlib.sha256(b).hexdigest()
def pack(q):return json.dumps(q,ensure_ascii=False,allow_nan=False,separators=(',',':'))
def put(name,s):
 b=(s if isinstance(s,str) else pack(s)+'\n').encode()
 assert not any(sig in b for sig in (b'/workspace/',b'/home/',b'file://',b'ghp_',b'github_pat_',b'Bearer '))
 assert len(b)<48000,(name,len(b))
 with (out/name).open('xb') as f:f.write(b)
def select(q,keys):return {k:q[k] for k in keys.split() if k in q}
def chunks(prefix,items):
 part='';index=1
 for row in items:
  assert row.endswith('\n')
  if len((part+row).encode())>38500:
   put(prefix+'-%03d'%index+('.tsv' if prefix=='steps' else '.jsonl'),part)
   part='';index+=1
  part+=row
 if part:put(prefix+'-%03d'%index+('.tsv' if prefix=='steps' else '.jsonl'),part)
 return index
p,out=map(Path,sys.argv[1:3]);out.mkdir()
here=Path(__file__).resolve().parent
base=read(here/'build.json')
d=p/'two';one=p/'one';w=p/'three-runtime'
failed=read(one/'complete.local.json')
assert failed['ticks']==48 and failed['error']=="Cannot read properties of undefined (reading 'rawshape_cuboid')"
negative=select(failed,'ticks source legacyInput started state error reads tape')
negative['driverSha256']=sha(raw(one/'yard.mjs'))
negative['sourceLedger']=sha(b''.join(raw(k)for k in sorted(one.glob('steps-*.local.jsonl'))))
put('first.json',negative)
web=read(w/'web.json');assert web['web']==base['web'] and web['checkpoint']==failed['legacyInput']
assert web['status']=='HOLD' and web['touches']==[] and web['events'][0]['stock'][1]==1.8000000000000007
assert 'a.stock[1]===1.8' in (p/'web-runtime.log').read_text()
put('web.json',raw(w/'web.json').decode())
put('preflight.json',{'wrapper':{'exit':127,'worldOpened':False,'reason':'system Chromium executable missing'},
 'chromiumSha256':'78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121',
 'webObserverSha256':sha(raw(here/'web63.mjs')),'preInputFailure':'a.stock[1]===1.8','actualS':web['events'][0]['stock'][1],
 'positionDeltaM':web['events'][0]['stock'][1]-1.8,'trustedTouches':len(web['touches']),'webMovement':'UNTESTED'})
full=(d/'complete.local.json').exists()
report=read(d/('complete.local.json' if full else 'partial.local.json'))
assert report['source']==base['source'] and report['inputs']['manifest']==base['web']
assert report['legacyInput']==failed['legacyInput'] and report['caseName']=='positive'
meta=select(report,'caseName source scope state main test inputs ticks seedPosition legacyInput probe reads station started end other yardOther')
meta['completedCapture']=full
meta['driverSha256']=sha(raw(d/'yard.mjs'))
if report.get('error'):meta['observerError']=str(report['error']).split('\n')[0][:260]
meta['columns']='n s speed travel bodyX bodyY bodyZ liftY liftDy liftV playerX playerY playerZ queries liftSteps state'.split()
meta['encoding']='Left to right TSV. = repeats the preceding row of that column across parts. null means absent. Last column indexes states from zero.'
meta['fixedSeconds']=1/60
data=[];states=[];events=[];codes={};prev=None;ledger=hashlib.sha256();parts=[];lastState=None
for f in sorted(d.glob('steps-*.local.jsonl')):
 if len(data)>=report['ticks']:break
 b=raw(f);assert b.endswith(b'\n')
 ledger.update(b);parts.append([f.name[:9],len(b),sha(b)])
 for line in b.splitlines():
  r=json.loads(line);t=r['tide'];n=r['n'];c=t['call'] or {};pos=c.get('position',{});l=t['l'] or {}
  assert n==len(data)+1==t['n']==t['solves']==r['solves']==r['steps']
  assert r['active']==t['active']==106 and r['legacyCount']==t['keys']==8 and r['buffers']==[True,True]
  assert not r['guardFallbacks'] and not r['fallback'] and r['vehicles']==5 and r['lifts']==2
  assert r['enabled']==t['capsule'] and r['busy']==t['busy'] and r['p']==t['p']
  m=r['perf']['motion'];ci=r['perf']['cabin']
  assert not any([m['refused'],m['revokes'],m['revoked'],m['reason'],ci['failure']])
  x=select(t,'ground air capsule calling busy mounted role phase canBoard station ui window block layer rig')
  x['call']=select(c,'id body live block fault calling direction arm reason')
  x['lift']=select(l,'id phase side owner brake custody ready permit align gate pins movingWithPin emptyGrant empty closed boltsClear clamped free ports deckFit rider')
  x['switch']=t['z']
  x['safety']=select(r,'active legacyCount vehicles lifts guardFallbacks fallback buffers')
  x['motion']=select(m,'refused revokes revoked reason')
  x['cabinFailure']=ci['failure']
  key=pack(x)
  if key not in codes:codes[key]=len(states);states.append(x)
  code=codes[key]
  if code!=lastState:events.append([n,code]);lastState=code
  vals=[n,*t['train'][:2],c.get('travel'),*[pos.get(k)for k in 'xyz'],l.get('y'),l.get('dy'),l.get('v'),*t['p'],t['query'],l.get('movingSteps'),code]
  assert len(vals)==len(meta['columns'])
  current=[pack(v) for v in vals]
  data.append('\t'.join('=' if prev and prev[i]==v else v for i,v in enumerate(current))+'\n');prev=current
assert len(data)<=report['ticks']
meta.update(samples=len(data),ledgerSha256=ledger.hexdigest(),parts=len(parts))
if full and report['reads'].get('rawHash'):
 assert report['reads']['rawHash']==ledger.hexdigest() and len(data)==report['ticks']==report['reads']['checked']
put('ledger.json',parts)
meta['stepsParts']=chunks('steps',data)
meta['stateParts']=chunks('states',(pack(q)+'\n' for q in states));meta['states']=len(states)
meta['eventParts']=chunks('events',(pack(q)+'\n'for q in report['stepEvents']))
put('transitions.json',events)
put('clicks.json',report['tape'])
put('run.json',meta)
print(meta['state'],len(data),len(states),len(events),meta['ledgerSha256'],sum(p.stat().st_size for p in out.iterdir()))
