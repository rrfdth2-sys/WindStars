"""Recompute paired fixed-step results. Timing scopes overlap. Never add them."""
from pathlib import Path
from collections import Counter
import json,sys,math,hashlib
if not __debug__:raise SystemExit('use assertions')
L=Path(sys.argv[1]);H=Path(__file__).parent
def data(p):return json.loads(p.read_bytes())
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def emit(k,x):(H/(k+'.json')).write_text(json.dumps(x,ensure_ascii=False,indent=2)+'\n')
def metrics(seq):
 assert seq and all(math.isfinite(x) and x>=0 for x in seq)
 s=sorted(seq)
 return dict(n=len(seq),total=round(sum(s),3),p50=round(s[math.ceil(len(s)*.5)-1],3),p95=round(s[math.ceil(len(s)*.95)-1],3))
def timing(rows):
 stats={k:metrics([r['ms'][k] for r in rows]) for k in ['step','cpu','safety','native','obstacle']}
 stats.update(query=metrics([r['qp']['ms'] for r in rows]),readCount=sum(r['qp']['count'] for r in rows),obstacleCount=sum(r['queries'] for r in rows))
 if 'solver' in rows[0]['ms']:stats['solver']=metrics([r['ms']['solver'] for r in rows])
 return stats
def run(scene,v):
 p=L/(scene+'-'+v);r=data(p/'run.json');x=data(p/'readings.json');d=data(p/'complete.local.json')
 assert sha(p/'readings.json')==r['observations'] and r['driver']==sha(p/'yard.mjs')
 assert len(x)==d['ticks']==r['ticks']==d['solves']
 assert d['probe']['quality']==2 and r['status']==d['state']=='MEASURED' and r['variant']==v and r['scene']==scene
 assert r['source']==data(H/('on.json' if v=='B' else 'off.json' if v=='off' else 'on.json'))['base' if v=='A' else 'candidate']
 assert all(t['dt']==1/60 and t['solves']==t['n']==i+1 and not t['fallback'] and t['pins']==[True,True] and t['keys']==8 for i,t in enumerate(x))
 return p,r,x,d
def ride():
 ret={}
 for v in ['A','B']:
  p,r,x,d=run('ride',v)
  assert d['trips']['same'] and d['trips']['unchangedMine'] and d['trips']['lockedTicks']>2000
  assert d['evidence']['lastFault']==None and d['evidence']['headChecks']>0 and d['evidence']['shapeChecks']>0
  assert d['evidence']['motion83']['surveyMiss']==0 and d['reads']['lastGround']['ground'] and not d['reads']['firstFallback']
  assert d['path']['noRescueWarp'] and not d['contacts']
  assert max(d['walk'][q] for q in ['air','climb','wall','assist'])==0
  assert all(t['active']==106 and t['g']==0 for t in x)
  events={q['s']:q for q in d['events']}
  assert all(events[k]['refused']==1 and not events[k]['closed'] for k in ['inside-refused','plate-refused'])
  assert events['plate-clear']['closed'] and events['ordinary-reload']['canStand'] and events['jump-landed']['backToGround']
  assert all(events[k]['live']['v']==0 and events[k]['live']['brake']=='brake' for k in ['called','east-end','back-same-train'])
  assert all(q['lock'] and not q['door'] and q['seat']=='seated' for q in x if q['label'] in ('outbound','inbound','east'))
  if v=='A':baseline,info=x,d
  else:
   assert d['trips']['motions']==info['trips']['motions'] and d['reads']['clicks']==info['reads']['clicks']
   assert all(q['counts'][0]-t['counts'][0]==1374 and q['counts'][1]==t['counts'][1] for q,t in zip(baseline,x))
   ret['same']={k:d['path'][k]==info['path'][k] for k in ['trace','coachTrace','worldSteps']}
   ret['same']['tripValues']=d['trips']==info['trips']
   ret['same']['evidence']=d['evidence']==info['evidence']
   ret['same']['commands']=True
  ret[v]=dict(run=r,high=d['probe']['quality'],active=sorted(set(q['active'] for q in x)),minMaxTotal=[min(t['counts'][0] for t in x),max(t['counts'][0] for t in x)],guardFallback=0,
     drive=d['evidence'],route=d['trips'],path=d['path'],feet={k:d['walk'][k] for k in ['air','climb','wall','assist']},
     milestones={q:events[q]['tick'] for q in ['choose','called','opened','inside-refused','seated','east-end','back-same-train','stand-40','plate-refused','plate-clear','same-car-reentry','world-out','ordinary-reload','jump-landed']},
     metrics=dict(all=timing(x),occupied=timing([t for t in x if t['label'] in ['outbound','inbound','east']]),calling=timing([t for t in x if t['label']=='calling'])))
 emit('ride',ret)
def walk():
 summary={}
 for v in ('A','B'):
  p,r,x,d=run('walk',v)
  f=data(p/'walk.json');q=data(p/'wheels.json')
  assert len(q)==60 and len(set(t['edge'] for t in q))==6 and all(t['hit']['name']==t['edge'] and t['hit']['errorM']<=.024 and t['hit']['normalY']>=.92 for t in q)
  assert all(t['health']==100 and not t['climb'] for t in f)
  ss={}
  for k in ['onto-track','cross-joint','over-far-rail']:
   rows=[t for t in f if t['stage']==k]
   y=[t['local'][2] for t in rows];hits=Counter(tag for t in rows for tag in set(t['hits']))
   ss[k]=dict(steps=len(rows),grounded=sum(int(t['ground']) for t in rows),supportTicks=dict(hits),wall=sum(t['wall'] for t in rows),
      start=[round(z,3) for z in rows[0]['local']],end=[round(z,3) for z in rows[-1]['local']],heightRangeM=[round(min(y),4),round(max(y),4)])
   assert rows[-1]['ground']
  summary[v]=dict(run=r,checkCount=len(q),edges=6,successful=60,sections=ss,groundAfter=True,health=100,guardFallbacks=max(t['g'] for t in x))
 emit('walk',summary)
def far():
 summary={}
 for v in ('A','B'):
  p,r,x,d=run('far',v)
  assert all(t['g']==0 and t['active']==106 for t in x)
  if v=='A':orig=x
  else:
   assert len(orig)==len(x)
   assert all(q['counts'][0]-t['counts'][0]==1374 and q['counts'][1]==t['counts'][1] for q,t in zip(orig,x))
   summary['inputsEqual']=all(q['input']==t['input'] for q,t in zip(orig,x))
   summary['outputsEqual']=all(q['out']==t['out'] for q,t in zip(orig,x))
   summary['interlocksEqual']=all(q['cmd']==t['cmd'] and q['h']==t['h'] for q,t in zip(orig,x))
  rows=[t for t in x if t['label'] in ('idle','walk','turn','stop')]
  idle=[t for t in x if t['label']=='repeat']
  assert len(rows)==216==len(idle) and all(t['queries']==304 for t in rows+idle)
  summary[v]=dict(run=r,active=106,guardFallback=0,high=d['probe']['quality'],motion=timing(rows),steady=timing(idle))
 emit('far',summary)
for k in sys.argv[2:]:{'ride':ride,'walk':walk,'far':far}[k]()
