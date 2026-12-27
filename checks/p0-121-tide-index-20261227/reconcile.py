"""Compare an independent source-based call budget with the recorded 63/64 counters.
The model does not reconstruct a missing stack. It reports unmatched deltas explicitly.
"""
import json,sys,math,gzip,hashlib,collections
from pathlib import Path
if not __debug__:raise RuntimeError('run without -O')
base=Path(__file__).resolve().parent
load=lambda f:json.loads(f.read_bytes())
sha=lambda raw:hashlib.sha256(raw).hexdigest()
phase=load(base/'phases.json');geo=load(base/'geometry.json')
d,a=map(Path,sys.argv[1:])
lines=b''.join(p.read_bytes() for p in sorted(d.glob('steps-*.local.jsonl')))
assert sha(lines)==phase['native']['raw']
steps=[None]+[json.loads(z) for z in lines.splitlines()]
t=[None]+[x['tide'] for x in steps[1:]]
assert len(t)==10450
changes=collections.Counter(x['n'] for x in geo['changes'])
st=load(base/'rig.json')['trials'][0]['stages']
for row,nxt in zip(st,st[1:]+[[3130]]):
 for i in range(row[0],nxt[0]):
  l=t[2114+i]['l']
  assert row[1:]==[l['phase'],l['gate'],l['closed'],l['pins'],l['boltsClear'],l['clamped'],l['free'],l['permit'],bool(l['dy'])],i
# Trigger counts on the common click-relative path. Mechanical writes use the actual
# zero-dy transitions and actual door/pin motion, independently checked above.
def dispatch(n,native=False):
 x=t[n];y=t[n-1];c=x['call'];l=x['l']
 assert c['age']==n-48
 q=collections.Counter()
 if l['dy']:q['liftTravel']+=1
 elif l['phase'] in ('securing','landing'):q['liftGatePin']+=1
 else:q['liftStill']+=1
 if c['position']!=y['call']['position']:
  assert (x['train'][0]!=y['train'][0])!=bool(l['dy'])
  q['shellVertical' if l['dy'] else 'shellRail']+=1
 if changes[n]:q['terrain']+=changes[n]
 if x['z']['stage'] in ('move','lock'):q['wideTurnout']+=1
 elif native:
  # 63 observes immediately after each solve, even with a stationary capsule.
  # Readout is prior to the observer. The previous wide step left no pending tree.
  if y['z']['stage'] not in ('move','lock'):q['postSolveRead']+=1
 else:
  # 64 does not perform the extra 4.9 m roof ray. A fresh tree from the
  # previous wide solve or pin read needs no additional stand refresh.
  if y['z']['stage'] not in ('move','lock'):q['standOrClick']+=1
 if x['z']['stage']==y['z']['stage']=='unlock':q['pinBoundary']+=1
 return q
def check(rows):
 errors=[];total=collections.Counter();groups=[];path=[];g=None
 for n,k,observed,calc in rows:
  if k!=g:
   groups.append(dict(phase=k,first=n,last=n,samples=0,actual=0,model=collections.Counter(),unresolved=0));g=k
  r=groups[-1];r['last']=n;r['samples']+=1;r['actual']+=observed;r['model'].update(calc)
  residual=observed-calc.total()
  if residual:errors.append([n,residual]);r['unresolved']+=residual
  total.update(calc);path.append([n,observed,dict(calc)])
 return dict(samples=len(path),observed=sum(x[1] for x in path),modeled=total.total(),totals=total,groups=groups,residuals=errors,
  digest=sha(json.dumps(path,sort_keys=True,separators=(',',':')).encode()))
def native():
 for n in range(2,len(t)):
  x=t[n];r=collections.Counter()
  if 49<=n<=10319:
   r=dispatch(n,True);k=x['call']['block']
   if n==49:r['refusedAndPlug']+=4
  else:
   r['postSolveRead']+=1
   k=x['phase'] or 'start'
   if n==7:r['initialDraw']+=3
   if n==10332:r['boardDisable']+=1
   if n==10401:r['release']+=1
   if x['phase']==t[n-1]['phase']=='ride':
    assert x['query']-t[n-1]['query']==5
    r['liftStill']+=1;r['terrainSeated']+=2
  yield n,k,steps[n]['fullIndexes']-steps[n-1]['fullIndexes'],r
def web(lane):
 p=a/lane;raw=b''.join(gzip.decompress(f.read_bytes()) for f in sorted(p.glob('frames-*.jsonl.gz')))
 assert sha(raw)==phase[lane]['raw']
 rows=list(map(json.loads,raw.splitlines()))
 taps={x[2]:x[0] for x in load(p/'run.json')['touches'] if x[1]=='click'}
 call=taps['call'];end=call+rows[-1]['tide']['age'];entered=taps.get('board',10**8);exit=taps.get('exit',10**8)
 stop=taps.get('stop-tide',10**8)
 assert call%6==0 and end<=exit
 for prev,b in zip(rows,rows[1:]):
  n=b['n'];age=b['tide']['age'];r=collections.Counter()
  if n<=call:
   k='wait'
   if n>6 and (n-6)%60==0:r['idlePeriodic']+=1
  elif prev['n']<end:
   assert age==min(n,end)-call
   k=b['tide']['block']
   if k=='lift':k+='/'+b['lift']['phase']
   j=48+age
   if n<=stop:
    assert abs(t[j]['train'][0]-b['stock'][1])<1e-8
    assert t[j]['call']['position']==b['tide']['position']
    assert abs(t[j]['l']['y']-b['lift']['y'])<1e-8
   for u in range(prev['n']+1,min(n,end)+1):
    r.update(dispatch(48+u-call))
   if n>=end and lane=='estop':
    # 64 emergency retains the last moving dy in its fault snapshot.
    r['terrainRelease']+=1
  elif n<=entered:
   k='waitAfter'
   if (n-math.ceil(end/6)*6)%60==0:r['idlePeriodic']+=1
  elif n<=exit:
   count=max(0,n-max(prev['n'],entered+math.ceil(.52*60)))
   assert b['queries']-prev['queries']==5*count
   k='ride' if count else 'board'
   if prev['n']==entered:r['boardDisable']+=1
   if count:r['liftStill']+=count;r['terrainSeated']+=count*2
  else:
   release=exit+math.ceil(.52*60)
   k='exit' if n<release else 'walk'
   if prev['n']<release<=n:
    # Disabled passenger has moved since boarding. First stationFoot query
    # intersects the unsynchronized passenger envelope, prior to re-enabling.
    v=load(base/'exit.json')['cases'][0]
    assert not v['observer'] and v['afterFoot'][1]-v['before'][1]==1
    r['stationFoot']+=1;r['release']+=1
   elif n>=release and (n-math.ceil(release/6)*6)%60==0:r['idlePeriodic']+=1
  yield n,k,b['fullIndexes']-prev['fullIndexes'],r
res={'scope':'Offline source accounting, not measured stacks. Delta at each endpoint relative to its previous record. Residuals are observed minus modeled.',
 'liftStepsMatched':3129,'native':check(native()),'positive':check(web('positive')),'estop':check(web('estop'))}
for k in ['native','positive','estop']:assert res[k]['observed']==phase[k]['trees']
print(json.dumps(res,indent=2))
