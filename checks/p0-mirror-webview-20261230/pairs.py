"""Read one MK127K-Android-Perf-1 JSON locally. Print numeric diagnostics without a position or path."""
from pathlib import Path
import math,json,sys
def require(ok):
 if not ok:raise ValueError('record shape or statistics mismatch')
def number(v):
 return type(v)in(int,float) and math.isfinite(v)
def near(a,b):
 return a is None and b is None or number(a) and number(b) and math.isclose(a,b,abs_tol=1e-6,rel_tol=1e-9)
def quant(values,p):
 return sorted(values)[math.ceil(len(values)*p)-1] if values else None
def checked(r):
 require(r['schema']=='windstars.full-world-perf.v2'and r['build']=='MK127K-Android-Perf-1')
 require(r['captureMs']==10000 and r['status']in ('complete','cancelled','interrupted'))
 frames=r['frames'];stats=r['stats'];n=len(frames)
 require(type(frames)==list and n==stats['n'] and n<=2400)
 require(number(stats['elapsedMs'])and stats['elapsedMs']>=0)
 if r['status']=='complete':require(n>0 and (n==2400 or stats['elapsedMs']>=10000))
 for endpoint in (r['first'],r['last']):
  require(type(endpoint['adaptive'])is bool and type(endpoint['quality'])is int and endpoint['quality']in range(4))
 require(len(r['resolution'])==2 and all(type(x)is int and x>0 for x in r['resolution']))
 require(all(number(r[k])and r[k]>0 for k in ('dpr','renderScale')))
 times=('raf','sim','rapier','solver','queryStep','queryOther','render','frame','jsEstimate')
 ints=('fixed','steps','solverCalls','queryStepCalls','queryOtherCalls','draw','tri','active','colliders','programs','cameraMoves')
 for f in frames:
  require(all(number(f[k]) and f[k]>=0 for k in times)and f['raf']>0)
  require(all(type(f[k])is int and f[k]>=(-1 if k=='active'else 0)for k in ints))
  require(type(f['cameraHeld'])is bool)
  # Rounded Javascript Math.round at 0.01 ms, with binary roundoff at half ticks.
  require(abs(max(0,f['frame']-f['rapier']-f['queryOther']-f['render'])-f['jsEstimate'])<=.005001)
 moving=[f for f in frames if f['cameraHeld']and f['cameraMoves']>0]
 require(len(moving)==stats['cameraFrames'])
 require(near(stats['fps'],1000*n/sum(f['raf']for f in frames)if n else None))
 for name in times+('solverCalls','queryStepCalls','queryOtherCalls','draw','tri','active','colliders','cameraRaf'):
  values=[x['raf']for x in moving]if name=='cameraRaf'else [x[name]for x in frames]
  for q in (50,95):require(near(stats[name]['p'+str(q)],quant(values,q/100)))
 return frames
def pair(r,i):
 f=r[i];prev=r[i-1]if i else None
 def one(row):
  keys=('raf','fixed','steps','frame','sim','rapier','solver','queryStep','queryOther','render','jsEstimate','draw','tri','cameraMoves','cameraHeld')
  return {k:row[k]for k in keys}if row else None
 return dict(index=i,intervalMs=f['raf'],preceding=one(prev),current=one(f),
  signedDifferenceMs=f['raf']-prev['frame']if prev else None)
def analyze(data):
 r=json.loads(data)
 frames=checked(r);n=len(frames);s=r['stats']
 indexes=sorted(range(n),key=lambda i:-frames[i]['raf'])
 return dict(status=r['status'],n=n,enoughForTwenty=r['status']=='complete'and n>=20,
  durationMs=s['elapsedMs'],fpsFromIntervals=s['fps'],rafMs=s['raf'],
  quality=[r[k]['quality']for k in ('first','last')],adaptive=[r[k]['adaptive']for k in ('first','last')],
  finalScale=r['renderScale'],finalDPR=r['dpr'],finalCanvas=r['resolution'],
  over100ms=sum(f['raf']>100 for f in frames),sixFixed=sum(f['fixed']==6 for f in frames),
  fixedVsStepsDiffer=sum(f['fixed']!=f['steps']for f in frames),
  cameraHeldAndMoved=s['cameraFrames'],cameraMovesNoHold=sum(f['cameraMoves']>0 and not f['cameraHeld']for f in frames),
  movementFromJoystick='not recorded',arrivalBeforeConfirm='not recorded',gpu='unknown',
  pairsAvailable=max(0,n-1),topIntervals=[pair(frames,i)for i in indexes[:5]])
if __name__=='__main__':
 try:
  require(len(sys.argv)==2)
  with Path(sys.argv[1]).open('rb')as stream:raw=stream.read(2097153)
  require(len(raw)<=2097152)
  print(json.dumps(analyze(raw),allow_nan=False,indent=2))
 except (KeyError,TypeError,ValueError,IndexError,OverflowError,OSError,RecursionError):
  raise SystemExit('Expected one intact, <=2 MiB MK127K-Android-Perf-1 v2 report.')
