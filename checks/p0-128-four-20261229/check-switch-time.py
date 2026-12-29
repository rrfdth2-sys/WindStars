"""Nested time attribution only. Not suitable for the performance comparison."""
from score import *
def check(root,arm='E',short='nE-tide1'):
 def get(d):
  path=root/d/'samples.json'
  t=json.loads(path.read_bytes());t['sha']=filehash(path)
  return t
 r=get('loop'+arm);b=get(short);z=r['measurements'];p=r['loops'];names=r['stages']
 assert names==['indexOn','indexOff','solverOff','solverOn']
 assert r['n']==len(z)==len(p)==312 and b['n']==576
 assert r['actions']==[[48,'call']]==b['actions'][:1]and [x['n']for x in r['marks']]==[48,72,312]
 for a,t in zip(r['marks'],b['marks']):
  assert {k:v for k,v in a.items()if k!='resident'}=={k:v for k,v in t.items()if k!='resident'}
 for x,y,l in zip(z,b['measurements'],p):
  assert x[:2]==y[:2] and x[10:]==y[10:]
  assert [i[0] for i in l]==[x[10],x[10],1,1] and x[10]==x[12]
  assert all(j[1]>=0 and j[2]>=0 for j in l)
 def section(lo,hi):
  ticks=z[lo:hi];timers=p[lo:hi]
  def line(ms,us):
   return dict(wallMedianP95Ms=pair(ms),wallMeanMs=mean(ms),cpuMeanMs=round(sum(us)/len(us)/1000,5))
  def loops(idx):
   return line([sum(r[i][1] for i in idx)for r in timers],[sum(r[i][2]for i in idx)for r in timers])
  total=sum(row[3]for row in ticks)
  ratio=lambda idx:round(100*sum(sum(j[i][1]for i in idx)for j in timers)/total,5)
  summary=lambda c:line([row[c+1] for row in ticks],[row[c]for row in ticks])
  return dict(steps=len(ticks),indexes=sum(row[10]for row in ticks),queries=sum(row[11]for row in ticks),
    perSide={name:loops([i])for i,name in enumerate(names)},bothIndex=loops([0,1]),bothSolver=loops([2,3]),allFour=loops(range(4)),
    wallSharePct=dict(index=ratio([0,1]),solver=ratio([2,3]),together=ratio(range(4))),
    rawIndexInside=summary(6),rawSolveInside=summary(4),wholeTick=summary(2))
 return dict(method=f'Private timers bracket complete loops in the native {arm} host via Vite. All calls unchanged. Same tick counters and three marks as uninstrumented {arm}{short[-1]}. Includes instrumentation, sampling jitter and external load. Wall shares based on sums, CPU as thread means only. No speedup or FPS inferred.',
  privateTraceHash=r['sha'],referenceHash=b['sha'],allSteps=r['n'],measurement='Each row sums each category per tick before calculating statistics.',
  afterCall=section(48,312),afterCallFirst24=section(48,72),approach=section(72,312))
if __name__=='__main__':print(json.dumps(check(Path(sys.argv[1])),indent=2))
