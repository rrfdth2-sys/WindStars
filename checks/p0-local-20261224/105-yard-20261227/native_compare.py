"""Strict comparison of real fixed-step native observations, without timing thresholds for safety."""
from stats import *
from collections import Counter
def metrics(data):
 return dict(n=len(data),queries=sum(r['queries'] for r in data),histogram=dict(sorted(Counter(r['queries'] for r in data).items())),
    ms=wall([r['ms'] for r in data]))
def compare(L,a,b):
 out=[]
 for name in [a,b]:
  d=L/name;record=read(d/'run.json');rows=read(d/'readings.json')
  assert record['observations']==file(d/'readings.json') and len(rows)==record['ticks'] and record['status']=='MEASURED'
  assert all(r['n']==n==r['solves'] and r['dt']==1/60 and r['keys']==8 and r['pins']==[True,True] and not r['g'] for n,r in enumerate(rows,1))
  assert all((r['active']==7784 and r['cmd']['kind']=='brake-both') if r['label'] in ['unavailable','live'] else not r['fallback'] for r in rows)
  out.append((rows,record))
 (x,u),(y,v)=out
 assert u['source']=='df70ea270ad09bda48cb0c152b67d7cffeb610029268c16fbeee299f8c40ed7b' and u['variant']=='A' and v['variant']=='B'
 assert u['legacy']==v['legacy'] and u['entry']==v['entry'] and len(x)==len(y)
 fields=[k for k in x[0] if k not in ('ms','reads','queries')]
 # Compare every step including proof fields, point stages, footprints and tick lifetime.
 for i,(r,s) in enumerate(zip(x,y),1):
  assert r.keys()==s.keys()
  for k in fields:assert r[k]==s[k],(i,k)
 info=dict(records=[u,v],steps=len(x),checked=fields,equal=digest([[r[k] for k in fields] for r in y]),
  inputs=digest([r['input'] for r in x]),trajectory=digest([r['out'] for r in x]),pins=2,legacy=8,
  commands=dict(Counter(r['cmd']['kind'] if r['cmd'] else 'pending' for r in x)))
 labels=list(dict.fromkeys(r['label'] for r in x))
 if u['scene']=='near':
  assert all(r['queries']==s['queries'] for r,s in zip(x,y))
  q={k:next(r for r in y if r['label']==k) for k in labels}
  z=q['intrusion-in-motion']
  assert q['call']['cmd'] is None and q['dispatch']['cmd']['kind']=='request-point'
  assert y[z['n']-2]['status'][1]>0 and z['status'][1]==0 and z['cmd']['kind']=='brake-both' and z['cmd']['reason']=='route-blocked-or-storage-full'
  assert z['h']['obstacle']['platform'] and not q['clear']['h']['obstacle']['platform']
  assert q['user-stop']['cmd']['reason']=='cancelled'
  assert all(r['out'][5] for r in y)
  info.update(motionBefore=y[z['n']-2]['status'][1],firstTick={k:dict(n=r['n'],speed=r['status'][1],cmd=r['cmd'],queries=r['queries']) for k,r in q.items()},
              near=[metrics(x),metrics(y)],noReuse=True,panelFirstVisible=next(r['n'] for r in y if not r['status'][-1]))
 else:
  t=x[108:324];p=y[108:324]
  assert len(t)==len(p)==216 and all(r['queries']==304 for r in t)
  assert all(r['out'][5] and r['active']==106 and r['cmd']=={'kind':'wait','reason':'idle'} for r in p)
  assert all(r['queries']==304 for r in p) if v['scene']=='off' else all(r['queries'] in (1,305) for r in p)
  info.update(route=[metrics(t),metrics(p)],stationary=[metrics(x[324:540]),metrics(y[324:540])])
  events={}
  for label in labels[6:]:
   rr=[r for r in y if r['label']==label];r=rr[0]
   events[label]=dict(step=r['n'],count=len(rr),firstQueries=r['queries'],lastQueries=rr[-1]['queries'],
     obstacle=[k for k,v in r['h']['obstacle'].items() if v],pinValid=r['h']['points']['east']['valid'],
     cmd=r['cmd']['kind'],active=r['active'],fault=r['fallback'])
   if label.startswith('entry-'):assert label.split('-',1)[1] in events[label]['obstacle']
   if label.startswith('point-'):assert r['h']['points']['east']['moving'] and r['queries']==304
  assert events['intrusion']['obstacle']==['platform'] and not events['removed']['obstacle']
  assert not events['pin-fault']['pinValid'] and events['pin-fault']['firstQueries']==304
  assert events['unavailable']['active']==7784
  info.update(events=events)
 return info
if __name__=='__main__':print(json.dumps(compare(Path(sys.argv[1]),*sys.argv[2:4]),indent=2))
