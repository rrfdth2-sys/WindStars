"""Read the private raw capture. Publish only reduced events and numerical checks."""
from pathlib import Path
from collections import Counter
import hashlib, itertools, json, math, sys
assert __debug__
raw=Path(sys.argv[1])
j=json.loads((raw/'complete.local.json').read_text())
t=j['trip']
def records(f):return [json.loads(s) for s in (raw/(f+'.local.jsonl')).read_text().splitlines()]
p=records('path');stick=records('stick')
assert len(p)==3901 and all(r['n']==n for n,r in enumerate(p,295))
assert j['ticks']==4195 and t['body']==803158892473 and t['parent']==337
assert not t['airOpen'] and t['signal']==2.55 and t['home']==1.8000000000000007
assert (t['turn'],t['dispatch'])==(4110,4145)
assert j['probe']['quality']==2 and t['health']==100
def event(n):return p[n-295]
def runs(items,fn):
 for name,g in itertools.groupby(items,fn):
  selected=list(g)
  yield [selected[0]['n'],selected[-1]['n'],name]
def hdist(p,q):return math.hypot(p[0]-q[0],p[2]-q[2])
def signature(r):
 if not r['role']:return None
 return [r[k] for k in ('button','gear','call','stop','calling','grant','fault','hidden')]
prot=[True,True],[True,False],[True,False]
traceCounter=Counter()
for n,r in enumerate(p,295):
 assert r['body']==t['body'] and r['parent']==t['parent'] and r['car'][0]=='m02.ridge-tide'
 assert r['cap'] and not r['busy'] and not r['mounted'] and not r['water'] and r['overlap']==None
 assert r['health']==100 and r['floor'] and r['ground']!=r['air'] and r['sg'][4:]==[True,True]
 if n<=4145:
  assert r['car'][1:]==[t['home'],0] and r['carPos']==p[0]['carPos']
  traceCounter['parked']+=1
 if r['role']:
  assert (r['ports'],r['gate'],r['pins'])==prot and r['side']=='low' and r['owner']==None
  assert r['lock']==r['selected']=='main' and r['proved'] and not r['moving'] and not r['occupied'] and not r['pending']
  traceCounter['role']+=1
  if n<=4145:
   assert r['arm']=='brake' and r['gear']==(-1 if n<4133 else 1) and r['grant']==None
   traceCounter['parkedPanel']+=1
 else:
  assert 310<=n<=4052 and 'gear' not in r and 'arm' not in r and 'lock' not in r and not r['call'] and not r['stop']
  traceCounter['offPanel']+=1
 if n>=4086:assert r['ground'] and r['velocity']==[0,0,0] and r['p']==event(4086)['p']
 if n in (4110,4145):assert r['call'] and not r['hidden'] and not r['stop']
 if n==4177:assert r['stop'] and not r['hidden'] and not r['call']
 if r['wall']:assert r['ground']
assert dict(traceCounter)==dict(parked=3851,role=158,parkedPanel=108,offPanel=3743)
counts=Counter()
down=False;last=-1
for n,x,y,kind,u,v in stick:
 assert n>=last and math.hypot(x,y)<=1.000001 and math.hypot(u,v)<=1.000001
 if kind=='pointerdown':assert not down;down=True
 elif kind=='pointermove':assert down and last+1==n
 else:assert kind=='pointerup' and down and x==y==u==v==0 and last+1==n;down=False
 counts[kind]+=1;last=n
assert not down
stops=[294,452,489,573,874,945,1337,1411,1531,1707,1865,1930,2214,2289,2477,2619,2849,3017,3029,3162,3246,3403,3490,3712,3825,3964,4086]
dist=lambda n:0 if n==294 else event(n)['total']
loc=lambda n:t['start75']['p'] if n==294 else event(n)['p']
def legs():
 for a,b in zip(stops,stops[1:]):
  yield [a,b,dist(b)-dist(a),dist(b),loc(b)]
stats=sorted((r['ds'],r['n']) for r in p)
y=[r['p'][1] for r in p]
nav=t['segments'][0]['nav']
assert [r[0] for r in nav]==['A','B','E'] and [r[4]for r in nav]==[187,218,162]
hit=next(s['hits'] for s in t['segments'] if s['evt']=='wall')
vertical=[r for r in hit if abs(r[1][1])<.05];assert len(vertical)==1
marks=[(n,r['p'],r['floor'])for n in (294+1,727,1930,2214,3017,3029,3770,3771,4086) for r in (event(n),)]
b=j['bootstrap']
assert b['restored'] and not b['empty'] and not b['publicRoute'] and b['authority']=='native-services-only'
assert b['position']==[-90.02000000001307,-25.52800016927719,-198.24] and b['active']==106
assert j['inputs']['manifest']=='84b734187b5d1213b64965e5cae3a1ad08b603a232fc51af2a4362e9a13f90cb'
assert [a['n']for a in t['walk']]==[294,309,324,339,354,369,384,399,414,429,444,452]
result=dict(bootstrap={k:b[k]for k in ['position','restored','owners','authority','vehicles','lifts','active','buffers','closedPort','publicRoute']},manifest=j['inputs']['manifest'],
 prevWalkSampleTicks=[a['n']for a in t['walk']],navAt452=nav,legs=list(legs()),stick=counts,liveChecks=traceCounter,
 panelFields=['button','gear','call','stop','calling','grant','fault','hidden'],panel=list(runs(p,signature)),
 whenVisible=dict(ports=prot[0],gate=prot[1],pins=prot[2],side='low',owner=None,selected='main',locked='main',proved=True,pending=None,occupied=False,moving=False),
 visits=list(runs(p,lambda r:r['visits'])),wallHit=vertical[0],samples=marks,
 peakStep=stats[-1],highest=[max(y),y.index(max(y))+295],lowest=[min(y),y.index(min(y))+295],
 maxFloorGap=max((r['floor'][1],r['n'])for r in p),
 horizontal=sum(hdist(loc(i),loc(i-1)) for i in range(295,4087)),
 onFoot3D=dist(4086)-(dist(2214)-dist(1930)),beforeLift=dist(1930),lift=dist(2214)-dist(1930),afterLift=dist(4086)-dist(2214),
 postOreUpper=dist(4086)-dist(2289),airSteps=sum(r['air']for r in p),wallSteps=sum(r['wall']for r in p),
 trace=hashlib.sha256((raw/'path.local.jsonl').read_bytes()).hexdigest())
print(json.dumps(result,ensure_ascii=False,indent=1,allow_nan=False))
