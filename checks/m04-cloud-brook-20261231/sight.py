"""Compare body and static mesh lines of sight on exact native camera poses.
One private scene, no source artwork or asset buffers in this report.
Usage python3 sight.py PRIVATE_CANDIDATE CONTROL_DIR
"""
import numpy as np,sys,json,math,hashlib
from pathlib import Path
src=Path(sys.argv[1]);stage=Path(sys.argv[2])
meta=json.loads((src/'passage.json').read_bytes())
data=(src/'setting.private.f32').read_bytes()
setting=meta['setting'];counts=setting['counts']
assert setting['sha256']==hashlib.sha256(data).hexdigest()
a=np.frombuffer(data,dtype='<f4').reshape(-1,3,7)[:,:,:3].astype(np.float64)
assert len(a)==sum(counts.values()) and not setting['skipped']
def intersects(eye,v):
 p=np.asarray(eye)
 r=np.asarray(v)-p
 s=p-a[:,0];e=a[:,1]-a[:,0];f=a[:,2]-a[:,0]
 h=np.cross(r,f);det=(e*h).sum(1);nz=np.abs(det)>1e-11
 det[~nz]=1
 u=(h*s).sum(1)/det
 k=np.cross(s,e)
 w=(k*r).sum(1)/det
 t=(f*k).sum(1)/det
 mask=nz&(u>=0)&(w>=0)&(u+w<=1)&(t>1e-5)&(t<1-1e-5)
 return sorted([[round(float(t[i]*np.linalg.norm(r)),5),int(i)]for i in np.where(mask)[0]])
def check(s):
 report=[]
 for v in s['rays']:
  x,y,z=v['uvz']
  assert abs(x)<1 and abs(y)<1 and abs(z)<1
  assert abs(math.dist(v['p'],s['eye'])-v['range'])<1e-6
  report.append(dict(p=v['p'],pixel992x600=[round((x+1)*496,2),round((1-y)*300,2)],
    length=v['range'],physics=v['solid'],clear=v['range']<=v['solid']+1e-5,
    localTriangleHits=intersects(s['eye'],v['p'])))
 return report
base=json.loads((stage/'passage.json').read_bytes())
assert base['final']and meta['final']and meta['collected']
assert base['watch']==meta['watch']and base['setting']==setting
result={tag:check(meta['poses'][tag])for tag in ['drink','lift','raised']}
hits=sum(not shot['clear']or bool(shot['localTriangleHits'])for group in result.values()for shot in group)
assert meta['poses']['drink']['sha256']==meta['poses']['rest']['sha256']
nose=meta['poses']['drink']['rays'][0]
out=dict(scope='Camera to three authored landmarks. Full collision-query lengths and static opaque triangle intersections in the captured foreground. No hero, wind deformation, other assets or full shader coverage. Tests points only. No legibility claim.',
 sampleOrder=['nose centre','near eye','antler'],hitsFormat=['metres','private face index'],setting=setting,blockedSamples=hits,final=result,
 tipMinusSurfaceMetres=nose['p'][1]-.076-nose['level'],waterDepthMetres=nose['level']-nose['bed'])
print(json.dumps(out,indent=1))
