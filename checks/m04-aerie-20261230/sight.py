"""Offline geometry checks. No player, menu or camera writes.
python3 sight.py PRIVATE/candidate PRIVATE/new/aerie-forge.json
"""
from pathlib import Path
import hashlib,json,math,sys
import numpy as np
root=Path(sys.argv[1]);plan=json.loads(Path(sys.argv[2]).read_bytes())
run=json.loads((root/'passage.json').read_bytes())
station=run['watch'];eye=np.array(station['eye'])
centre=np.array(plan['centre']);width=np.array(plan['radius'])
c,s=math.cos(plan['bearing']),math.sin(plan['bearing'])
basis=np.array([[c,0,s],[0,1,0],[-s,0,c]])
def load(tag,meta):
 raw=(root/(tag+'.private.f32')).read_bytes()
 assert hashlib.sha256(raw).hexdigest()==meta['sha256']
 a=np.frombuffer(raw,dtype='<f4').reshape(-1,3,7)[:,:,:3].astype(float)
 assert np.isfinite(a).all()and len(a)==meta['triangles']
 return a
stock=load('island',run['setting'])
crag=load('crag',run['crag'])
def read(tag):return load(tag,run['frames'][tag])
def transform(tag):
 i=run['frames'][tag]['step']
 row=next(q for q in run['flight'] if q['step']==i)
 return np.asarray(row['matrix']).reshape(4,4).T
m=transform('cross')
mesh=(read('cross')-m[:3,3])@m[:3,:3]
def pose(m):return mesh@m[:3,:3].T+m[:3,3]
error=np.max(abs(pose(transform('bank'))-read('bank')))
assert error<.0001
def segment(p,a,o):
 # Two-sided Moller-Trumbore on opaque local geometry, through the target only.
 r=np.array(p)-o;e=a[:,1]-a[:,0];f=a[:,2]-a[:,0]
 h=np.cross(r,f);det=(e*h).sum(1);valid=np.abs(det)>1e-11
 det[~valid]=1
 origin=o-a[:,0];v=np.cross(origin,e)
 u=(h*origin).sum(1)/det;t=(v*r).sum(1)/det;w=(v*f).sum(1)/det
 valid&=(u>=0)&(t>=0)&(u+t<=1)&(w>1e-5)&(w<.99999)
 return [round(float(x)*np.linalg.norm(r),6) for x in sorted(w[valid])[:5]]
def group(points,at):
 result=[]
 for row in points:
  x,y,z=row['uvz'];o=eye+np.array(at)-np.array(station['p'])
  p=row['p'];dist=math.dist(p,o);solid=row['solid']
  result.append(dict(p=p,px=[round((x+1)*496,3),round((1-y)*300,3)],solid=solid,range=row['range'],
    error=abs(row['range']-dist),oldHits=segment(p,stock,o),addedHits=segment(p,crag,o)))
 return result
rays={'window':group(run['aperture'],station['p'])}
for k in ['cross','bank']:
 row=run['frames'][k];xyz=next(v['p'] for v in run['events']if v['steps']==row['step'])
 rays[k]=group(row['rays'],xyz)
# Conservative lower bound for the discrete captured poses, no physical collider.
# In the natural aperture frame, each stationary triangle is outside its
# nearest ellipse and occupies a closed depth interval. The bird is within
# its farthest vertex ellipse and its own depth interval. Combine the gaps.
surface=(crag-centre)@basis
a=surface[:,:,:2]/width;d=np.roll(a,-1,axis=1)-a
dot=(d*d).sum(2)
t=np.clip(-(a*d).sum(2)/np.maximum(dot,1e-20),0,1)
nearest=np.linalg.norm(a+t[:,:,None]*d,axis=2).min(1)
sgn=a[:,:,0]*d[:,:,1]-a[:,:,1]*d[:,:,0]
inside=((sgn>0).all(1)|(sgn<0).all(1))
nearest[inside]=0
lo=surface[:,:,2].min(1);hi=surface[:,:,2].max(1)
separation=[];localRad=[];visible=[];beyond=[]
for frame in run['flight']:
 m=np.asarray(frame['matrix']).reshape(4,4).T
 flying=(pose(m)-centre)@basis
 z=flying[:,:,2];r=np.linalg.norm(flying[:,:,:2]/width,axis=2)
 depth=np.maximum(0,np.maximum(lo-z.max(),z.min()-hi))
 radial=width.min()*np.maximum(0,nearest-r.max())
 separation.append(float(np.hypot(depth,radial).min()))
 if z.min()<=0<=z.max():localRad.append([frame['step'],float(r.max())])
 pt=frame['centre']
 (visible if max(map(abs,pt['uvz']))<1 else beyond).append(pt)
# Check whether the suspended portion protrudes onto the original walking disk.
# Use its oriented radial projection from the island centre as a lower bound.
ox,oy,oz,rad=plan['island']
crags=((crag[:,:,2].max(1)<-184)&(crag[:,:,0].min(1)>211.8))
# The 8 ground plants are emitted between tree and hanging roots.
assert np.array_equal(np.flatnonzero(~crags),np.arange(621,621+8*50))
banks=crag[~crags]
aisle=np.abs(banks[:,:,0]-ox).min()
assert aisle>2.2 and np.hypot(banks[:,:,0]-ox,banks[:,:,2]-oz).max()<rad
pieces=crag[crags]
axis=centre[[0,2]]-[ox,oz];axis/=np.linalg.norm(axis)
gap=(((pieces[:,:,[0,2]]-[ox,oz])@axis)-rad).min()
obs=dict(scope='Nine sampled rays, static opaque neighbourhood and crag. Per-pose conservative wing clearance bound in metres, not continuous collision detection. No hero, HUD, non-exported props or wind shader.',
 background=run['setting']['sha256'],beforeFaces=len(stock),rays=rays,
 obstructionCount=sum(int(bool(q['oldHits']or q['addedHits']or q['solid']+1e-4<q['range']))for rows in rays.values()for q in rows),
 poseReconstructionError=float(error),minSeparation=float(min(separation)),sampleCount=len(separation),clearanceByPose=[round(x,6)for x in separation],
 apertureCrossing=localRad,visibleCentres=len(visible),outsideCentres=len(beyond),
 visiblePhysicsHits=sum(v['solid']+1e-4<v['range']for v in visible),
 outsidePhysicsHits=sum(v['solid']+1e-4<v['range']for v in beyond),
 flowerAxisMin=float(aisle),suspendedTriangles=int(crags.sum()),suspendedRimGapLowerBound=float(gap))
print(json.dumps(obs,indent=1))
