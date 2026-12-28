"""Recompute distances from measured feet to the original 66 sampled geometry. Offline."""
import sys,csv,math,hashlib,json
from pathlib import Path
assert __debug__
here=Path(__file__).resolve().parent
geometry=Path(sys.argv[1])
folder=Path(sys.argv[2]) if len(sys.argv)>2 else here
sha=hashlib.sha256(geometry.read_bytes()).hexdigest()
assert sha=='6028ccebc6f9e1dbfc05536427772ccee6387a99187b6725cddc20bd15840cf6'
g=json.loads(geometry.read_text())
def rows(name):
 with (folder/(name+'.csv')).open(newline='') as f:return list(csv.DictReader(f))
def xyz(r):return [float(r[k]) for k in 'xyz']
a=rows('low')[-1:]+rows('deep')+rows('mine')+rows('surface')
assert [int(r['n']) for r in a]==list(range(294,4196))
feet=[xyz(r) for r in a]
length=max(math.hypot(p[0]-q[0],p[2]-q[2])for p,q in zip(feet,feet[1:]))
def nearest(name,start=294):
 pts=g['paths'][name]['v'] if name in g['paths'] else [g[name]]
 samples=len(pts)
 closest=(math.inf,);spatial=closest
 for n,(x,y,z) in enumerate(feet[start-294:],start):
  for j,(px,py,pz) in enumerate(pts):
   sq=(x-px)*(x-px)+(z-pz)*(z-pz)
   if sq<closest[0]:closest=(sq,n,j)
   d=sq+(y-py)*(y-py)
   if d<spatial[0]:spatial=(d,n,j)
 def fmt(rec):
  d,n,j=rec
  return dict(distance=math.sqrt(d),n=n,xyz=feet[n-294],index=j,ref=pts[j],dy=feet[n-294][1]-pts[j][1])
 step=max((math.dist(a,b)for a,b in zip(pts,pts[1:])),default=0)
 return dict(first=start,count=samples,maxReferenceChord=step,horizontal=fmt(closest),xyz=fmt(spatial),
     lowerBoundXZOnPolylines=math.sqrt(closest[0])-length/2-step/2)
closed=g['paths']['closed']
assert closed['lo']==0 and closed['hi']==5.8 and len(closed['v'])==291
results={k:nearest(k)for k in ('closed','bar','port')}
for k in ('high','silver'):results[k]=nearest(k,3403)
assert min(results[k]['lowerBoundXZOnPolylines'] for k in ('closed','bar','port'))>0
def cross(u,v):return u[0]*v[1]-u[1]*v[0]
def delta(a,b):return [a[i]-b[i]for i in (0,2)]
def crossings(key):
 out=[];v=g['paths'][key]['v']
 for n,p in enumerate(feet[3403-294:-1],3403):
  q=feet[n+1-294];dx=delta(q,p)
  if dx==[0,0]:continue
  for k,(u,w) in enumerate(zip(v,v[1:])):
   if min(u[0],w[0])>max(p[0],q[0]) or max(u[0],w[0])<min(p[0],q[0]):continue
   dz=delta(w,u);d=cross(dx,dz)
   if not d:continue
   h=delta(u,p);r,s=cross(h,dz)/d,cross(h,dx)/d
   if 0<=r<1 and 0<=s<1:
    pt=[a+r*(b-a)for a,b in zip(p,q)]
    out.append(dict(key=key,steps=[n,n+1],fraction=r,foot=pt,refIndex=k,refY=u[1]+s*(w[1]-u[1])))
 return out
out=dict(geometry66=sha,footSteps=[294,4195],maxHorizontalStep=length,
 hull='Foot positions and reference polylines only. No vehicle envelope, occupancy or new permission.',
 nearest=results,projectedCrossings=crossings('high')+crossings('silver'))
print(json.dumps(out,indent=1,allow_nan=False))
