"""Validate the published counts and recompute fixed-step percentiles without game data."""
from pathlib import Path
import csv,hashlib,json,math
if not __debug__:raise SystemExit('assertions required')
p=Path(__file__).resolve().parent
def load(n):return json.loads((p/n).read_bytes())
def table(n):return list(csv.DictReader((p/n).read_text().splitlines()))
def expect(v):
 a=sorted(v);n=len(a)
 return dict(n=n,total=round(sum(v),4),mean=round(sum(v)/n,4),p50=a[math.ceil(.50*n)-1],p95=a[math.ceil(.95*n)-1],peak=a[-1])
z=load('comparison.json');r=load('census.json');data=table('clock.csv')
states=r['snapshots']
assert len(states)==11 and r['issued']==110 and int(r['maskWrites'])==2*sum(int(n)*c for n,c in r['maskMembers'].items())
for lab,k in [('meadow',0),('cave',5),('return',-1)]:
 d=states[k]
 for name in ['roles','owners','regions']:
  rows=table(name+'.csv')
  for suffix,expected in [('registered',d['registered']),('solverOn',d['solverEnabled']),('masked',d['masked']),('otherOff',5),('sleepingForge',7784-d['active']),('pairIncidence',d['potential']*2),('solverIncidence',d['withSolverRows']*2)]:
   assert sum(int(x[lab+'_'+suffix])for x in rows)==expected
  for x in rows:assert int(x[lab+'_registered'])==sum(int(x[lab+'_'+s])for s in ('solverOn','masked','otherOff','sleepingForge'))
for mode in ('A1','B','A2'):
 item=z['modes'][mode]
 for k in ('steps','callbacks','solves'):
  allrows=[x for x in data if x['mode']==mode and x['window']==k]
  for region in ('meadow','cave','regular','land','all'):
   def selected(label):
    if region=='all':return True
    if region=='land':return label.endswith('-arrival')
    return label.startswith(('meadow-','cave-')if region=='regular'else region+'-')and not label.endswith(('-travel','-arrival'))
   subset=[x for x in allrows if selected(x['frame'])]
   for unit in ('cpu','wall'):
    assert expect([float(row[unit+'Ms'])for row in subset])==item['stats'][k][region][unit]
 a=item['proof']
 assert a['otherHash']==z['modes']['A1']['proof']['otherHash'] and a['others']==19360
 assert a['renderHash']==z['modes']['A1']['proof']['renderHash']and a['instances']==2313
 assert item['observation']==z['modes']['A1']['observation']
 assert a['altered']==(14 if mode=='B'else 276)
assert z['pin']['patch']==hashlib.sha256((p/'straight.patch').read_bytes()).hexdigest()
a,b,c=[[x for x in table('frames.csv')if x['mode']==mode]for mode in ('A1','B','A2')]
assert len(a)==len(b)==len(c)==18
for f,g,h in zip(a,b,c):
 for k in f:
  if k=='mode':continue
  assert f[k]==h[k]
  if k in ('between','registered','solverOn'):assert int(f[k])-int(g[k])==262
  else:assert f[k]==g[k]
stop=load('station.json');samples=table('station-clock.csv')
assert len(samples)==len(table('station-states.csv'))==260 and stop['end']==1221
for i,m in enumerate(('a','b')):
 for unit,col in [('cpu','CpuUs'),('wall','WallUs')]:
  assert expect([int(x[m+col])/1000 for x in samples])==stop['runs'][i][unit]
g=load('guarded.json')
assert g['preserved'] and not g['diagnostics'] and not any(g['planGuard'].values())
rows=table('approach.csv')
valid=[v for v in rows if v['kind']in ('along','sweep') and v['startsInsideA']==v['startsInsideB']=='0']
assert len(valid)==42 and sum(int(v['steps'])for v in valid)==6636
assert sum(int(v['standGateA'])for v in valid)==36
assert sum(int(v['intersectsA'])for v in valid)==sum(int(v['intersectsB'])for v in valid)==1
assert all(float(v['peakDeltaM'])==0 and v['changedGround']==v['changedWall']=='0'for v in valid)
assert all(v['standGateA']==v['standGateB']=='0'for v in rows if v['startsInsideA']=='1')
assert all(r['matching']for r in load('isolated.json'))
print('CHECKED 11 solve rosters / 3 x 110 solves / 42 clear controller paths / 2 x 1221 station steps')
