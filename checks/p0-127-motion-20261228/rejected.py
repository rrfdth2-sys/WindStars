"""Keep rejected data out of the timed comparisons, including partial traces.
The floating point example is a reproducer, not a measured initial stamp."""
from pathlib import Path
import sys,json,math
from verify import j,digest,sha
from web_export import verify,BASE,KONLY,CAND,COST,compare_shots
from grid import origin
assert __debug__
def simulate(stamp):
 acc=0.;dt=1/60
 for n in range(1814):
  before=stamp
  stamp+=100 if n else 0
  elapsed=stamp-before if n else 100
  acc+=min(.1,elapsed/1000)
  steps=0
  while acc>=dt:
   steps+=1
   acc-=dt
  if steps!=6:return [n,elapsed,steps]
def desktop(d):
 from grid import stabilize
 import field
 raw=(d/'frames.jsonl').read_bytes();rows=list(map(json.loads,raw.splitlines()))
 h=j(d/'report.json')
 assert h['mode']=='field'and h['status']=='HOLD'and h['count']==len(rows)==132 and h['errors']==0 and h['web']==BASE
 assert h['observer']==sha((d/'field.mjs').read_bytes())==sha(field.source().encode())
 assert h['env']['viewport']==[1912,948,1]and not h['env']['touch']
 assert all(t[3]for t in h['touches'])and sum(t[1]=='pointermove'and t[4]==2 for t in h['touches'])==30
 assert all(v['fixed']==v['solves']==6 and v['n']==12+6*i and not v['fallback']and v['quality']==2 and not v['auto']and v['hp']==100 for i,v in enumerate(rows[:131]))
 assert rows[-1]['n']==797 and rows[-1]['fixed']==rows[-1]['solves']==5
 assert simulate(117900.3)[0::2]==[132,5]and simulate(117900)is None
 return dict(status='REJECTED_NO_TIMING',web=h['web'],record=sha(raw),observer=h['observer'],validThrough=rows[-2]['n'],rejectedFrame=132,n=797,solves=5,
  arithmeticExample=dict(note='Hypothetical 117900.3 ms origin. Original fraction unknown.',original=simulate(117900.3),rounded=simulate(117900),roundedObserver=sha(stabilize(field.source()).encode())))
def run(dest,a,b,fieldDir,kf):
 p,l,x=verify(a,BASE)
 h=j(b/'report.json');raw=(b/'frames.jsonl').read_bytes();y=list(map(json.loads,raw.splitlines()))
 assert l['status']=='CAPTURED'and h['status']=='HOLD'and h['web']==KONLY and h['errors']==0 and l['mode']==h['mode']=='full'
 for k in ['fixed','env','seen','checkpoint','browser','observer']:assert l[k]==h[k]
 assert l['touches'][:3]==h['touches']
 assert len(y)==117 and y[-1]['n']==707 and y[-1]['solves']==y[-1]['fixed']==5
 for v,q in zip(x[:116],y[:116],strict=True):
  assert v['n']==q['n'] and v['fixed']==q['solves']==q['fixed']==6
  assert v['body'][0]-q['body'][0]==2162
  assert {k:r for k,r in q.items()if k not in COST}=={k:r for k,r in v.items()if k not in COST}
 photos=compare_shots((h,b),(l,a))
 assert len(photos)==5 and all(not q['webGL']['changed']for q in photos.values())
 examples={str(i):simulate(119400+i/10) for i in range(10)}
 assert [i for i,r in examples.items()if r is not None]==['3','8']
 assert all(simulate(round(119400+i/10))is None for i in range(10))
 assert examples['3'][0::2]==[117,5]
 info=dict(status='REJECTED_NO_TIMING',reason='Required 6 ticks and 6 solves per controlled frame.',web=h['web'],record=sha(raw),observer=h['observer'],baseline=p['rawHash'],comparisonThrough=702,framesChecked=116,rejectedFrame=y[-1]['frame'],n=y[-1]['n'],solves=y[-1]['solves'],
   captures={k:{f:q[f]for f in ['webGL','screen','n']}for k,q in photos.items()},
   arithmeticExample=dict(note='Hypothetical 119400.3ms origin with 100ms increments, original initial rAF fraction not logged. Null = all 1813 frames advance six steps.',original=examples['3'],rounded=simulate(round(119400.3)),roundedObserver=sha(origin().encode())))
 info["desktop"]=desktop(fieldDir)
 trial=j(kf/'report.json');raw2=(kf/'frames.jsonl').read_bytes();z=list(map(json.loads,raw2.splitlines()))
 assert trial['web']==CAND and trial['status']=='HOLD' and not trial['errors']and len(z)==103
 assert trial['mode']=='full' and trial['observer']==h['observer']
 assert z[-1]['n']==623 and z[-1]['fixed']==z[-1]['solves']==5
 assert all(p['fixed']==p['solves']==6 and q['body'][0]-p['body'][0]==4877 and
            all(p[k]==q[k] for k in q if k not in COST)for p,q in zip(z[:102],x[:102],strict=True))
 q=compare_shots((trial,kf),(l,a))
 assert len(q)==5 and all(not e['webGL']['changed']for e in q.values())
 assert simulate(120800.3)[0::2]==[103,5]and simulate(120800)is None
 info['forge']=dict(status='REJECTED_NO_TIMING',web=trial['web'],record=sha(raw2),observer=trial['observer'],validThrough=z[-2]['n'],
  rejectedFrame=103,n=623,solves=5,captures={k:{f:v[f]for f in ['webGL','screen','n']}for k,v in q.items()},
  arithmeticExample=dict(note='Hypothetical 120800.3 ms origin. Original fraction unknown.',original=simulate(120800.3),rounded=simulate(120800)))
 dest.write_text(json.dumps(info,indent=1)+'\n')
if __name__=='__main__':run(*map(Path,sys.argv[1:]))
