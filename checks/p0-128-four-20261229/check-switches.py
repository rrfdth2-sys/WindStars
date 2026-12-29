"""Audit raw enable operators on 72 steps. Estimate longer counts from measured updates and masks only."""
from score import *
from collections import Counter
def check(root):
 pins={'world/solver-regions.ts':'9ce5fc0ae30b6f565b2e2e32fcc190301419c47f73e2b0d8b185627d0653b376',
       'world/sealed-cells.ts':'95dcb6f92f88a86e00f3708e7f5439bb0253c1d11c46de6f819c2f8cb73987c5'}
 for k in ('Four','E'):
  for f,h in pins.items():assert filehash(root/k/'coach/src'/f)==h
 def trace(folder):
  p=root/folder/'samples.json';r=json.loads(p.read_bytes());r['sha']=filehash(p)
  assert len(r['measurements'])==r['n']and all(row[0]==n and row[14]==106 and row[10]==row[12] for n,row in enumerate(r['measurements'],1))
  assert all(y['buffers']==[True,True]and y['held'] and not y['retired']and y['owned']==7784 and y['active']==106 and not y['unobserved'] and y['oldKeys']==8 for y in r['marks'])
  return r
 e=trace('enableE');b=trace('nE-tide1')
 def compare(a,b):return a[:2]==b[:2]and a[10:]==b[10:]
 assert e['n']==len(e['writes'])==72 and e['actions']==[[48,'call']]
 assert e['actions']==b['actions'][:1]
 assert [x['n']for x in e['marks']]==[48,72]
 for x,y in zip(e['marks'],b['marks']):assert {k:v for k,v in x.items()if k!='resident'}=={k:v for k,v in y.items()if k!='resident'}
 pattern=Counter()
 for x,y,n in zip(e['measurements'],b['measurements'],e['writes']):
  assert compare(x,y)
  assert n==[x[12]*(7784-x[14])]*2+[x[15]]*2,(x[0],n)
  pattern[tuple([x[12],x[15]]+n)]+=1
 def measured(rows):
  byColumn=[sum(x)for x in zip(*rows)]
  return dict(steps=len(rows),rawSetterCalls=sum(byColumn),forgeOff=byColumn[0],forgeOn=byColumn[1],otherOff=byColumn[2],otherOn=byColumn[3])
 actual=dict(arm='E',hash=e['sha'],reference=b['sha'],before=measured(e['writes'][:48]),duringCall=measured(e['writes'][48:]),
             total=measured(e['writes']),patterns=[dict(steps=v,updatesPerStep=k[0],maskedPerStep=k[1],countsPerStep=k[2:])for k,v in pattern.items()],
             order=['forgeOff','forgeOn','otherOff','otherOn'])
 def estimated(x):
  builds=sum(k[12]for k in x)
  a=2*sum((7784-k[14])*k[12]for k in x)
  b=2*sum(k[15]for k in x)
  return dict(steps=len(x),updates=builds,updateHistogram=dict(sorted(Counter(k[12]for k in x).items())),forgeWritesFromFullIndexes=a,regionWritesFromSolver=b,estimatedTotal=a+b)
 def costs(x):
  return dict(steps=len(x),wallMeanMs=mean([i[3]for i in x]),tickCpuMeanMs=mean([i[2]/1000 for i in x]),
    cpuMedianP95Ms=pair([i[2]/1000 for i in x]),wallMedianP95Ms=pair([i[3]for i in x]),
    innerIndexCpuMedianP95Ms=pair([i[6]/1000 for i in x]),
    wallMinusThreadMeanMs=mean([i[3]-i[2]/1000 for i in x]))
 estimates={}
 for name,first,last in [('walk','nA-walk6','nE-walk1'),('rider','nA-rider6','nE-rider1'),('tide','nA-tide6','nE-tide1'),('upper','upperA','upperE'),('dock','dockA','dockE')]:
  a=trace(first);b=trace(last)
  assert a['n']==b['n']and a['actions']==b['actions'] and a['course']==b['course']
  assert all(i[:2]==j[:2]and i[10]==j[10]and i[12:]==j[12:]for i,j in zip(a['measurements'],b['measurements']))
  x=estimated(a['measurements']);assert x==estimated(b['measurements'])
  estimates[name]=dict(**x,course=a['course'],A=costs(a['measurements'][48:]),E=costs(b['measurements'][48:]))
 return dict(base='63de75b59f15aaf1cebbc80daa60313360e010ab',pins=pins,
  scope='Only measured72 observed setter calls. Estimates cover two named loops inside game ticks, excluding controls, loading and other setters. They are not a profile or a claim of time saved. Costs use the original, uninstrumented route samples after 48 steps, one sequence per arm. Inner index meter excludes surrounding enable operations. Wall minus thread is a noisy residual, not the duration of the setters.',
  measured72=actual,modeledPerArm=estimates)
if __name__=='__main__':print(json.dumps(check(Path(sys.argv[1])),indent=2))
