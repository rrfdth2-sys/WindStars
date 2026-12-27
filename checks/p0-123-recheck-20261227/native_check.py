"""Nearest rank. Compare one new serial B then A pair. Preserve the older ABBA experiment separately."""
from pathlib import Path
import math,statistics,json,hashlib,sys
assert __debug__
here=Path(__file__).resolve().parent
load=lambda key:json.loads((here/(key+'.json')).read_bytes())
def h(x):return hashlib.sha256(json.dumps(x,separators=(',',':')).encode()).hexdigest()
def rank(xs):return sorted(xs)[math.ceil(.95*len(xs))-1]
def ms(x):return round(x/1000,5)
def metrics(f):
 n=len(f);t=n/60;ix=sum((r[11] for r in f),[])
 d=dict(ticks=n,simSeconds=round(t,6),builds=len(ix),buildsPerSimSec=round(len(ix)/t,5),queries=sum(r[5] for r in f))
 for i,k in enumerate(['stepWall','stepCpu','solveWall','solveCpu']):
  x=[r[i] for r in f]
  d[k+'PerSimSec']=ms(sum(x)/t)
  d[k+'Median']=ms(statistics.median(x));d[k+'P95']=ms(rank(x))
 if ix:
  for i,k in enumerate(['indexWall','indexCpu']):
   x=[r[i] for r in ix];d[k+'PerSimSec']=ms(sum(x)/t);d[k+'Mean']=ms(statistics.mean(x));d[k+'P95']=ms(rank(x))
 return d
def verify(a,b):
 p=load('identity')
 assert b['end']<=a['start'] and a['end']>a['start'] and b['end']>b['start']
 for q,side in [(a,'A'),(b,'B')]:
  on=side=='B'
  assert q['lane']=='N'+side and q['on']==on and q['source']==p['ssrB' if on else 'sourceA']
  assert q['driver']==['af91c56bf14f6a49fcf179fe9cfee0fd39eca635bbe5b6a70b95d7d2b71bd47c','f29144e3ee32b146f89f246c8fc811e8d1671f3bae1d3307e2fe2da9c43a7b3c'][on]
  assert q['inputs']=='ff3dda1b9dd0b6eb0d4083869c1ad4efb1ab9ead7af4086c12537bf7bb1be04d'
  assert q['states']=='92665c8e9f1479fda021fcbec29bf4222ef647f3011c57da97be594347988195'
  assert q['oldInputs']=='de0c8ac920b69a9a80d4f3214b028ae62473eb29572ab301f00c18ed545ff080'
  assert q['oldStates']=='a187c6ab768180c5bff00026e548c7ea77613d7049611e4ccc0f09fa30751b37'
  assert q['phaseHash']=='6769115f354656f33f053c41558c4a8de1689cb1c4ac1ec37906e78121c63de2'
  assert q['quality']==2 and q['rig']==[65,28] and q['protected']==[5,2,106,2,8] and q['grounded']==430
  assert q['actions']==[[48,'call',False],[48,'call',False],[48,'call',True]]
  assert q['blocking']==[312,1.15,313,0,'m02.visible.obstruction',3.157312357695331]
  assert q['guards']==[774,775,778,779] and q['bodyStable'] and q['stoppedPositions']==1
  assert q['support']==[0.012154968976975766,1,True,True]
  assert list(q['stock'][k] for k in ['world','bodies','mesh','tri','fixed','enabled','enabledStatic'])==[[21802,1414,7004,384909,20373,14119,12690],[18784,1414,3986,355421,17355,11101,9672]][on]
  f=q['frames'];assert len(f)==433
  for r in f:
   assert len(r)==12 and all(type(x)is int and x>=0 for x in r[:11]) and r[2]<=r[0]
   assert r[4]==len(r[-1])==r[6]+r[8] and r[10]==1
   assert all(len(c)==2 and all(type(x)is int and x>=0 for x in c) for c in r[-1])
  assert q['counts']==[sum(r[i] for r in f) for i in range(4,11)]==[777,814530,50,240,727,383,433]
  assert [sum(r[i] for r in f[:337]) for i in range(4,11)]==[775,414930,48,240,727,289,337]
  assert all(r[4]==3 for r in f[55:199]+f[251:312])
  assert [i for i in range(314,434) if f[i-1][4]]==[372,432]
 assert [r[4:11] for r in a['frames']]==[r[4:11] for r in b['frames']]
 def phases(f):
  return {'all':f,'first337':f[:337],'restoredStation':f[3:48],'signal':f[55:199],'turnout':f[200:250],'rollingWest':f[251:312],
   'driving':f[55:199]+f[251:312],'hold120':f[313:],'first24':f[313:337],'later96':f[337:],'holdNoIndex':[r for r in f[313:] if not r[4]]}
 x,y=[phases(q['frames']) for q in (a,b)]
 table={}
 for key in x:
  u=metrics(x[key]);v=metrics(y[key]);assert u['queries']==v['queries'] and u['builds']==v['builds']
  diff={k:round(100*(v[k]/u[k]-1),3) for k in u if k not in ('ticks','simSeconds','builds','buildsPerSimSec','queries') and u[k]}
  table[key]=dict(A=u,B=v,changePct=diff)
 # These windows overlap. This is an influence check, never a confidence interval.
 sensitivity={}
 for key in ('driving','hold120','holdNoIndex'):
  result=[]
  for i in range(len(x[key])-12+1):
   u,v=(metrics(z[key][:i]+z[key][i+12:]) for z in (x,y))
   result.append({k:100*(v[k]/u[k]-1) for k in ['stepCpuPerSimSec','stepWallP95','stepCpuP95','solveWallP95','solveCpuP95','indexCpuMean'] if k in u})
  sensitivity[key]={k:[round(min(r[k] for r in result),3),round(max(r[k] for r in result),3)] for k in result[0]}
 return dict(order=['B','A'],units='ms, CPU or wall per simulated second, P95 nearest rank, signed % B/A minus one',sharedCpu=True,stepCounters=h([r[4:11] for r in a['frames']]),table=table,omit12=sensitivity)
if __name__=='__main__':print(json.dumps(verify(load('NA'),load('NB')),indent=2))
