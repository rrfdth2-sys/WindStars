"""Offline. Takes checks/k-mirror-coach-20261229 from 80375fc6. Does not run the game."""
import gzip,hashlib,json,sys
from collections import Counter
from pathlib import Path
assert __debug__
base=Path(sys.argv[1])
manifest=(base/'SHA256SUMS').read_bytes()
assert hashlib.sha256(manifest).hexdigest()=='7319a881c8797d98f231cf8b61e18d254e229b10d2ef6225e17c5dcd9f6b5bbd'
pins={n:h for h,n in (line.split('  ',1) for line in manifest.decode().splitlines())}
def get(name):
 data=(base/name).read_bytes()
 assert hashlib.sha256(data).hexdigest()==pins[name],name
 return data
ref=json.loads(get('cost-final.json'))['intervals']
m=json.loads(get('meter.json'))
frames=[json.loads(line) for i in range(1,13) for line in gzip.decompress(get('frames-%03d.jsonl.gz'%i)).splitlines()]
assert len(frames)==2050 and sum(q['perf']['fixed'] for q in frames)==12295
rows=[]
for a,b in zip(frames,frames[1:]):
 p,q=a['perf'],b['perf']
 n=b['n']
 assert n-a['n']==q['fixed']==q['solverCalls']==q['steps'] and p['serial']+1==q['serial']
 delta=q['fullIndexes']-p['fullIndexes']
 extra=delta-q['queryOtherCalls']-q['queryStepCalls']
 rows.append(dict(n=n,extra=extra,delta=delta,netColliders=q['colliders']-p['colliders'],section=b.get('section'),
                  state=b.get('lift'),other=q['queryOtherCalls'],inside=q['queryStepCalls'],reads=q['reads'],
                  fixed=q['fixed'],ms=q['frame'],outsideMs=q['queryOther'],insideMs=q['queryStep']))
def cut(lo,hi):
 data=[r for r in rows if lo<=r['n']<=hi]
 assert (data[0]['n'],data[-1]['n'])==(lo,hi)
 groups={k:round(sum(r[k] for r in data),4) for k in ('fixed','other','inside','delta','extra','reads','ms','outsideMs','insideMs')}
 return dict(endSteps=[lo,hi],frames=len(data),**groups,otherPct=round(groups['outsideMs']/groups['ms']*100,4),
   hist=dict(sorted(Counter(r['other'] for r in data).items())))
g={k:cut(*bounds)for k,bounds in dict(wait=(6829,6943),signal=(6949,7093),switch=(7099,7141),lower=(7147,9007),
 lockIn=(9013,9055),rise=(9061,12073),landing=(12079,12133),upper=(12139,12307),postClick=(6949,12307)).items()}
for k,v in dict(wait='waiting-at-call',signal='call-signal',switch='call-points',lower='call-lower',rise='rise',upper='call-upper').items():
 old=ref[v];new=g[k]
 assert old['samples']==new['endSteps']+[new['frames']]
 for s,t in dict(fixed='solverCalls',other='queryOtherCalls',inside='queryStepCalls',delta='indexDelta',ms='frame',outsideMs='queryOther').items():
  assert abs(old['totals'][t]-new[s])<.001
for k,v in dict(fixed='solverCalls',other='queryOtherCalls',inside='queryStepCalls',delta='indexDelta').items():
 assert g['lockIn'][k]+g['landing'][k]==ref['call-lift']['totals'][v]
call=[b for b in frames if b['n']>6943]
assert all(b['perf']['fixed']==6 and b['ground'] and b['call'] and b['grant'] and not b['fault'] and not b['rider']
 and all(b['buffers']) and b['perf']['active']==106 and not b['perf']['fallback'] for b in call)
assert len(set(tuple(b['p']) for b in call))==1
assert [b['n'] for b in call if b['dy']]==list(range(9061,12074,6))
assert all(b['dy']>0 and not any(b['pins']+b['gate']) and not b['permit'] and b['brake']=='brake' and b['v']==0 for b in call if b['dy'])
assert [b['n'] for b in call if b['points']['moving']]==list(range(7099,7142,6))
assert all(b['points']['proved'] and b['points']['locked']=='west' for b in call if b['points']['occupied'])
def brief(r):
 return [r[k] for k in ('n','section','other','inside','delta','extra','reads','netColliders')]
out=dict(base='80375fc61d79d1e8de9d26142a532c203299f8f0',source=m['sourceTree'],web=m['manifest'],
 frames=len(frames),fixed=12295,groups=g,labels='frame-end samples, total measured loop milliseconds, otherPct = outsideMs/ms * 100',
 counterGapsAll=[[r['n'],r['extra']] for r in rows if r['extra']],
 exceptionFields='endStep section outside inside fullDelta unmeteredDifference reads netColliderChange',
 exceptions=[brief(r) for r in rows if r['n']>=6829 and (r['inside'] or r['extra'] or (r['n']>6943 and r['other']!=12))],
 transitions=[[b['n'],b['lift'],b['section'],b['pins'],b['gate'],b['permit']] for a,b in zip(frames,frames[1:])
  if b['n']>6943 and any(a.get(k)!=b.get(k)for k in ('lift','section','pins','gate','permit'))])
print(json.dumps(out,indent=2,ensure_ascii=False))
