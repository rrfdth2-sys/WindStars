"""Reduce fresh, isolated offline launcher traces to numbers. No saved positions or profile data."""
import csv,json,sys,hashlib,math,statistics
from pathlib import Path
assert __debug__ and len(sys.argv)==3,'python3 entry-check.py WEB_RUNS DEST'
root,output=map(Path,sys.argv[1:])
output.mkdir(mode=0o700)
def sha(values):return hashlib.sha256(json.dumps(values,separators=(',',':')).encode()).hexdigest()
def stats(values):
 v=sorted(values)
 return [round(v[math.ceil(p*len(v))-1],4) for p in (.5,.95)]+[round(statistics.mean(v),4)]
expected={'A1':'6f2223615d19f01edcb743856b0f5e839c0a575d4c82ff1b991b9e7346570707','B1':'21ca3067338376477ff5ee986e548487e6e620011e3cdf1595ff860c894b91a2'}
launcher={'A1':'8ae22b0bbce6292341ffaca78d46b478eeb32b9602977d749f7c7a987f7097a0','B1':'459990b3bcbd1aeb63579d69ab42f7de382bc2df737e0e16ba0ab13c792fb57a'}
report={'scope':'Production play.mjs --high, fresh profile, SwiftShader, 1280x720, native RAF. One ordered pair. Timing figures include software queue waits.','units':'[P50,P95,mean] in ms or counts','runs':{}}
traces={};observed={}
with (output/'frames.csv').open('x',newline='') as f:
 wr=csv.writer(f,lineterminator='\n')
 metrics=['ownerSteps','steps','fixed','solverCalls','colliders','draw','tri','programs','active','reads','sim','render','frame','raf']
 wr.writerow(['run','phase','i',*metrics])
 for label,web in expected.items():
  d=json.loads((root/label/'private.json').read_text())
  a=d['start']
  # web.mjs asserts fresh immediately after openWorld, before it can set status PASS.
  assert d['status']=='PASS' and d['launcher']==launcher[label] and not d['errors'] and d['expected']==web and d['trial']==label
  assert d['entry']=='https://appassets.androidplatform.net/index.html' and a['offline'] and a['oldAbsent'] and a['dpr']==1
  assert 'SwiftShader' in a['webgl'] and a['quality']==a['saved']==2 and a['canvas']==[1280,720] and not a['flow'] and not a['adaptive']
  assert d['data']['oldAbsent'] and d['data']['canvas']==[1280,720] and d['data']['high']
  assert a['buffers']==[True,True] and a['guard']==a['total']==7784 and a['bodies']==1414
  assert a['dock']['initial']==a['dock']['remaining']==1182 and a['receiver'] and not a['routable']
  assert a['endBuffers']==2 and a['parts']==52211 and a['services']==3 and a['ground'] and a['vehicles']==5 and a['lifts']==2
  run=report['runs'][label]=dict(web=web,launcher=d['launcher'],browser=d['browser'],assets=d['assets'],bodies=a['bodies'],parts=a['parts'],guards=a['total'],buffers=a['buffers'],oldAbsent=a['oldAbsent'],phases={})
  phases=d['data']['phases'];assert [p['label'] for p in phases]==['idle','dash','toggle','flight','release']
  assert [len(p['rows']) for p in phases]==[10,12,1,6,1]
  state=[];steps=0;trace=[]
  for p in phases:
   rows=p['rows'];name=p['label'];start=p['start'];end=rows[-1]['after']
   for i,row in enumerate(rows):
    z,t=row['sample'],row['after']
    assert z['fixed']==z['steps']==z['solverCalls']>0 and z['ownerSteps']==t['step']
    assert not z['fallback'] and not t['fallback'] and z['pins'] and not t['bypass'] and not t['reason']
    assert t['buffers']==[True,True] and t['dock']['remaining']==1182 and z['active']==t['active']<7784
    steps+=z['fixed'];trace.append(z)
    state.append((name,t['step'],t['p'],t['active'],t['ground'],t['action'],t['animation'],t['masked'],z['solverCalls'],z['colliders'],z['reads']))
    wr.writerow([label,name,i,*[round(z[k],4) for k in metrics]])
   delta=[v-w for v,w in zip(end['p'],start['p'])]
   run['phases'][name]=dict(frames=len(rows),distanceXZ=round(math.hypot(delta[0],delta[2]),6),rise=round(delta[1],6),
    peakActive=max(row['sample']['active'] for row in rows),**{k:stats([row['sample'][k] for row in rows]) for k in ('draw','tri','sim','render','frame','programs')})
  run.update(frames=len(trace),fixed=steps,first=trace[0]['ownerSteps'],last=trace[-1]['ownerSteps'],traceHash=sha(state),pinsAndFallbackOK=True)
  traces[label]=(trace,state)
  observed[label]=[row['after'] for phase in phases for row in phase['rows']]
a,x=traces['A1'];b,y=traces['B1']
assert len(a)==len(b)==30
n=len(a)
report['paired']={'frames':n,'sameState':sum(v==w for v,w in zip(x,y)),
 'sameSteps':sum(v['ownerSteps']==w['ownerSteps'] for v,w in zip(a,b)),
 'samePhysics':sum(v['steps']==w['steps'] and v['reads']==w['reads'] and v['colliders']==w['colliders'] and v['active']==w['active'] for v,w in zip(a,b)),
 'sameTris':sum(v['tri']==w['tri'] for v,w in zip(a,b)),
 'maxPositionDelta':max(math.dist(v[2],w[2]) for v,w in zip(x,y)),
 'drawSaved':stats([v['draw']-w['draw'] for v,w in zip(a,b)])}
fields=('solverCalls','queryStepCalls','queryOtherCalls','fixed','steps','colliders','cameraMoves','cameraHeld','reads','active','fullIndexes','wakeRefresh','wakeReuse','ownerSteps','fallback','epoch','retired','woken','pins')
assert observed['A1']==observed['B1'] and x==y
assert all(v[k]==w[k] for v,w in zip(a,b) for k in fields)
assert all(v['ownerSteps']==114+6*i and v['fixed']==6 and v['tri']==w['tri'] and v['draw']-w['draw']==1022 for i,(v,w) in enumerate(zip(a,b)))
report['paired'].update(allAfterStatesEqual=True,matchingCounters=list(fields),programDelta=sorted(set(w['programs']-v['programs'] for v,w in zip(a,b))))
report['idleMediansMs']={k:{m:round(statistics.median(s[m] for s in t[:10]),4) for m in ('sim','render','frame','raf')} for k,(t,_) in traces.items()}
with (output/'entry.json').open('x') as f:json.dump(report,f,indent=1);f.write('\n')
print(report['paired'])
for label,r in report['runs'].items():print(label,r['frames'],r['fixed'],r['first'],r['last'],r['phases']['idle'])
