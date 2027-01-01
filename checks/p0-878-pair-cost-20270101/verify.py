"""Rebuild the cost summary from published text only. No geometry, game or device required."""
from pathlib import Path
from decimal import Decimal, ROUND_HALF_UP
import csv,json,hashlib
if not __debug__:raise RuntimeError('enable assertions')
here=Path(__file__).resolve().parent
prior=here.parent/'p0-878-active-census-20270101'
read=lambda x:json.loads(x.read_bytes())
sha=lambda x:hashlib.sha256(x).hexdigest()
assert sha((prior/'SHA256SUMS').read_bytes())=='96114de7f80800a51fa9fc9cdac3a6d1dba3e6f4eacf7c6401424a14c3e3f462'
for s in (prior/'SHA256SUMS').read_text().splitlines():
 h,n=s.split()
 assert sha((prior/n).read_bytes())==h,n
old=read(prior/'route.json'); r=read(here/'route.json')
assert len(r['frames'])==16 and r['viewport']==[844,390,1] and r['quality']==2 and r['adaptive']==False
assert {k:v for k,v in old.items() if k!='result'}=={k:v for k,v in r.items() if k!='result'}
for k in ['created','inv','mods']:assert old['result'][k]==r['result'][k]
assert r['result']['inv']==20 and r['frames'][-1]['restored']==97
assert r['pin']['observed']=='4599d12e3a3eeb3afeca38e49fab5e29e6da3d33bab5d6d58dc8f2110919608f'
b=read(here/'binding.json');flags=b['collisionFlags']
assert b['version']=='0.17.3' and b['sameAsPinned']
assert b['wasm']=='ed77ae07ee0177f8128a4c2e3b4321b31ac8f424e7d894bbec2e7acc1d546447'
assert b['phases']['PhysicsPipeline']==['constructor','free','step']
assert b['worldKeywordMatches']==['timestep'] and b['timestepReadWrite']
assert not b['wasmTimingImports'] and not b['wasmTimingExports']
assert (flags['DEFAULT']&flags['DYNAMIC_FIXED'])==flags['DYNAMIC_FIXED']
assert not flags['DEFAULT']&(flags['KINEMATIC_FIXED']|flags['FIXED_FIXED'])
d=read(here/'raw-steps.json')
trace=d['trace'];rec={e['step']:e for e in d['records']}
assert len(trace)==97 and list(rec)==[1,7,12,42,49,55,61,91]
assert len(d['signatures'])==2 and d['signatures'][0]==d['signatures'][1]
eligible=sha(json.dumps([[293,j]for j in range(88,97)],separators=(',',':')).encode())
assert {x['eligibleDigest']for x in rec.values()}=={eligible}
changed=[];stable=[];lastHash=None
for i,t in enumerate(trace,1):
 assert t['step']==i and t['edges']==sum(t[k]for k in ('dynamic','kinematic','fixed'))
 assert t['dynamic']==9 and t['manifolds']==t['points']==t['solver']==0
 assert all(t[k]>=0 for k in ['solveThreadUs','solveWallUs','observeWallUs'])
 if i==1:
  assert t['plus']==t['minus']==None
  lastHash=rec[1]['digest'];continue
 assert t['edges']==trace[i-2]['edges']+t['plus']-t['minus']
 if t['plus'] or t['minus']:
  changed.append(t)
  diff=rec[i]
  for label,num in [('born','plus'),('gone','minus')]:
   assert len(set(diff[label]))==len(diff[label])==t[num]
  assert not set(diff['born'])&set(diff['gone']) and diff['digest']!=lastHash
  lastHash=diff['digest']
 else:
  stable.append(t)
  if i in rec:assert rec[i]['digest']==lastHash
assert [t['step']for t in changed]==[7,49] and len(stable)==94
a=read(here/'anchors.json')
u=list(csv.DictReader((prior/'pair-union.csv').open()))
assert len(a)==len(u)==len(old['result']['snapshots'])==len(r['result']['snapshots'])==5
assert [i['step']for i in trace if i['sampled']]==[x['step']for x in a]==[12,42,55,61,91]
for item,f0,f1,p in zip(a,old['result']['snapshots'],r['result']['snapshots'],u):
 for k in f1: assert f1[k]==f0[k]
 i=item['step'];t=trace[i-1]
 assert t['site']==item['site']==f1['site']==p['site']
 assert item['ledger']==f0['ledger'] and item['meshKey']==d['signatures'][0]
 assert item['eligibleHash']==eligible and item['edgeHash']==rec[i]['digest']
 assert item['eligibleOn293']==9 and item['unique']==int(p['uniquePairs'])==t['edges']
 assert item['motion']=={k:t[k]for k in ('fixed','kinematic','dynamic')}
 assert int(p['fixedFixed'])==t['fixed'] and int(p['solverRows'])==int(p['contactPairs'])==0
 assert sum(item.get('removedPriorBindings',{}).values())==(30 if i==55 else 0)
 assert sum(item.get('addedPriorBindings',{}).values())==(18 if i==55 else 0)
def ms(us):return float((Decimal(str(us))/1000).quantize(Decimal('0.001'),rounding=ROUND_HALF_UP))
def metric(s,k):
 values=sorted(x[k]for x in s)
 def quantile(p):return ms(values[(p*len(values)+99)//100-1])
 return dict(sum=ms(sum(Decimal(str(x))for x in values)),p50=quantile(50),p95=quantile(95),max=quantile(100),maxStep=next(x['step']for x in s if x[k]==values[-1]))
def window(s):return dict(n=len(s),threadMs=metric(s,'solveThreadUs'),wallMs=metric(s,'solveWallUs'))
def row(t):
 return dict(step=t['step'],label=t['site'],before=None if t['step']==1 else trace[t['step']-2]['edges'],after=t['edges'],plus=t['plus'],minus=t['minus'],threadMs=ms(t['solveThreadUs']),wallMs=ms(t['solveWallUs']))
meadow=trace[12:42]; cave=trace[61:91]
assert all(t['site'].startswith('meadow-walk') for t in meadow) and all(t['site'].startswith('cave-walk')for t in cave)
print(json.dumps(dict(host=r['node'],scope='Original masked native pipeline call, all scene members. Post-call pair inspection excluded.',
 source=read(prior/'identity.json')['source'],web=r['pin']['observed'],framesCompared=len(r['frames']),restored=r['frames'][-1]['restored'],
 adjacentChecks=96,unchanged=len(stable),membership=[row(t)for t in [trace[0]]+changed],
 distinctTypeEligible=9,eligibleSamples=sum(t['dynamic']for t in trace),eligibleManifolds=sum(t['manifolds']for t in trace),
 eligibleSolverRows=sum(t['solver']for t in trace),nearestRank=True,allSteps=window(trace),unchangedSteps=window(stable),
 walkMeadow13to42=window(meadow),walkCave62to91=window(cave),observerWallMs=metric(trace,'observeWallUs'),
 cohortMaintenanceCpuMs=None,cohortMaintenanceWallMs=None,decision='HOLD/OFF',segmentedMirror='NOT RUN'),indent=2))
