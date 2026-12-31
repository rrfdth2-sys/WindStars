"""Run with a private trial directory to export. No arguments checks the published CSV and raw rows."""
import json,hashlib,sys,math,csv,statistics
from pathlib import Path
from collections import Counter
assert __debug__
here=Path(__file__).resolve().parent
def dump(x):return json.dumps(x,ensure_ascii=False,separators=(',',':'))+'\n'
def csvread(f):
 with (here/f).open()as h:return list(csv.DictReader(h))
def check(f,t):
 dst=here/f
 if dst.exists():assert dst.read_text()==t,f
 else:
  assert len(sys.argv)>1
  with dst.open('x')as h:h.write(t)
if len(sys.argv)>1:
 H=Path(sys.argv[1]);a=[]
 for name in ['A1','B','A2']:
  q=(H/(name+'.json')).read_bytes()
  data=json.loads(q);data['privateSHA']=hashlib.sha256(q).hexdigest()
  data['columns']=data['columns'].replace(' x y z ',' ')
  for r in data['rows']:del r[10:13]
  del data['jump']['xyz']
  a.append(data)
 check('raw-aba.json',dump(a))
runs=json.loads((here/'raw-aba.json').read_text())
cat=json.loads((here/'catalog.json').read_text())
assert [d['run'] for d in runs]==['A1','B','A2']
for name in ['owners','roles','uses','strata']:
 data=csvread(name+'.csv')
 for side,frame in [('grass',7),('crystal',44)]:
  t=next(v for v in cat['snapshots']if v['n']==frame)
  for label,key in [('Reg','registered'),('On','enabled'),('Mask','masked'),('Solve','solverEnabled'),('Forge','active')]:
   assert sum(int(row[side+label]) for row in data)==t[key]
  assert all(int(row[side+'On'])-int(row[side+'Mask'])==int(row[side+'Solve'])for row in data)
 for f in 'tested floor noFloor headroom down support dual blockHit block cameraHit camera'.split():
  assert sum(int(row[f])for row in data)==cat['shadow'][f],name
assert sum(int(x['bodies'])for x in csvread('bodies.csv'))==627
f=csvread('containment.csv');assert len(f)==772 and sum(int(x['sameCell']) for x in f)==755
assert all(min(float(x[k]) for k in ['marginXmm','marginYmm','marginZmm','sphereMarginMm'])>.5 for x in f)
assert all(d['original']==runs[0]['original'] and d['original']['pieces']==52211 and d['manifest']==runs[0]['manifest']for d in runs)
def stats(x):
 s=sorted(x)
 return {k:round(v,5)for k,v in dict(total=sum(x),mean=sum(x)/len(x),p50=s[math.ceil(len(s)*.5)-1],p95=s[math.ceil(len(s)*.95)-1],peak=s[-1]).items()}
def callbacks(a):
 return dict(n=len(a),cpu=stats([r[1]/1000 for r in a]),wall=stats([r[2]/1000 for r in a]))
out={}
for d in runs:
 n=d['run'];cut=755 if n=='B' else 0
 assert d['gameplay']==d['stockGameplay'] and d['exact']==cat['state']==d['stockState']
 assert d['assetSet']==cat['assetSet'] and not d['missing'] and d['probes']==1
 assert d['total']==7784-cut and d['solverSteps']==253 and d['masked']==6140
 assert d['jump']['before']==126 and d['jump']['after']==127
 rows=d['rows'];assert len(rows)==44
 for r in rows:
  assert r[7]==(19630 if r[0]==1 else 19636 if r[0]<24 else 19662)-cut
  assert r[11]==1 and r[13:]==[100,0,0,0]
 assert rows[6][6]==106 and rows[-1][6]==201 and rows[-1][3:6]==[253,33565,25]
 assert any(r[12]=='run' or r[12]=='walk' for r in rows[11:17])
 assert any(r[12]=='run' or r[12]=='walk' for r in rows[31:37])
 assert all(rows[j-1][10]for j in [7,20,27,44])
 trace={x[1]:dict(zip(d['fields'],x))for x in d['matches']}
 valid=[r for r in rows if r[0] not in [22,23,24]]
 assert len(trace)==len(valid)==41 and set(trace)=={r[3]for r in valid}
 for r in valid:
  v=trace[r[3]]
  assert v['pins']and v['solverCalls']==v['steps']==6 and v['colliders']==r[7] and v['active']==r[6]
 warm=rows[6:];sample=[r for r in warm if r[0]not in (22,23)]
 q=[trace[r[3]]for r in valid if r[0]>6]
 assert len(q)==35
 delta=d['jump']
 wall=sum(r[2]for r in warm)+delta['wallUs']
 out[n]=dict(total=d['total'],boot=d['boot'],load=[d['load0'],d['load1']],peakKiB=d['peakKiB'],meadow=callbacks(rows[6:21]),
  cave=callbacks(rows[24:]),arrival=callbacks([rows[23]]),jump=delta,measured=callbacks(warm),movingOrIdle=callbacks(sample),
  all=callbacks(rows),withJumpCpuMs=(sum(r[1]for r in warm)+delta['cpuUs'])/1000,withJumpWallMs=wall/1000,
  simulatedS=217/60,callbackPlusJumpAdvance=(217/60)*1e6/wall,
  trace35={k:stats([m[k] for m in q])for k in ['sim','solver','rapier','solverCalls','reads','readMs','queryStep','queryOther','queryStepCalls','queryOtherCalls']})
def diff(f):
 a,b,c=[f(out[k])for k in ('A1','B','A2')]
 return dict(zip(('vsA1pct','vsA2pct','vsMeanApct'),[round((b/z-1)*100,4)for z in [a,c,(a+c)/2]]))
deltas={}
for p in ['measured','meadow','cave','arrival','movingOrIdle','all']:
 for k in ('cpu','wall'):
  for m in ('total','p50','p95'):deltas[p+'-'+k+'-'+m]=diff(lambda x:x[p][k][m])
for k in ['withJumpCpuMs','withJumpWallMs']:deltas[k]=diff(lambda x:x[k])
for k in ['solver','rapier','sim','readMs','queryOther','queryStep']:deltas[k]=diff(lambda x:x['trace35'][k]['total'])
result=dict(decision='HOLD / OFF',run=out,delta=deltas,notes='CPU: thread, callback and meter durations in ms unless labeled. Trace35 excludes warmup, atlas and first landing. Never FPS.')
check('timing.json',json.dumps(result,indent=1)+'\n')
print('verified',deltas['measured-cpu-total'],deltas['withJumpCpuMs'])
