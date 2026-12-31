"""Validate every callback, including counted windows. Report the unwrapped windows separately."""
from baseline import *
from math import ceil,dist
def stats(a):
 a=sorted(a)
 return dict(n=len(a),sum=sum(a),p50=a[ceil(.5*len(a))-1],p95=a[ceil(.95*len(a))-1],max=max(a)) if a else None
def scalar(rows,k):
 return sum(r[k] for r in rows)
def analyze(d):
 runs={k:load(d/(k+'.json')) for k in ('A1','B','A2')}
 orig=runs['A1']
 common=orig['rows']
 assert orig['m']['source']==SOURCE and orig['m']['raw']==WEB
 assert orig['injected']==runs['A2']['injected'] and len(orig['injected'])==2
 assert all(runs['B']['injected'][k]!=h for k,h in orig['injected'].items())
 assert set(orig['probes'])=={'shaft','yard'}
 assert orig['probes']['shaft']['nodes']==137 and orig['probes']['yard']['nodes']==165
 assert orig['missing']==['__windstars_installed_build.json'] # non-gameplay native version label, play.mjs answers 204
 result={}
 timing=['frameCPU','frameWall','grassCPU','grassWall','simCPU','grassGC']
 def key(r):return {k:v for k,v in r.items()if k not in timing+['counts']}
 for name,v in runs.items():
  rows=v['rows']
  assert len(rows)==len(common)==67 and v['variant']==name and v['m']==orig['m']
  assert v['initial']==0 and v['missing']==['__windstars_installed_build.json'] and v['loaded']==orig['loaded'] and v['version']=='v24.24.0'
  assert len(v['loaded'])==63
  assert v['probes']==orig['probes'] and v['first']==orig['first']
  for i,r in enumerate(rows,1):
   assert key(r)==key(common[i-1]),(name,i,[k for k in key(r)if r[k]!=common[i-1][k]])
   assert r['frame']==i and r['steps']==i*6 and r['vehicles']==5 and r['lifts']==2
   assert (r['counts'] is None)==(i<47)
   assert r['fresh']==len(r['keys']) and r['ground']
   if i>=47 and name!='B': assert r['counts'][:4]==[1560*r['fresh'],0,1560*r['fresh'],0]
   if i>=47:
    assert r['counts'][1::2]==common[i-1]['counts'][1::2]
    if name=='A2':assert r['counts']==common[i-1]['counts']
    if name=='B':assert all(x<=y for x,y in zip(r['counts'],common[i-1]['counts']))
  groups={}
  for label,a in [('first',rows[:1]),('warm',rows[:6]),('route',rows[6:46]),('new', [r for r in rows[6:46]if r['fresh']]),
                  ('resident',[r for r in rows[6:46]if not r['fresh']]),('counted',rows[46:]),('all',rows)]:
   groups[label]=dict(frames=[r['frame']for r in a],tiles=scalar(a,'fresh'),queries=scalar(a,'queries'),full=scalar(a,'full'),
     us={k:stats([r[k]for r in a])for k in timing})
  result[name]=dict(groups=groups,counts=[sum(row)for row in zip(*(r['counts']for r in rows[46:]))],
   elapsedUs=v['routeWall'],threadUs=v['routeCPU'],rate=round(6700000/v['routeWall'],5),peakKiB=v['peakKiB'])
 assert result['A1']['counts']==result['A2']['counts'] and result['B']['counts'][:4]==[0,0,0,0]
 timingDiff={}
 for label in ['first','route','new','resident','counted','all']:
  if not result['B']['groups'][label]['frames']:continue
  timingDiff[label]={}
  for k in timing[:-1]:
   a,b,c=[x['groups'][label]['us'][k]for x in result.values()]
   timingDiff[label][k]={metric:round((2*b[metric]/(a[metric]+c[metric])-1)*100,3)for metric in ['sum','p50','p95'] if a[metric]+c[metric]}
 p=[r['p']for r in common];movement=sum(dist(x,y)for x,y in zip(p,p[1:]))
 assert movement>1 and any(r['fresh']for r in common[6:46])
 return dict(units='microseconds / delta % B vs arithmetic mean A1 and A2; nearest rank',runs=result,deltaPct=timingDiff,
  matched=dict(count=len(common),steps=common[-1]['steps'],simSeconds=common[-1]['steps']/60,
    metres=round(movement,4),fromXYZ=p[0],toXYZ=p[-1],grounded=sum(r['ground']for r in common),
    calls=scalar(common,'queries'),full=scalar(common,'full'),registered=sorted(set(r['registered']for r in common)),
    active=[min(r['active']for r in common),max(r['active']for r in common)],
    tiles=scalar(common,'fresh'),bytes=scalar(common,'bytes'),verts=scalar(common,'verts'),nodes=orig['probes'],
    rows=sha(json.dumps([key(r)for r in common],separators=(',',':')).encode())))
if __name__=='__main__':
 d=Path(__file__).resolve().parent
 r=analyze(d)
 if len(sys.argv)>1 and sys.argv[1]=='--save':write(d/'result.json',r)
 assert load(d/'result.json')==r
 print('verified',r['matched']['rows'],r['matched']['steps'])
