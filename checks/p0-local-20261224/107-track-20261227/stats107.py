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
def ride(scene='ride'):
 ret={}
 for v in ['A','B']:
  p,r,x,d=run(scene,v)
  if scene=='repeat':
   _,_,first,info0=run('ride',v)
   assert len(x)==len(first)==5063
   assert all(q['ms']['solver']>0 and q['ms']['solver']<=q['ms']['native']+.05 for q in x)
   assert d['path']==info0['path'] and d['trips']==info0['trips'] and d['evidence']==info0['evidence']
   assert all(q['qp']['count']==t['qp']['count'] and all(q[k]==t[k] for k in q if k not in ('qp','ms')) for q,t in zip(first,x))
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
 if scene=='repeat':
  ret['order']='B,A'
  ret['same']['firstRunNonClockFields']=True
  for v in 'AB':
   ret[v]={k:ret[v][k] for k in ['run','high','active','minMaxTotal','guardFallback','metrics']}
 emit(scene,ret)
def walk():
 summary={}
 for v in ('A','B'):
  p,r,x,d=run('walk',v)
  f=data(p/'walk.json');q=data(p/'wheels.json')
  assert len(q)==60 and len(set(t['edge'] for t in q))==6 and all(t['hit']['name']==t['edge'] and t['hit']['errorM']<=.024 and t['hit']['normalY']>=.92 for t in q)
  assert all(t['health']==100 and not t['climb'] and not t['wall'] for t in f) and all(t['g']==0 and t['active']==106 for t in x)
  ss={}
  for k in ['onto-track','cross-joint','over-far-rail']:
   rows=[t for t in f if t['stage']==k]
   y=[t['local'][2] for t in rows];hits=Counter(tag for t in rows for tag in set(t['hits']))
   ss[k]=dict(steps=len(rows),grounded=sum(int(t['ground']) for t in rows),supportTicks=dict(hits),wall=sum(t['wall'] for t in rows),
      start=[round(z,3) for z in rows[0]['local']],end=[round(z,3) for z in rows[-1]['local']],heightRangeM=[round(min(y),4),round(max(y),4)])
   assert rows[-1]['ground']
   if k!='onto-track':assert all(t['ground'] for t in rows)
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
def off():
 p,r,x,d=run('near','off');a,_,y,ref=run('near','A')
 assert len(x)==len(y)==743 and all(all(q[k]==t[k] for k in q if k!='ms') for q,t in zip(x,y))
 assert all(data(p/f'census-{s}.json')==data(a/f'census-{s}.json') for s in ('ready','platform'))
 info=data(H/'off.json');restore=data(H/'rollback.json')
 assert info['flags']==restore['flags']==36 and info['effective']==restore['effective']==53
 assert restore['candidate']==info['base'] and restore['web']==r['entry'] and restore['sameAsStock']==101 and not restore['changed']
 assert info['sameAsStock']<101 and len(info['changed'])==1
 emit('disabled',dict(run=r,steps=len(x),sameExceptTime=True,sameReadyAndPlatform=True,webIdenticalOff=info['sameAsStock'],webIdenticalRollback=101))
def brake():
 ret={}
 for v in ('A','B'):
  p,r,x,d=run('brake',v)
  assert all(t['active']==106 and t['g']==0 and t['out'][5] for t in x)
  i=next(i for i,t in enumerate(x) if t['label']=='intrusion-in-motion')
  j=next(j for j in range(i,len(x)) if x[j]['status'][1]==0)
  n=next(n for n,t in enumerate(x) if t['label']=='clear')
  assert x[i-1]['status'][1]>.65 and j==i and j<n
  assert x[i]['h']['vehicles']['mine']['vMps']==x[i-1]['status'][1]
  assert all(t['status'][2]==x[i-1]['status'][2] for t in x[i:])
  assert all(z['vMps']==0 and z['brake'] for t in x[i+1:] for z in t['h']['vehicles'].values())
  assert all(t['h']['obstacle']['platform'] and t['cmd']['kind']=='brake-both' for t in x[i:n])
  assert x[i]['cmd']['reason']=='route-blocked-or-storage-full'
  assert all(t['status'][1]==0 for t in x[j:]) and not x[n]['h']['obstacle']['platform'] and x[-1]['cmd']['reason']=='cancelled'
  if v=='A':orig=x
  else:
   assert len(orig)==len(x) and all(all(q[k]==t[k] for k in q if k not in ('ms','qp','counts')) and t['qp']['count']==q['qp']['count'] and q['counts'][0]-t['counts'][0]==1374 for q,t in zip(orig,x))
   ret['sameExceptTimesAndColliderCounts']=True
  ret[v]=dict(run=r,active=106,grounded=len(x),intrusionTick=x[i]['n'],speedBefore=x[i-1]['status'][1],speedOnFirstBrake=x[i]['status'][1],command=x[i]['cmd']['kind'],
    firstZeroTick=x[j]['n'],stopSteps=j-i+1,clearTick=x[n]['n'],restThroughEnd=True,bothBrakesConfirmedNextStep=True,cancelled=True,guardFallback=0)
 emit('brake',ret)
for k in sys.argv[2:]:{'ride':ride,'walk':walk,'far':far,'off':off,'brake':brake,'repeat':lambda:ride('repeat')}[k]()
