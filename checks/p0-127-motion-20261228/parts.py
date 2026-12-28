"""Break down a single controlled full ascent by observed, end-of-frame roles.
All counters include capture frames. All timing distributions exclude them."""
from pathlib import Path
import sys,math,json,collections
from verify import j,sha,digest
from web_export import profile
assert __debug__
def role(v):
 t=v['tide'];n=v['n'];p=v['phase']
 if n<=150:return 'ready'
 if t['calling']:
  b=t['block']
  if b=='lift':
   return 'rising'if abs(v['lift']['dy'])>1e-9 else 'lift-still'
  if b=='upper':
   return 'upper-near' if math.dist(v['xyz'],[t['position'][k]for k in 'xyz'])<=8 else 'upper-far'
  return b
 if n<=10530:return 'high'
 if p=='ride':return 'rider'
 if p=='walk':return 'off'
 return p
def read(d,summary):
 f=d/'frames.jsonl';raw=f.read_bytes();assert sha(raw)==summary['rawHash']
 rows=list(map(json.loads,raw.splitlines()))
 assert [s['n'] for s in rows]==list(range(12,10885,6))
 grouped=collections.defaultdict(list)
 for prev,v in zip(rows,rows[1:]):
  if v['n']<48:continue
  assert v['solves']==6 and v['fixed']==6 and v['quality']==2
  diff=[v[k]-prev[k]for k in ('full','queries','shape')]
  local=[b-a for a,b in zip(prev['local'],v['local'],strict=True)]
  assert diff[0]==local[0]+local[1] and min(diff+local)>=0
  grouped[role(v)].append([v['n'],v['tag'],*diff,*local,v['cpu'][0],v['ms'][1],v['ms'][3]])
 assert sum(len(g)for g in grouped.values())==1807
 assert [sum(r[i]for g in grouped.values()for r in g)for i in [2,3,4]]==summary['windowDelta']
 return grouped
def summarize(vs):
 q=[v for v in vs if not v[1]]
 counts=[sum(col)for col in list(zip(*vs))[2:9]]
 return dict(bounds=[vs[0][0],vs[-1][0]],frames=len(vs),timed=len(q),steps=len(vs)*6,counts=counts,buildsPerStep=round(counts[0]/(len(vs)*6),4),
   rendererThread=profile(x[9]for x in q)if q else None,sim=profile(x[10]for x in q)if q else None,render=profile(x[11]for x in q)if q else None)
def export(dest,report,a,b):
 p=j(report);assert p['mode']=='full'and p['base']['state']==p['candidate']['state']
 left,right=[read(d,p[label])for d,label in ((a,'base'),(b,'candidate'))]
 assert list(left)==list(right)
 out={};savings=0
 for name,rows in left.items():
  test=right[name]
  assert [x[:2]for x in rows]==[x[:2]for x in test]
  l,h=map(summarize,[rows,test])
  delta=l['counts'][0]-h['counts'][0];savings+=delta
  pairs=[(x,y)for x,y in zip(rows,test,strict=True)if not x[1]]
  print(name,l['frames'],l['counts'][:2],h['counts'][:2],'saved',delta)
  out[name]=dict(base=l,candidate=h,savedBuilds=delta,lowerCPUFrames=sum(x[9]>y[9]for x,y in pairs),
    lowerWallSimFrames=sum(x[10]>y[10]for x,y in pairs))
 assert savings==p['base']['windowDelta'][0]-p['candidate']['windowDelta'][0]
 dest.write_text(json.dumps(dict(source=sha(report.read_bytes()),note='Window 48..10884. Assign each six-step batch by the observed final role. Upper near uses a 3D distance of at most 8 m. Counters include photo frames. Timing omits them. Nearest-rank P50, P95, mean in ms. Counts = full, scene, train, step, explicit, demand, deferred.',savedBuilds=savings,groups=out),indent=1)+'\n')
if __name__=='__main__':export(*map(Path,sys.argv[1:]))
