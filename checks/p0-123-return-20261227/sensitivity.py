"""Delete each matched half-second in turn. Descriptive stability, not confidence limits."""
import statistics as stats,json
from verify import load,run,window,validate,reduction
assert __debug__
def compare(a,b):
 f=validate(load(a));g=validate(load(b))
 assert [r[3:10] for r in f]==[r[3:10]for r in g]
 rows=[]
 for k in range(308):
  p=f[:k]+f[k+30:];q=g[:k]+g[k+30:]
  assert len(p)==len(q)==307
  rows.append(reduction(window(p),window(q)))
 ranges={key:[min(r[key] for r in rows),max(r[key]for r in rows)] for key in rows[0]}
 paired={}
 for j,tag in enumerate(['stepWall','stepCPU','solveWall']):
  delta=[u[j]-v[j]for u,v in zip(f,g,strict=True)]
  paired[tag]=dict(lower=sum(v>0 for v in delta),equal=delta.count(0),medianSavingMs=stats.median(delta)/1000)
 assert ranges['indexCPUmean'][0]>0
 return dict(rangesPct=ranges,paired=paired)
if __name__=='__main__':
 run([load(k)for k in ['A3','B3','B4','A4']])
 print(json.dumps(dict(method='All 308 matched deletions of 30 consecutive steps per pair. Ranges are descriptive only. Positive denotes lower cost in B. Paired counts use all 337 steps.',AB=compare('A3','B3'),BA=compare('A4','B4')),indent=2))
