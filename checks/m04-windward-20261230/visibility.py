"""Read-only triangle coverage audit. No screen captures or image editing."""
from pathlib import Path
import numpy as np
import math,hashlib,sys,json
if not __debug__:raise RuntimeError("assertions required")
root=Path(sys.argv[1])
meta=json.loads((root/'mesh.json').read_bytes())
def v(p):return np.array([p[0],-p[2],p[1]])
def unit(x):return x/np.linalg.norm(x)
eye=v(meta['eye'])
fwd=unit(v(meta['target'])-eye)
side=unit(np.cross(fwd,np.array([0.,0.,1.])))
up=np.cross(side,fwd)
basis=np.array([side,-up,fwd]).T
f=225/math.tan(math.radians(meta['FOV']/2))
def tris(k):
 buf=(root/(k+'.private.f32')).read_bytes()
 info=meta['counts'][k]
 assert hashlib.sha256(buf).hexdigest()==info['sha256']
 return np.frombuffer(buf,'<f4').reshape(info['triangles'],3,7)[:,:,:3]
# Compare geometry against the original terrace columns, plants, terrain, rocks
# and other sampled opaque objects. The grid contains inverse depth only.
def depth(tri):
 z=(tri-eye)@basis
 z=z[z[:,:,2].min(axis=1)>.07]
 uv=z[:,:,:2]/z[:,:,2,None]*f+[400.,225.]
 lows,highs=uv.min(1),uv.max(1)
 mask=np.logical_and((highs>[50,20]).all(1),(lows<[680,265]).all(1))
 out=np.zeros((450,800))
 for p,q,lo,hi in zip(uv[mask],z[mask],lows[mask],highs[mask]):
  x1,y1=np.maximum([50,20],np.floor(lo)).astype(int)
  x2,y2=np.minimum([680,265],np.ceil(hi)).astype(int)
  if x2<=x1 or y2<=y1:continue
  (a,b),(c,d),(e,g)=p
  den=(d-g)*(a-e)+(e-c)*(b-g)
  if abs(den)<1e-10:continue
  y,x=np.ogrid[y1:y2,x1:x2]
  xx=x+.5-e;yy=y+.5-g
  r=((d-g)*xx+(e-c)*yy)/den;s=((g-b)*xx+(a-e)*yy)/den
  t=1-r-s
  w=np.where((r>=0)&(s>=0)&(t>=0),r/q[0,2]+s/q[1,2]+t/q[2,2],0)
  np.maximum(out[y1:y2,x1:x2],w,out[y1:y2,x1:x2])
 return out
fresh=tris('windward')
assert len(fresh)==3544
# E09 Pine_5 488+1158, Rock_Medium_1 342. 10 flowers x 74.
# Six grass stands (28 stems x 20) and eight cushion mats x 32.
regions={'pine':[0,1646],'rock':[1646,1988],'ice':[1988,2728],'gold':[2728,3288],'cushion':[3288,3544]}
layers={k:depth(fresh[a:b]) for k,(a,b) in regions.items()}
candidate=np.maximum.reduce(list(layers.values()))
original=np.maximum.reduce([depth(tris(k)) for k in meta['counts'] if k!='windward'])
report={'scope':'One fixed native pose. Double-sided projected triangles over the 800 x 450 cue area (x=50..679, y=20..264). Only the exported opaque subset, no character, sky, HUD or animated wind sequence. A central 120px band is also excluded as a rough sensitivity check, not an avatar simulation.',
 'regions':regions,'step':meta['step'],'results':{}}
for k,d in layers.items():
 mask=(d>0)&(d==candidate)
 y,x=np.nonzero(mask&(d>original))
 assert len(x)>0
 report['results'][k]=dict(visibleBeforeStock=int(mask.sum()),uncovered=len(x),outsideCentre=int((abs(x-400)>60).sum()),
  bounds=list(map(int,[x.min(),y.min(),x.max(),y.max()])))
# The projected triangles all occupy the same open half-plane.
# Their distance from the centre therefore reduces to each triangle's
# projected nearest edge, including its endpoints. Work in ground coordinates.
a=fresh[:,:,:2].astype('float64')-[130.,142.]
e=np.roll(a,-1,axis=1)-a
scale=(e*e).sum(2)
t=np.clip(-(a*e).sum(2)/np.maximum(scale,1e-18),0,1)
assert ((a@np.array([-130.,-142.]))>0).all()
nearest=np.linalg.norm(a+e*t[:,:,None],axis=2)
report['minHorizontalRadius']=float(nearest.min())
assert nearest.min()>8
print(json.dumps(report['results']))
(root/'visibility.json').write_text(json.dumps(report,indent=1)+'\n')
