"""Ray audit of the private mesh subset. No screen capture or image output."""
import sys, math, json, hashlib
import numpy as np
from pathlib import Path
if not __debug__:raise RuntimeError('Assertions required')
root=Path(sys.argv[1])
m=json.loads((root/'mesh.json').read_bytes())
r=json.loads((root/'roost.json').read_bytes())
def point(row):
    x,y,z=row
    return np.array([x,-z,y])
def unit(v): return v/np.linalg.norm(v)
eye=point(m['eye'])
forward=unit(point(m['target'])-eye)
right=unit(np.cross(forward,[0.,0.,1.]))
up=np.cross(right,forward)
basis=np.array([right,up,forward]).T
focal=300/math.tan(math.radians(m['FOV']/2))
layers={}
for k,info in m['counts'].items():
    buf=(root/(k+'.private.f32')).read_bytes()
    assert hashlib.sha256(buf).hexdigest()==info['sha256']
    mat=np.frombuffer(buf,'<f4').reshape(-1,3,7)[:,:,:3]
    assert mat.shape[0]==info['triangles']
    layers[k]=(mat-eye)@basis
# Index ranges in the pinned, non-indexed owl batch. The chick head follows
# its body. The separate rotating mesh follows the entire static close batch.
heads={'adult':(6874,7624),'chick':(2536,3286)}
owl=layers.pop('owl')
ids=np.ones(len(owl),dtype=bool)
for key,(a,b) in heads.items():
    ids[a:b]=False
    layers[key]=owl[a:b]
    center=(point(next(t['xyz'] for t in r['targets'] if t['id']==key))-eye)@basis
    assert len(layers[key])==750
    assert np.linalg.norm(layers[key]-center,axis=2).max()<(.72 if key=='adult' else .49)
layers['rest']=owl[ids]
summary={}
for key in heads:
    head=layers[key]
    uv=head[:,:,:2]/head[:,:,2,None]
    low,high=uv.min((0,1)),uv.max((0,1))
    # 2-pixel spacing in native projection. No depth buffer or shader input.
    x,y=[np.arange(math.floor(lo*focal)+.5,math.ceil(hi*focal),2)/focal for lo,hi in zip(low,high)]
    rays=np.array([[u,v,1.] for v in y for u in x])
    def distance(tri):
        a,b=tri[:,:,0],tri[:,:,1]
        z=tri[:,:,2]
        masks=[z>.07,z<950,a>=z*x.min(),a<=z*x.max(),b>=z*y.min(),b<=z*y.max()]
        idx=np.logical_and.reduce([mask.any(1) for mask in masks])
        v0,u,v=tri[idx].transpose(1,0,2)
        e1=u-v0;e2=v-v0
        q=np.cross(-v0,e1)
        t=(e2*q).sum(1)
        out=[]
        # Double-sided ray/triangle test with camera-space clipping.
        for d in rays:
            p=np.cross(d,e2)
            det=(p*e1).sum(1)
            inv=np.divide(1.,det,out=np.zeros_like(det),where=np.abs(det)>1e-12)
            u=(p*(-v0)).sum(1)*inv;v=(q@d)*inv
            depth=t*inv
            keep=(u>=0)&(v>=0)&(u+v<=1)&(depth>=.07)&(depth<=950)
            out.append(float(depth[keep].min(initial=np.inf)))
        return np.array(out)
    hits=np.stack([distance(v) for v in layers.values()])
    target=hits[list(layers).index(key)]
    silhouette=np.isfinite(target)
    first=np.argmin(hits,axis=0)[silhouette]
    counts={n:int((first==j).sum()) for j,n in enumerate(layers)}
    summary[key]=dict(gridRays=len(rays),silhouetteHits=int(silhouette.sum()),firstHit=counts,
        nearFraction=round(counts[key]/int(silhouette.sum()),5))
report=dict(scope='Rest pose only. Double-sided geometry visibility for the exported subset. No HUD, hero, full shaders, other layers, performance inference or Web PASS.',
    meshSHA256=hashlib.sha256((root/'mesh.json').read_bytes()).hexdigest(),sampleSpacingPx=2,headTriangles=heads,results=summary)
(root/'rays.json').write_text(json.dumps(report,indent=1)+'\n')
print(summary)
