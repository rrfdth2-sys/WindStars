"""Read private native logs. Emit only gate evidence, not full traces or saves."""
import sys,math,json,hashlib,collections
from pathlib import Path
assert __debug__
here=Path(__file__).resolve().parent
j=lambda p:json.loads(p.read_bytes())
sha=lambda raw:hashlib.sha256(raw).hexdigest()
digest=lambda item:sha(json.dumps(item,sort_keys=True,separators=(',',':'),ensure_ascii=False,allow_nan=False).encode())
A='c904e5237d2bdf7475369a4d2f63e4f299c8aaa3604ed359727206854fd96513'
K='3a8ccc194980a9706a8b7b443d3d3ccf09ccb30b82b38595d233e1b09fc1e7c9'
UI='22e71f5684a1541a74ea320991602c8a16da63b76126b9131c59c21f1e530adb'
TOAST='西岔联锁中，未接受新请求'
HIDDEN=[True,True,True]
LOCKED=[False,True,True]
OFFERED=[False,False,True]
def lock(z,side):
 q=z['real']
 return z['selected']==side and z['authorized']and z['stage']=='dock' and not z['pending'] and not q['moving']and q['proved']and q['locked']==q['seated']==side
def check_rows(x):
 assert len(x)==2214
 physical=[];moving=0;occupation=[];controls=collections.Counter()
 for n,r in enumerate(x,1):
  assert n==r['n']==r['solves'] and r['health']==100 and r['keys']==8
  assert r['fleet']==[5,2] and r['active']==106 and r['buffers']==[True,True]
  assert r['mounted']==(56<=n<=2170) and r['capsule']==(n<=24 or n>=2202)
  assert r['ui']==(n>=4) and abs(r['v'])<=1.15
  if not r['ui']:continue
  assert not r['blocked'] and r['reason']not in ['OBSTACLE','QUERY_FAULT']
  assert r['ports']==[True,True] and r['err']<.0001
  if r['mounted']:assert r['seat']<.0001 and r['layer']=='L-2'
  z=r['points'];q=z['real'];flags=r['buttons'][0]
  assert flags==r['buttons'][1]
  assert z['denied']==(n>=216)+(n>=1963)
  if r['mounted']:
   controls['hidden'if flags[0]else 'disabled'if flags[1]else 'offered']+=1
   assert flags==(HIDDEN if abs(r['s']-2.55)>.36 else LOCKED if r['v']!=0 or abs(r['s']-2.55)>.05 else OFFERED)
  if q['occupied']:
   assert lock(z,'west')and flags==HIDDEN and r['mounted']
   occupation.append(n)
  if n>4 and q['occupied']!=x[n-2]['points']['real']['occupied']:physical.append(n)
  if 214<=n<263 or 1961<=n<2010:
   assert z['pending']==('west'if n<263 else 'main')and q['moving'] and not q['occupied']
   assert not z['authorized'] and r['s']==2.55 and r['v']==0 and r['arm']=='brake'
  elif n>=57:assert lock(z,'west' if 263<=n<1961 else 'main')
  if n>=57:
   l=r['lift']
   assert l['phase']=='dock' and l['side']=='low'and l['gate']==l['pins']==[True,False] and not l['movingWithPin']and not l['dy']
  if n>4:
   p=x[n-2];delta=abs(r['s']-p['s'])
   assert delta<=1.15/60+1e-7 and math.dist(r['post'],p['post'])<=delta+.0001
   if delta>0:
    assert r['heads']>p['heads']
    moving+=1
 assert controls==dict(hidden=1710,disabled=277,offered=128)
 assert len(occupation)==937 and moving==1915
 def ranges(numbers):
  found=[]
  for n in numbers:
   if found and n==found[-1][1]+1:found[-1][1]=n
   else:found.append([n,n])
  return found
 visible=[r['n']for r in x if r['mounted'] and not r['buttons'][0][0]]
 enabled=[n for n in visible if x[n-1]['buttons'][0]==OFFERED]
 assert ranges(visible)==[[120,319],[1865,2069]] and ranges(enabled)==[[207,269],[1952,2016]]
 assert not set(occupation).intersection(visible)and all(x[n-1]['s']==2.55 for n in enabled)
 nearest=min(abs(x[n-1]['s']-2.55)for n in occupation)
 assert nearest>1.21 and nearest-.36>.85
 windows=dict(visible=ranges(visible),enabled=ranges(enabled),occupied=ranges(occupation),
  minSignalDistanceWhileOccupiedM=nearest,minimumGapToVisibleBoundaryM=nearest-.36,
  occupiedAndVisible=0,occupiedAndEnabled=0)
 assert x[1163]['reverse']['observations']==1
 assert x[1163]['s']==14.25 and x[1163]['arm']=='brake'
 assert '停稳验锁'in x[1162]['label']
 for start,stop,go,sign in [(366,399,426,1),(1340,1373,1400,-1)]:
  brake=x[start-1:stop]
  assert all(q['arm']=='brake'for q in brake[1:])
  assert all(a['v']*sign>b['v']*sign>=0 for a,b in zip(brake,brake[1:]))
  assert all(q['v']==0 and q['s']==x[stop-1]['s']and q['post']==x[stop-1]['post']and q['points']['real']['occupied'] for q in x[stop-1:stop+12])
  assert x[go-1]['v']*sign>.1 and x[go-1]['arm']=='power'
 assert x[-1]['station']=='m02.tide-ledge.b' and x[-1]['ground'] and x[-1]['capsule']and not x[-1]['mounted']
 return dict(edges=physical,occupiedSteps=len(occupation),mounted=sum(controls.values()),switchButtons=dict(controls),windows=windows,
   moving=moving,headReads=x[-1]['heads'],shapeQueries=x[-1]['queries'],maxStepM=max(abs(a['s']-b['s'])for a,b in zip(x,x[1:])),
   maxSeatErrorM=max(r.get('seat')or 0 for r in x),maxShellErrorM=max(r.get('err')or 0 for r in x))
def negative_controls(x):
 # Mutate copies of logged rows in memory only. Never alter any trace or
 # process, and never substitute synthetic results for a native observation.
 from copy import deepcopy
 cases=[
  (366,'missing-solve',lambda r:r.update(solves=365)),
  (366,'no-west-pin',lambda r:r['points']['real'].update(locked=None)),
  (399,'switch-offered-under-cart',lambda r:r.update(buttons=[OFFERED,OFFERED])),
  (399,'one-buffer-missing',lambda r:r.update(buffers=[True,False])),
  (399,'moving-while-occupied',lambda r:r['points']['real'].update(moving=True)),
  (399,'sliding-after-stop',lambda r:r.update(v=.02)),
  (367,'missing-wheel-sample',lambda r:r.update(heads=x[365]['heads'])),
  (216,'conflicting-route-replaced',lambda r:r['points'].update(pending='main')),
  (1385,'seat-detached',lambda r:r.update(seat=.2)),
  (1340,'jump-in-shell',lambda r:r['post'].__setitem__(0,r['post'][0]+.25)),
  (1164,'reverse-proof-missing',lambda r:r['reverse'].update(observations=0)),
 ]
 rejected=[]
 for tick,k,change in cases:
  a=x.copy();a[tick-1]=deepcopy(x[tick-1]);change(a[tick-1])
  try:check_rows(a)
  except AssertionError:rejected.append(k)
  else:raise AssertionError('unexpectedly allowed '+k)
 return rejected
def entry(d,meta,report):
 assert meta['reference']=='af91c56bf14f6a49fcf179fe9cfee0fd39eca635bbe5b6a70b95d7d2b71bd47c'
 assert report['main']=='95f0230173cc990f558b3af24f7fdd143d7f13860d090be018577afee9b47d89'
 assert report['inputs']['manifest']=='84b734187b5d1213b64965e5cae3a1ad08b603a232fc51af2a4362e9a13f90cb'
 assert report['lane']=='ride' and report['caseName']=='west' and not report['contacts']
 assert sha((d/'host.ts').read_bytes())=='ec3698a99b01d1c6524917e3342c70f653506d7b13c0cc9814f253b4599770ef'
 assert sha((d/'input.json').read_bytes())=='490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6'
 assert [report['probe'][k]for k in ('quality','rig','clips')]==[2,65,28]
 init=report['bootstrap'];w=report['west']
 assert init['restored']and not init['empty']and init['authority']=='native-services-only'
 assert math.dist(init['position'],[-90.02,-25.528,-198.24])<1e-5
 assert init['buffers']==[True,True] and not init['publicRoute']
 assert w['origin']=='m02.tide-ledge.b'and w['signal']==2.55 and w['reverseSignal']==14.25
 assert abs(w['home']-1.8)<1e-7
def load(d,label):
 meta=j(d/'meta.json');report=j(d/'complete.local.json')
 assert meta['label']==label and meta['code']==0
 assert meta['source']==report['source']==(A if label=='A'else K)
 assert meta['native']==sha((d/'yard.mjs').read_bytes()) and meta['test']==sha((here/'west.mjs').read_bytes())
 assert report['test']==sha((d/'yard.mjs').read_bytes()+(d/'host.ts').read_bytes())
 entry(d,meta,report)
 assert report['state']=='WEST_UI_RECORDED' and report['ticks']==2214
 w=report['west']
 assert w['saves']==2 and w['vehicle']=='m02.ridge-tide.loaded'
 assert w['messages']==([[215,TOAST],[1962,TOAST]]if label=='UI'else [])
 assert len(w['inputs'])==22
 taps=[i for i in w['inputs']if 'click'in i]
 assert [(r['after'],r['click'])for r in taps]==[(24,'board'),(213,'west'),(215,'main'),(1960,'main'),(1962,'west'),(2170,'exit')]
 assert all(r['flags']==OFFERED for r in taps)
 data=(d/'ticks.local.jsonl').read_bytes()
 x=list(map(json.loads,data.splitlines()))
 raw=[[p['after'],['rail',p['click']]if 'click'in p else ['keyboard',p['code'],p['down']]]for p in w['inputs']]
 assert raw==[[r['n']-1,q]for r in x for q in r['input']]
 for r in taps:
  t=r['after']
  assert x[t]['input']==[['rail',r['click']]]
  assert x[t-1]['label']==r['before']
  assert r['newToast']==([[t,TOAST]]if label=='UI' and t in [215,1962]else [])
 sig=check_rows(x)
 assert sig['edges']==([367,836,1341,1809]if label=='A' else [366,835,1340,1808])
 bodies={r['body']for r in x if r['ui']}
 assert len(bodies)==1
 if label!='K':assert meta['replayBrakeAfter']=={'enter-out':366,'enter-back':1340}
 if label=='UI':
  assert meta['ui']==report['overlay']==j(d/'overlay.json')
  o=meta['ui'];assert o['parent']==o['reversed']==K and o['virtualSource']==UI
  assert o['patch']==sha((here/'feedback.patch').read_bytes())
  assert j(d/'types.json')==dict(ts='5.9.3',files=[[p,0]for p in o['loaded']])
 return x,report,dict(label=label,source=UI if label=='UI'else meta['source'],trace=sha(data),
    driver=meta['native'],case=meta['test'],vehicleCollider=bodies.pop(),solves=len(x),**sig)
def compact(r):
 z=r['points'];q=z['real']
 return dict(n=r['n'],sM=r['s'],mps=r['v'],arm=r['arm'],xyz=r['post'],selected=z['selected'],
     pending=z['pending'],denied=z['denied'],authorized=z['authorized'],switchMoving=q['moving'],stage=z['stage'],lock=q['locked'],seated=q['seated'],proved=q['proved'],
     occupied=q['occupied'],button='hidden' if r['buttons'][0][0] else 'disabled' if r['buttons'][0][1] else 'offered')
def compare(a,k,u):
 types=j(u/'types.json')
 rows=[];summary=[];reports=[]
 for path,label in [(a,'A'),(k,'K'),(u,'UI')]:
  x,r,s=load(path,label);rows.append(x);reports.append(r);summary.append(s)
 a,k,u=rows
 assert len({r['legacyInput']for r in reports})==1
 assert len({digest(r['inputs'])for r in reports})==1
 assert reports[0]['flags']|{'VITE_WS_PRIVATE_P0_RAIL_127':'1','VITE_WS_PRIVATE_P0_TIDE_127K':'1'}==reports[1]['flags']==reports[2]['flags']
 diff=collections.Counter();early=[];events=[];notice=collections.Counter()
 for n,(b,v,t)in enumerate(zip(a,k,u,strict=True),1):
  assert b.keys()==v.keys()==t.keys()
  # Everything, including calls, proof counts and handles, stays equal for K vs UI except text/notifications.
  assert all(v[h]==t[h]for h in v if h not in ['label','toasts'])
  if t['ui']:
   z=t['points']
   hint=' · 西岔占用，禁止变轨' if z['real']['occupied'] else ' · 西岔转辙中，请等待' if z['real']['moving']or z['pending'] else ''
   assert t['label']==v['label']+hint
   if hint:notice[hint[3:]]+=1
  for h in b:
   if b[h]!=v[h]:diff[h]+=1
  if v['ui']:
   z=b['points'];q=v['points']
   assert z|{'real':z['real']|{'occupied':q['real']['occupied']}}==q
   if q!=z:
    assert lock(z,'west') and lock(q,'west')and b['buttons']==v['buttons']==[HIDDEN,HIDDEN]
    assert a[n]['points']['real']['occupied']==q['real']['occupied']
    early.append(n)
   assert v['pre']==v['post']
   if n>4:assert b['pre']==a[n-2]['post']
  if v['input']:events.append([n-1,v['input']])
 assert early==[366,835,1340,1808]
 for edge in early:
  # Includes t-1, t, t+1, t+2 around each K transition and the following A transition.
  for path in rows:
   assert all(lock(r['points'],'west')and r['buttons']==[HIDDEN,HIDDEN]for r in path[edge-2:edge+2])
 assert diff==dict(stage=2,points=4,pre=1914)
 # 1915 route changes, 1914 distinct shell transitions. At #1037 the first
 # reverse increment is < 9 micrometres and both measured XYZs are identical.
 coincident=[n for n in range(5,len(k)+1)if k[n-1]['s']!=k[n-2]['s']and k[n-1]['post']==k[n-2]['post']]
 assert coincident==[1037] and 0<k[1035]['s']-k[1036]['s']<9e-6
 assert [r['n']for r,q in zip(a,k)if r['stage']!=q['stage']]==[836,1809]
 assert notice=={'西岔占用，禁止变轨':937,'西岔转辙中，请等待':98}
 sample=[206,207,213,214,215,216,262,263,270,320,365,366,367,368,399,411,426,834,835,836,837,1022,1036,1037,1163,1164,1339,1340,1341,1342,1373,1385,1400,1807,1808,1809,1810,1951,1952,1960,1961,1962,1963,2009,2010,2160,2214]
 windows=[]
 for n in sample:
  r=compact(k[n-1])
  r['occupiedA']=a[n-1]['points']['real']['occupied']
  if n in early:
   r['publishedBeforeDrawA']=a[n-1]['pre']
   r['publishedBeforeDrawK']=k[n-1]['pre']
  r['originalHUD']=k[n-1]['label']
  r['feedbackHUD']=u[n-1]['label']
  windows.append(r)
 signatures=[]
 for run in rows:
  signatures.append(digest([[r.get(h)for h in ('n','input','s','v','arm','gear','player','post','rot','seat','heads','lift','blocked','capsule','buffers','keys')]for r in run]))
 assert len(set(signatures))==1
 return dict(baseCommit='36e04b28b81e6cc9ec053160d3a457e3ad2e146c',status='NATIVE_UI_ONLY',
  vehicle=reports[1]['west']['vehicle'],restoredPlayerXYZ=reports[1]['bootstrap']['position'],
  manifest=reports[1]['inputs']['manifest'],main=reports[1]['main'],runs=summary,A_K_differingFields=diff,commonMotion=signatures[0],
  validationOnlyRejected=negative_controls(k),sameShellWhileRouteChanged=coincident,earlyOccupationTicks=early,sharedInputsAfterTick=events,unavailableAtOccupiedEdge='NOT RUN: both controls hidden and disabled',
  conflictingClicksAfterTick=[215,1962],beforeMessages=reports[1]['west']['messages'],
  afterMessages=reports[2]['west']['messages'],extraHUDSteps=notice,observations=windows,
  patch=reports[2]['overlay'],types=types,
  web='NOT RUN',device='HOLD')
if __name__=='__main__':
 print(json.dumps(compare(*map(Path,sys.argv[1:])),ensure_ascii=False,indent=1))
