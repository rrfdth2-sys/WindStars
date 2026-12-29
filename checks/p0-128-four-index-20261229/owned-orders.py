"""Check both orders and pool actual fixed ticks, excluding the 48-tick settle for percentiles."""
from pathlib import Path
import json,statistics,math,sys,hashlib
assert __debug__
def pair(v):return [round(statistics.median(v),3), round(sorted(v)[math.ceil(.95*len(v))-1],3)]
def report(rows):
 summary={name:pair([x[i]*scale for x in rows])for name,i,scale in [
     ('tickMs',3,1),('threadMs',2,.001),('indexMs',7,1),('indexThreadMs',6,.001),('solverMs',5,1),('solverThreadMs',4,.001)]}
 summary['meanThreadMs']=round(statistics.mean(r[2]for r in rows)/1000,3)
 summary['meanIndexThreadMs']=round(statistics.mean(r[6]for r in rows)/1000,3)
 return summary
def clean(m):return {k:v for k,v in m.items() if k not in ('resident','full')}
def one(root,dirs):
 assert len(dirs)==4 and len(set((root/name).resolve() for name in dirs))==4
 pool={'A':[],'B':[]}
 runs=[]
 for label,path in zip('ABBA',dirs):
  f=root/path/'samples.json';q=json.loads(f.read_bytes())
  assert q['n']==120 and len(q['measurements'])==120
  if not runs:reference=q
  assert reference['course']==q['course']=='790155b47de950ef5ffff67c91adb454a3af4c2f667a1651ce7f4a1654a803c6'
  assert q['actions']==reference['actions'] and [clean(x) for x in q['marks']]==[clean(x)for x in reference['marks']]
  assert q['sealed']['active']==106 and q['sealed']['total']==7784 and q['sealed']['buffers']==[True,True]and not q['sealed']['fallback']
  for x,y in zip(q['measurements'],reference['measurements']):
   assert x[:2]==y[:2] and x[11]==y[11] and x[10]-y[10]==int(label=="B" and x[0]==49) and x[13:]==y[13:] and x[13:15]==[19640,106]
  rows=q['measurements'][48:];pool[label]+=rows
  full=sum(x[12]for x in rows);native=sum(x[10]for x in rows)
  if label=='A':
   assert full==native and q.get('fore',{}).get('limitedBuilds',0)==0
  else:
   assert not q['fore']['limited']and q['fore']['limitedBuilds']==native-full>0
  assert native==(144 if label=='A'else 145) and len(rows)==72
  if label=='B':
   assert q['fore']['limitedBuilds']==72 and q['fore']['forced']==0
   assert q['fore']['byRole']==dict(standing=72,turnout=1728,clearance=72,port=576,bearing=288,link=144)
  entry=dict(arm=label,reads=q.get('fore',{}).get('byRole'),trace=hashlib.sha256(f.read_bytes()).hexdigest(),steps=q['n'],course=q['course'],
   wallSec=round(q['elapsed']/1000,5),simSec=q['simSeconds'],simPerWall=round(q['simSeconds']*1000/q['elapsed'],5),
   peakRSSMiB=round(q['highWaterKiB']/1024,2),enabled=q['marks'][0]['enabled'],total=q['marks'][0]['total'],
   observedSteps=len(rows),full=full,partial=native-full,actualUpdates=native,queries=sum(x[11]for x in rows),
   forced=q.get('fore',{}).get('forced',0),ms=report(rows))
  assert all(e['trace']!=entry['trace'] for e in runs)
  runs.append(entry)
 return dict(order='ABBA',method='Independent fresh native processes on CPU 8. Whole wall and RSS include observations. Wall excludes loading. Quantiles use the 72 post-call steps per arm per process. No FPS.',runs=runs,pooled={k:report(v) for k,v in pool.items()})
if __name__=='__main__':
 assert len(sys.argv)==6
 print(json.dumps(one(Path(sys.argv[1]),sys.argv[2:]),indent=2))
