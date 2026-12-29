"""Audit the two independent route traces. Never publish save fields."""
import collections,csv,hashlib,json,math,statistics as st,sys
from pathlib import Path
assert __debug__
Z=Path(sys.argv[1]).resolve()
D=Path(__file__).resolve().parent
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def save(name,value):(D/name).write_text(json.dumps(value,ensure_ascii=False,indent=2)+'\n')
def stat(seq):
 n=len(seq)
 return dict(n=n,sumMs=round(sum(seq)/1000,3),meanMs=round(st.mean(seq)/1000,4),
  p50Ms=st.median(seq)/1000,p95Ms=sorted(seq)[math.ceil(n*.95)-1]/1000)
A,B=[json.loads((Z/v/'path.json').read_bytes())for v in ('pathA','pathB')]
assert A['finish']==B['finish']and A['legs']==B['legs']and A['warnings']==B['warnings']==[]
assert A['finish']['n']==A['finish']['solves']==len(A['rows'])==len(B['rows'])==478
assert len(A['marks'])==len(B['marks'])==17
assert sha(Z/'pathA/bridge.json')==sha(Z/'pathB/bridge.json')=='3f5474562bcd744a6a1a0356878abb7612a88e2d8c7369f8709feff9d7ff5604'
equal=['n','phase','position','ground','air','body','busy','total','masked','forge','queries','builds','clock']
phases=collections.defaultdict(list)
for i,(a,b)in enumerate(zip(A['rows'],B['rows']),1):
 assert all(a[k]==b[k]for k in equal)and a['n']==i and a['body']and not a['busy']
 assert a['sleep']is None and not b['sleep']['stopped']
 s=b['sleep']
 assert s['sleeping']+s['entered']+s['asked']+s['lookups']==3910
 assert a['temporary']==2*a['masked'] and b['temporary']==a['temporary']-2*s['sleeping']
 phases[a['phase']].append((a,b))
assert set(r['phase']for r in A['rows']if not r['ground'])=={'spawn','bridge-settle','fern-settle','trestle-settle','home-settle'}
for phase,rows in phases.items():
 if phase.endswith('-settle')or phase=='spawn':
  assert [a['ground']for a,b in rows]==[False]*3+[True]*(len(rows)-3)
 else:assert all(a['ground']and not a['air']for a,b in rows)
assert all(v['stopped']and v['enabled']and not v['off']for v in A['legs'])
for a,b in zip(A['marks'],B['marks']):
 assert all(a[k]==b[k] for k in ('n','label','masked','grounded','builds','queries','steps'))
 assert a['off']==0 and b['off']==b['reg']['sleeping']and not b['reg']['stopped']
assert all(r['sleep']['sleeping']==1248 for r in B['rows']if r['phase']=='away')
def window(pairs):
 return {label:dict(wall=stat([v[j]['us']for v in pairs]),thread=stat([v[j]['thread']for v in pairs]))for j,label in enumerate('AB')}
summary=dict(order='B then A, single pair. Diagnostic only.',common=A['finish'],sameEveryStep=equal,
  builds={name:sha(Z/name/'host.mjs')for name in ('pathA','pathB')},
  inputs={name:sha(Z/name/'path.json')for name in ('pathA','pathB')},
  legs=[{k:v for k,v in leg.items()if k!='xyz'}for leg in A['legs']],
  marks=B['marks'],initialAirAfterEachPlacement=3,moveAndStopOffGround=0,
  restoreCount=4,totalMovementSteps=sum(v['walk']for v in B['legs']),
  measuredDisplacementM=sum(v['dist']for v in B['legs']),
  writes={k:sum(r['temporary']for r in d['rows'])for k,d in [('A',A),('B_temporary',B)]},
  times={'all':window(list(zip(A['rows'],B['rows']))),**{k:window(v)for k,v in phases.items()}})
writes=summary['writes']
writes['B_retainedIncludingBuildPairs']=B['marks'][-1]['reg']['writes']
writes['B']=writes['B_temporary']+writes['B_retainedIncludingBuildPairs']
writes['savedPct']=round(100*(1-writes['B']/writes['A']),3)
save('route.json',summary)
with (D/'steps.csv').open('w',newline='')as f:
 out=csv.writer(f,lineterminator='\n')
 out.writerow('step leg ground members forge masked builds queries asleep swept asked retainedWrites wallA_us wallB_us threadA_us threadB_us'.split())
 labels={k:i for i,k in enumerate(phases)}
 for a,b in zip(A['rows'],B['rows']):
  s=b['sleep']
  out.writerow([a['n'],labels[a['phase']],int(a['ground']),a['total'],a['forge'],a['masked'],a['builds'],a['queries'],
                s['sleeping'],s['entered'],s['asked'],s['writes'],a['us'],b['us'],a['thread'],b['thread']])
save('build.json',json.loads((Z/'webB/proof.json').read_bytes()))
print(summary['measuredDisplacementM'],writes,summary['times']['all'])
