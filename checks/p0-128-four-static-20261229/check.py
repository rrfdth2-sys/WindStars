"""Check the public tables or export them from matched native replay receipts."""
from pathlib import Path
from owners import columns,digest,read
from collections import Counter
import sys,hashlib,json,math,csv,statistics as st
d=Path(__file__).resolve().parent
labels=['A1','B1','B2','A2']
metrics=['fixed','solver','regions','guard','coverage','build']
def csvRows(name):
 with(d/name).open()as f:return list(csv.DictReader(f))
def pair(v):return [round(st.median(v)/1000,4),round(sorted(v)[math.ceil(.95*len(v))-1]/1000,4)]
def sha(t):return hashlib.sha256(json.dumps(t,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def totals():
 source=csvRows('owners.csv');roles=csvRows('roles.csv')
 def fields(a):return [sum(int(x[k])for x in a)for k in columns]
 assert len(source)==79 and len(roles)==96
 assert fields(source)==[19636,19618,11935,11953,8206,6143,5810]
 assert fields(roles)==[6439,6439,6439,6439,6439,5114,1325]
 assert fields([x for x in source if x['owner']=='m02-return-unified-closed.ts'])==fields(roles)
 assert fields([x for x in roles if x['access']=='fixed'])==[4871,4871,4871,4871,4871,3910,961]
 rows=[{k:(v if k=='arm'else int(v))for k,v in r.items()}for r in csvRows('timings.csv')]
 assert [x['arm']for x in rows]==[s for s in labels for _ in range(72)]
 report={}
 for arm in labels+['A','B']:
  v=[x for x in rows if x['arm'].startswith(arm)]
  assert [x['n']for x in v]==list(range(25,97))*(len(v)//72)
  asleep=3910 if arm.startswith('B')else 0
  for x in v:
   assert x['queries']==122 and x['builds'] in (0,1)and x['sleeping']==asleep
   assert x['maskWrites']==2*(6143-asleep)and x['residentWrites']==2*x['builds']*asleep
   assert x['total'] in (19630,19636) and x['masked']==6143
  count=len(v)//72;assert sum(x['builds']for x in v)==15*count
  detail={k:pair([x[k]for x in v if k!='build'or x['builds']])for k in ['thread']+metrics}
  report[arm]=dict(ticks=len(v),ms=detail,meanThreadMs=round(st.mean(x['thread']for x in v)/1000,4),
    queries=sum(x['queries']for x in v),builds=sum(x['builds']for x in v),temporaryWrites=sum(x['maskWrites']for x in v),
    staticWrites=sum(x['residentWrites']for x in v),allRegionWrites=sum(x['maskWrites']+x['residentWrites']for x in v))
  if len(arm)==1:
   for key,bit in [('withIndex',1),('noIndex',0)]:
    r=[x for x in v if x['builds']==bit]
    report[arm][key]=dict(n=len(r),fixed=pair([x['fixed']for x in r]),meanThreadMs=round(st.mean(x['thread']for x in r)/1000,4))
 return report
def export(root):
 controls=read(root/'ref/safety.json');diag=read(root/'test2/safety.json')
 assert controls['observations']==diag['observations']
 a=diag['observations'];events=diag['evidence']
 assert a['n']==a['solves']==224 and a['steps']==226 and a['seams']==29 and a['wheels']==4
 assert a['grounded']==50 and a['firstBin']!=a['lastBin']and a['boarded']and a['disembarked']and a['lateObstacle']
 assert events[0]['paused']==3910 and events[-1]['paused']==0 and events[-1]['active']==7784
 assert events[-1]['fallback']=='createRigidBody' and events[-2]['paused']>0
 assert all(not e['fallback'] for e in events[:-1])
 receipts=[];raw=[];baseline=read(root/'A1/source.json')
 for arm in labels:
  f=root/arm/'source.json';session=read(f)
  asleep=3910 if arm.startswith('B')else 0
  for k in ['states','calls','carriers']:assert session[k]==baseline[k],(arm,k)
  marks=session['marks'];states=session['states'];ticks=session['ticks']
  assert len(ticks)==len(states)==96 and len(session['frames'])==16
  assert [m['n']for m in marks]==[0,24,96]
  for m,z in zip(marks,baseline['marks'],strict=True):
   assert m['solves']==m['n']==m['steps']==m['controllers']==m['restored']
   assert m['active']==106 and m['owned']==7784 and m['protected']==[True,True]and m['changes']==0
   assert m['enabled']==z['enabled']-(asleep if m['n']else 0)
   assert {**m,'enabled':z['enabled']}==z
  assert marks[2]['queries']-marks[1]['queries']==9240 and marks[2]['builds']-marks[1]['builds']==15
  def counts(t):return {k:(v[:1]+v[2:]if type(v)==list else v)for k,v in t['stages'].items()if k!='maskWrites'}
  for key in ['ticks','frames']:
   for t,z in zip(session[key],baseline[key],strict=True):
    assert t['n']==z['n']and counts(t)==counts(z)and all(t[k]==z[k]for k in ['total','masked','forge'])
  for frame in session['frames'][4:]:assert frame['stages']['presentation'][2:]==[38,0]
  def writes(v):return (v['sleep']or {}).get('writes',0)
  for i,t in enumerate(ticks):
   s=t['stages']
   assert t['n']==i+1 and all(s[k][0]==1 for k in ('solver','fixed','worldInner','controller'))
   if i<24:continue
   assert states[i]['ground']and s['vehicleCheck'][0]==5 and s['liftCheck'][0]==2
   assert t['forge']==106
   if asleep:assert t['sleep']['sleeping']==asleep and not t['sleep']['stopped']
   raw.append([arm,i+1,t['total'],t['masked'],(t['sleep']or {}).get('sleeping',0),s['maskWrites'],writes(t)-writes(ticks[i-1]),
      *s['fixed'][2:],t['thread'],*[round(s.get(k,[0,0])[1]*1000)for k in metrics]])
  a=states[23]['p'];b=states[-1]['p']
  assert math.floor(a[2]/16)==7 and math.floor(b[2]/16)==6
  receipts.append(dict(arm=arm,sha256=digest(f),stateSha256=sha(states),simSeconds=96/60,elapsedSeconds=round(session['elapsed']/1000,6),
    simPerWall=round(1600/session['elapsed'],5),peakMiB=round(session['peakMiB'],2),distanceXZ=round(math.hypot(a[0]-b[0],a[2]-b[2]),5),
    enabledOriginal=[m['enabled']for m in marks],additional=[m['unseen']for m in marks]))
 with(d/'timings.csv').open('w')as f:
  w=csv.writer(f,lineterminator='\n')
  w.writerow(['arm','n','total','masked','sleeping','maskWrites','residentWrites','queries','builds','thread']+metrics);w.writerows(raw)
 return dict(method='Native fixed steps. CSV times in us. Median and nearest rank P95 in ms. Build latency only on build steps. No GPU or FPS.',
  censusSha256=digest(root/'map/census.json'),controlSha256=digest(root/'ref/safety.json'),trialSha256=digest(root/'test2/safety.json'),
  receipts=receipts,stats=totals(),matchedSafety=diag)
if __name__=='__main__':
 assert __debug__
 target=d/'summary.json'
 if len(sys.argv)>1:
  m=export(Path(sys.argv[1]));target.write_text(json.dumps(m,indent=2)+'\n')
 else:
  m=read(target);assert totals()==m['stats']
 assert len({x['stateSha256']for x in m['receipts']})==1
 assert all(abs(x['simSeconds']/x['elapsedSeconds']-x['simPerWall'])<.000006 for x in m['receipts'])
 for tag,x in m['stats'].items():print(tag,x['ms']['fixed'],x['ms']['solver'],x['meanThreadMs'],x['allRegionWrites'])
