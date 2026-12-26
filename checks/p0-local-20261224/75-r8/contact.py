"""Recalculate contact deltas and reject incomplete native mechanisms."""
from pathlib import Path
import json,math,csv
assert __debug__
here=Path(__file__).resolve().parent
def read(f):return json.loads((here/f).read_bytes())
def check(g):
 a,b=g['A'],g['B']
 assert g['sameInputFiles']==848 and g['sameFixedAndCSS']==71
 assert g['changed']==['src/cartography/m02-s43-carrier.ts'] and g['normalizedChanges']==['assets/m02-s43-carrier.js']
 for k in ['actor','props','storage','gameplay','nonS43','unrelated','visible','throws','movement','path','main','eastTrace']:assert a[k]==b[k],k
 assert a['unrelated']==20414 and a['visible']==[0,330,426,426]
 assert a['counts']|{'KinematicPositionBased.Cuboid':610}==b['counts']
 assert a['counts']['KinematicPositionBased.Cuboid']==1398
 assert a['mixedHUD']!=b['mixedHUD']
 assert a['groups'][0]==b['groups'][0]
 for x,y,n in zip(a['groups'],b['groups'],[32,55,71,71],strict=True):
  for k in ['id','n','pinM','pinHalfMM','heads','pinDigest','visual','visible','fixedCuts']:assert x[k]==y[k]
  assert x['heights']=={'24':2*n,'62':2*n,'32':2*n} and x['heads']==2*n and x['pinHalfMM']==[14,22,14]
  if n!=32:
   assert y['heights']=={'97':2*n}
   assert abs(math.dist(x['firstHeadM'],y['firstHeadM'])-.0325)<.0002
 points={}
 for arm,r,side,fixed in [('A',a,426,330),('B',b,142,110)]:
  assert r['ticks']==388 and r['cleanSteps']==386 and r['buffers']==[True,True]
  assert r['movement']['walk']>.4 and r['movement']['dash']>2
  assert r['sizes']==[192,fixed,side,side]
  assert r['initialCount']==sum(r['counts'].values())==r['nonForge']+7784==20414+sum(r['sizes'])+4
  assert r['guard']['owned']==7784 and r['guard']['vehicles']==5 and r['guard']['lifts']==2 and r['guard']['dynamics']==18
  assert r['guard']['bodies']==232+fixed+side*2 and r['solver']['bypass']==2
  assert r['motion']==[dict(id='east',first=1,revoked=side),dict(id='west',first=side+1,revoked=2*side)]
  assert r['display']['frames']==203 and r['display']['rows']==86382 and 0<=r['display']['maxError']<.00005
  assert r['fault']==dict(why='s43-leaf-edit:coSetEnabled',missingDenied=True,restoredProved=True,active=7784,ticks=2,revoked=2*side+1)
  assert r['dock62']['remaining']==fixed-1 and r['dock62']['initial']==2*side+fixed
  assert len(r['throws'])==4
  for i,m in enumerate(r['throws']):
   target=['store','through'][i%2]
   assert m['target']==target and m['id']==['east','west'][i//2] and m['reverseRefused'] and m['start']==186+50*i
   q=m['trace'];assert len(q)==m['steps']==50 and q[0][0]=='unlock' and q[0][3] is None and q[-2][0]=='lock'
   assert q[-1]==['dock',False,target,target,True,1-i%2] and m['peakLift']>.08
   assert all(x[1] and not x[2] and not x[3] and not x[4] for x in q[1:-2])
   assert all(abs(x[5]-(j/48 if not i%2 else 1-j/48))<1e-12 for j,x in enumerate(q[:-1]))
  with (here/f'support-{arm}.csv').open() as f:rows=list(csv.reader(f))[1:]
  result=[];p=0
  assert len(r['support'])==7
  for i,s in enumerate(r['support']):
   n=55 if i==0 else 71
   assert s['centres']==2*n and s['seams']==2*n-2 and s['index']==(i in [3,5])
   assert s['wheels']==(218 if i==0 else 0) and s['wheelMaxMM']<9
   assert s['id']==r['groups'][[1,2,3,3,3,2,2][i]]['id']
   tmax=rmax=0;norm=1
   for sideSign in [-1,1]:
    for j in range(2*n-1):
     ix,h,jx,t,k,ray=rows[p];p+=1
     assert (int(ix),int(h),int(jx))==(i,sideSign,j)
     t,k=int(t),int(k)
     assert bool(ray)==(j%2==0) and k>=9200000
     tmax=max(tmax,abs(t-1700000)/1e4);norm=min(norm,k/1e7)
     if ray:rmax=max(rmax,abs(int(ray)-1740000)/1e4)
     result.append([t,k,int(ray or 0)])
   assert tmax<12 and rmax<9
   assert abs(tmax-s['treadMaxMM'])<.000051 and abs(rmax-s['rayMaxMM'])<.000051 and abs(norm-s['minNormal'])<.000000051
  assert len(rows)==p==1910
  points[arm]=result
 differences=[max(abs(u[k]-v[k]) for u,v in zip(points['A'],points['B'],strict=True)) for k in range(3)]
 return dict(removed=a['initialCount']-b['initialCount'],treadsPerBuild=1910,centresPerBuild=962,seamsPerBuild=948,
   wheelCastsPerBuild=218,throwsPerBuild=4,throwSteps=200,visualMatricesPerBuild=86382,railLossBlocked=True,
   maxTreadDeltaMM=differences[0]/1e4,maxNormalDelta=differences[1]/1e7,maxRayDeltaMM=differences[2]/1e4,
   maxTreadErrorMM={k:max(x['treadMaxMM'] for x in g[k]['support']) for k in 'AB'})
if __name__=='__main__':print(json.dumps(check(read('geometry.json')),indent=1))
