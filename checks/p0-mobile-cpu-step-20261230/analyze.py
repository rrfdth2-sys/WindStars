"""Recompute the results using the exported data alone. All input durations are microseconds."""
import csv,hashlib,json,sys,math,statistics
from pathlib import Path
assert __debug__
here=Path(__file__).resolve().parent
def read(name):
 return json.loads((here/name).read_bytes())
def rows(name):
 with (here/(name+'.csv')).open() as f:
  return [{k:(v if k in ('phase','run')else int(v))for k,v in r.items()}for r in csv.DictReader(f)]
def digest(d):return hashlib.sha256(json.dumps(d,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def dist(rs,key):
 v=sorted(t[key]for t in rs)
 return [len(v),sum(v),statistics.median(v),v[math.ceil(len(v)*.95)-1],v[-1]]
def metrics(rs,*keys):return {k:dist(rs,k)for k in keys}
def sums(rs,keys):return {k:sum(x[k]for x in rs)for k in keys.split()}
def regular(data):return [x for x in data if x['phase']not in ('warm','menu')]
def split(rs,phase):return [x for x in rs if x['phase']==phase]
def check():
 runs=read('runs.json')
 guard=read('guard.json');owner=read('owner.json');patch=read('patchcheck.json')
 assert guard['source']==patch['original']['studio/forge/p0-playable-guarded.ts']
 assert guard['trial']==patch['candidate']['studio/forge/p0-playable-guarded.ts']
 assert hashlib.sha256((here/'stream.patch').read_bytes()).hexdigest()==patch['diff']
 assert patch['applyExact']and patch['reverseExact']and patch['duplicateRejected']
 assert guard['version']==owner['version']=='0.17.3'
 assert guard['wake']['pins']==[True,True]and guard['wake']['changed']==1
 assert guard['fixture']['compared']==sum(guard['fixture']['counts'].values())==55
 assert guard['replay']['plans']==65 and guard['replay']['addressReads']==792139 and guard['replay']['ownerReads']==26565
 assert owner['modes']==['original','off','on']and owner['restored']==['geometry-epoch']and owner['lateHit']==1.75
 assert len(owner['states'])==15 and all({5,6}<=set(e['selected'])for e in owner['states'])
 assert 'modules 2 diagnostics 0 roots 342' in (here/'type.txt').read_text()
 profile=read('profile.json');inc=profile['inclusive']
 assert inc['keysInAdd']+inc['keysInCollect']==inc['keysInEvaluate']<inc['evaluate']<profile['samples']
 assert runs['menu']['selected']['changed']and runs['menu']['walkMetres']>1
 marks=runs['marks']
 assert [m['step']for m in marks]==[36,144,181,229]
 assert all(m['buffers']==[True,True]and m['ground']and not m['swim']and m['total']==7784 for m in marks)
 assert [m['forge']for m in marks]==[106,106,132,201]
 assert [m['count']for m in marks]==[19636,19636,19662,19662]
 assert [m['layer']for m in marks]==['L0','L0','L-1','L-1']
 arms=runs['runs'];assert list(arms)==['A1','B','A2']
 for k in ('operationHash','actorHash','stateHash'):
  assert len({r[k]for r in arms.values()})==1
 work=rows('steps')
 windows=dict(warm=36,surfaceStill=42,surfaceWalk=48,surfaceRelease=18,menu=1,arrival=36,caveWalk=30,caveRelease=18)
 assert [t['phase']for t in work]==[k for k,n in windows.items()for i in range(n)]
 assert [t['step']for t in work]==list(range(1,230))
 assert all(m['queries']>0 for m in marks)
 assert all(t['hp']==100 and t['solveN']==t['nativeN']==t['wrappedN']==t['guards']==1 and
  t['full']==t['indexN'] and t['railN']==(t['phase']!='menu')and t['scans']==627 for t in work)
 assert [t['step']for t in work if not t['ground']]==[1,2,3,146,147,148]
 overall=sums(regular(work),'solveN railN plans queries full visits changes scans controllers guards boxes cells')
 assert overall['solveN']==192 and overall['plans']==56 and overall['queries']==23409
 assert all(t['plans']in (0,1)and t['boxes']==44*t['plans']for t in regular(work))
 allFrames=rows('frames')
 ret=dict(status='HOLD / OFF',deviceFPS=None,format='count, total, median, nearest-rank p95, maximum (microseconds)',counts=overall,runs={})
 tables={}
 for n,arm in arms.items():
  fs=[q for q in allFrames if q['run']==n];ts=rows(n)
  assert len(fs)==39 and len(ts)==len(work)
  pf=[{k:v for k,v in f.items()if k in ('id','phase','first','ending','presentQ')}for f in fs]
  assert digest([marks,work,pf])==arm['operationHash']
  for a,b in zip(ts,work):
   assert a['step']==b['step']
   a.update(b)
   assert a['guard']==a['wrapped']-a['native'] and a['guardWall']==a['wrappedWall']-a['nativeWall']
   if not a['plans']:assert a['planCPU']==a['planWall']==0
  for i,f in enumerate(fs,1):
   assert i==f['id']
   sub=ts[f['first']-1:f['ending']]
   assert len(sub)==(1 if f['phase']=='menu'else 6)
   assert all(x['frame']==i and x['phase']==f['phase']for x in sub)
   f['simCPU']=sum(x['cpu']for x in sub)
   f['simWall']=sum(x['wall']for x in sub)
   f['planCPU']=sum(x['planCPU']for x in sub)
  assert sum(t['plans']for t in ts)==arm['planCount']==marks[-1]['plans']-1
  # A first beforeStep happens during arming. UI/bootstrap outside recordFrame are not simulated ticks.
  # Reconcile every marker with identical residuals. Never add these counts to the measured route.
  for m in marks:
   step=m['step']
   totals=sums(ts[:step],'plans queries full visits changes scans controllers guards activations restored deferred')
   totals['queries']+=sum(f['presentQ']for f in fs if f['ending']<=step)
   extra={k:m[k]-v for k,v in totals.items()}
   assert extra==ret.setdefault('outsideTimedWindowsThroughFirstMark',extra)
   assert extra['queries']==32 and extra['full']==4 and extra['plans']==extra['guards']==1 and extra['scans']==627
  fr=regular(fs);sel=regular(ts)
  assert len(fr)==32 and sum(f['presentQ']for f in fr)==1505
  ret['counts']['presentQ']=sum(f['presentQ']for f in fr)
  used=[t for t in sel if t['plans']]
  spare=[t for t in sel if not t['plans']]
  tables[n]={'plan':used,'noPlan':spare,'frames':fr,'steps':sel}
  def inspect(f):
   part=ts[f['first']-1:f['ending']]
   return dict(id=f['id'],phase=f['phase'],first=f['first'],last=f['ending'],cpu=f['cpu'],wall=f['wall'],
    presentCPU=f['presentCPU'],presentWall=f['presentWall'],observedGC=f['gc'],
    stepTotals=sums(part,'cpu wall solve rail planCPU planWall plans full'))
  ret['runs'][n]=dict(
    matchedTailGroups=[inspect(f) for f in fr if f['id']in (9,23,26)],
    steps=metrics(sel,'cpu','wall','rail','native','solve','guard','index','planCPU','planWall'),
    planSteps=metrics(used,'cpu','wall','planCPU','planWall'),otherSteps=metrics(spare,'cpu','wall'),
    frames=metrics(fr,'cpu','wall','simCPU','simWall','presentCPU','presentWall','gc'),
    phase={k:metrics(split(ts,k),'cpu','wall','planCPU','planWall') for k in windows},
    worst={k:max(fr,key=lambda x:x[k])['id'] for k in ['cpu','wall','presentCPU']},
    regularSimulationSeconds=192/60,
    regularSimSecondsPerWallSecond=round(192/60*1e6/sum(f['wall']for f in fr),6),
    allNormalSimSeconds=228/60,allSolverSeconds=229/60,
    allNormalSimSecondsPerWallSecond=round(228/60*1e3/arm['wallMs'],6),
    allSolverSecondsPerWallSecond=round(229/60*1e3/arm['wallMs'],6),
    peakFrameHeapBytes=max(f['heap']for f in fr))
 ret['pairedBStrictlyBelowBoth']={}
 for group,columns in [('plan',['cpu','wall','planCPU','planWall']),('noPlan',['cpu','wall']),('steps',['cpu','wall']),('frames',['cpu','wall','simCPU'])]:
  triples=list(zip(*(tables[n][group]for n in arms)))
  ret['pairedBStrictlyBelowBoth'][group]={key:sum(y[key]<min(x[key],z[key])for x,y,z in triples)for key in columns}
 return json.dumps(ret,indent=1,ensure_ascii=False)+'\n'
if __name__=='__main__':
 output=check()
 if len(sys.argv)>1:
  assert sys.argv[1:]==['--check']
  assert (here/'summary.json').read_text()==output
  print('Verified 3 x 229 solver steps, 117 CPU groups, safety receipts, counters, totals and percentiles. HOLD / OFF.')
 else:sys.stdout.write(output)
