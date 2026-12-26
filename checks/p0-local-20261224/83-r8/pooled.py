"""Recompute the pooled metrics in the table, with nearest-rank P95."""
import csv,math
from pathlib import Path
p=Path(__file__).with_name('native.csv')
rows=list(csv.DictReader(p.open()))
assert len(rows)==4*1932
for tag,start,end in [('short',717,860),('empty',717,1346),('seated',1675,1866),('stop',1903,1932),('all',1,1932)]:
 for arm in 'AB':
  part=[r for r in rows if r['arm'][0]==arm and start<=int(r['tick'])<=end]
  n=len(part)
  assert n==2*(end-start+1)
  stats=[]
  for key in ['worldQueries','fullTrees','simUs','cpuUs','solveUs']:
   a=sorted(int(r[key]) for r in part)
   if key.endswith('Us'):stats.append((round(sum(a)/n/1000,3),a[math.ceil(.95*n)-1]/1000))
   else:stats.append((sum(a)//2,round(sum(a)/n,3)))
  print(tag,arm,n//2,*stats)
