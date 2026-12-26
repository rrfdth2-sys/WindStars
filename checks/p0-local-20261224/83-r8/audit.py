"""Recompute public P0-83 evidence or export the allowlisted columns from private runs."""
from pathlib import Path
import csv, json, hashlib, math, sys
from statistics import mean
D=Path(__file__).resolve().parent
def read(p):return json.loads(p.read_text())
def save(p,a):p.write_text(json.dumps(a,ensure_ascii=False,indent=2)+'\n')
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def summary(a):
 a=sorted(a)
 return dict(mean=round(mean(a)/1000,3),p95=round(a[math.ceil(.95*len(a))-1]/1000,3),peak=round(a[-1]/1000,3))
windows={'short':[717,860],'empty':[717,1346],'seated':[1675,1866],'recallAll':[687,1377],'launchAll':[1645,1902],'stop':[1903,1932]}
times=['sim','cpu','solve','tree','query','index','rail']
def table(lines):
 stats={}
 for label,(start,end) in windows.items():
  rows=[r for r in lines if start<=r[0]<=end]
  assert len(rows)==end-start+1 and [r[0] for r in rows]==list(range(start,end+1))
  prev=lines[start-2][-1]
  stats[label]=dict(N=len(rows),queries=sum(r[1] for r in rows),trees=sum(r[2] for r in rows),solves=sum(r[3] for r in rows),
      metres=round((rows[-1][-1]-prev)/1e6,6),**{name:summary([r[4+j] for r in rows]) for j,name in enumerate(times)})
  assert stats[label]['solves']==len(rows)
 return stats
def export(folder):
 runs={}
 full=[]
 for key,run in [('A1','A1'),('B1','F1'),('B2','F2'),('A2','A2')]:
  f=folder/run/'private.json'
  if not f.exists():continue
  a=read(f)
  assert a['state']=='PASS_RIDE' and a['ticks']==a['path']['worldSteps']==1932 and a['end72']['legacy']==8
  assert a['firstFallback']['tick']==1645 and a['firstFallback']['why']=='new-attachment'
  assert a['audit67']['penetrations']==a['audit67']['ungrounded']==0 and a['audit67']['checks']==3776
  assert a['path']['noRescueWarp'] and a['atOpen']['active']==106 and a['end72']['hold']=='user-stop'
  assert all(s['solves']==1 and s['health']==100 and s['outers']==1 for s in a['samples'])
  assert all(s['v']==0 and s['lock'] and not s['door'] and not s['cap'] and s['dist']==a['samples'][1901]['dist'] for s in a['samples'][1902:])
  if runs:
   assert a['path']==first['path'] and a['audit67']==first['audit67']
   for left,right in zip(a['samples'],first['samples']):
    for k in ['tick','position','ground','health','phase','v','dist','body72','seat','door','lock','cap','fixed','gap','controls','point','permitted','parts','fallback','active','action']:
     assert left.get(k)==right.get(k),(key,k,left['tick'])
  else:first=a
  lines=[[s['tick'],s['reads'],s['trees'],s['solves'],*[round(1000*s[t]) for t in times],round(1e6*s.get('dist',0))] for s in a['samples']]
  full.extend([[key,*row] for row in lines])
  v=a['samples'][1901]
  runs[key]=dict(source=a['source'],path=a['path'],contact=a['audit67'],entrySteps=a['ticks'],legacy=a['end72']['legacy'],
    sealStep=a['firstFallback']['tick'],sealReason=a['firstFallback']['why'],layer=v.get('layer'),travel=a['end72']['travel'],
    reasons=a['guards']['local']['why'],buttons=[dict(name=b['name'],at=b['at'],ms=round(b['handler'],3),trees=b['trees'],delta=b['delta']) for b in a['buttons']],windows=table(lines))
 with (D/'native.csv').open('w',newline='') as g:
  w=csv.writer(g,lineterminator='\n');w.writerow(['arm','tick','worldQueries','fullTrees','solves',*[k+'Us' for k in times],'distanceUm']);w.writerows(full)
 save(D/'native.json',runs)
 faults={}
 for name in ['dynamic','lease','pin','support','trip','exit']:
  path=folder/name/'private.json'
  if not path.exists():continue
  s=read(path)
  if s.get('state')!='PASS_RIDE':continue
  faults[name]=dict(ticks=s['ticks'],legacy=s['end72']['legacy'],result=s.get('test81'),end=s['end72'],
    contact=s['audit67'],path=s['path'],layer=s['samples'][-1].get('layer'))
 if faults:save(D/'safety.json',faults)
def verify():
 a=read(D/'native.json')
 with (D/'native.csv').open() as g:
  r=csv.reader(g);next(r);lines=list(r)
 for key,v in a.items():
  rows=[[int(t) for t in line[1:]] for line in lines if line[0]==key]
  assert len(rows)==1932 and all(r[0]==i+1 and r[3]==1 for i,r in enumerate(rows))
  assert table(rows)==v['windows'] and v['contact']==a['A1']['contact'] and v['path']==a['A1']['path']
  assert v['sealReason']=='new-attachment' and v['sealStep']==1645 and v['legacy']==8
  if key.startswith('B'):
   assert v['layer']['starts']==2 and v['layer']['revokes']==v['layer']['refused']==0
   assert v['travel']['motion83']['surveyMiss']==0 and v['travel']['motion83']['samples']==2084
  for name in ['empty','seated','stop']:
   q=v['windows'][name]
   print(key,name,q['N'],q['queries'],q['trees'],q['sim']['mean'],q['sim']['p95'],q['cpu']['mean'],q['cpu']['p95'])
 if (D/'safety.json').exists():
  for key,v in read(D/'safety.json').items():
   assert v['legacy']==8 and v['contact']['penetrations']==v['contact']['ungrounded']==0
   if v['result']:
    f=v['result'];assert f['stationary']==31 and f['delta']==f['next']==f['stopped']==0 and f['noBoard']
   if key=='trip':assert v['end']['phase']=='docked' and not v['end']['door'] and v['end']['deck'] and v['end']['motions'].count('docked')==2
   print('verified',key,v['ticks'])
 if (D/'build.json').exists():
  b=read(D/'build.json');assert b['patch']==sha(D/'motion-on-69.patch') and b['sourceCount']==850 and b['sameFixed']==70
  assert b['strictSHA']==read(D/'types.json')['typed'] and b['forwardAndInverse'] and b['on83'] and not b['on72']
if __name__=='__main__':
 if len(sys.argv)>1:export(Path(sys.argv[1]))
 verify()

