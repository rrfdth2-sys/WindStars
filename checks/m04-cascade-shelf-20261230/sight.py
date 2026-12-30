"""Read-only visibility check against clipped solid triangles. No game or camera edits."""
from pathlib import Path
import json,numpy as np,sys,hashlib
root=Path(sys.argv[1]);meta=json.loads((root/'mesh.json').read_text())
meshes={}
for f in ['rock','works','brackets']:
 b=(root/(f+'.private.f32')).read_bytes()
 assert hashlib.sha256(b).hexdigest()==meta['counts'][f]['sha256']
 meshes[f]=np.frombuffer(b,dtype='<f4').reshape(-1,3,7)[:,:,:3].astype(np.float64)
def segs(a,xyz,v):
 x,y,z=v.swapaxes(0,1);e=y-x;g=z-x;b=a-x;h=np.cross(b,e);eps=1.e-10
 out=[]
 for dest in xyz:
  d=dest-a;p=np.cross(d,g);k=(p*e).sum(1);r0=np.where(np.abs(k)<eps,1,k)
  u=(p*b).sum(1)/r0;w=(h*d).sum(1)/r0;r=(h*g).sum(1)/r0
  ok=r[(abs(k)>eps)&(u>=0)&(w>=0)&(u+w<=1)&(r>=.07/np.linalg.norm(d))&(r<1-1.e-5)]
  out.append(round(float(min(ok)*np.linalg.norm(d)),4) if len(ok) else None)
 return out
raw=json.loads((root/'passage.json').read_bytes())
assert raw['final'] and raw['follow']['indoorMax']==2.82
eye=np.array(meta['eye'])
first=next(e for e in raw['events'] if e['id']=='first')
floor=meta['bead']
assert floor[0]==-94.78
angles=np.linspace(0,np.pi*2,8,endpoint=False)
# Compare centre rays along the complete free fall. 8 conservative rim rays
# on each interior sample cover most of the bead width before absorption.
ys=[q[1] for q in raw['pearl'] if -24.677<q[1]<-23.94]
centres=np.array([[-94.78,y,-163.16] for y in [-23.94,*ys,-24.677]])
edges=np.array([p+[.071*np.cos(a),.052*np.sin(a),0]for p in centres[1:-1] for a in angles])
def measure(src,pts,labels):
 rays={k:segs(src,pts,meshes[k]) for k in labels}
 return dict(samples=len(pts),clear=sum(all(v[i] is None for v in rays.values()) for i in range(len(pts))),distances=rays)
geometry=list(meshes.keys())
origin=np.array([-94.4657211303711,-24.204260103,-157.19839783])
old=np.array([[-92.96,y,-163.16] for y in np.linspace(-23.96,-24.65,13)])
# Same clipped stock metalwork buffer, same indoor arm length. No old mesh
# is drawn. The superseded coordinates are mathematical counterchecks only.
assert meta['counts']['works']['sha256']=='9da427a2aa623af32ed1aa4e6862ebb925983b6a3035528fb798d297665adf95'
prev=measure(origin,old,['works'])
primary=measure(eye,centres,geometry)
rims=measure(eye,edges,geometry)
young=measure(np.array(first['eye']),np.array([[-98.94,-24.12,-163.58]]),geometry)
perimeter=[]
for dx,dz in [(0,0),(-.78,0),(.78,0),(0,.78),(0,-.78),(-.54,.54),(.54,.54),(-.54,-.54),(.54,-.54)]:
 src=np.array([-96.8+dx,eye[1],-160+dz+2.82*np.cos(.115)])
 r=measure(src,centres,geometry)
 perimeter.append(dict(delta=[dx,dz],unblocked=r['clear'],count=r['samples']))
touch=raw['contact']
e=raw['pearl'][0]
alignment=dict(up=touch['above'][0],down=touch['below'][0],
 idleGap=touch['above'][0]-(e[1]+.153*e[3]),landGap=-24.677-touch['below'][0])
report=dict(scope="Local two-sided mesh ray tests. No character, HUD, shader opacity or pixel guarantee. Perimeter entries are camera samples, not extra walks.",
 input=meta['counts'],eye=list(eye),oldEye=list(origin),previousMetal=prev,young=young,
 centres=primary,edges=rims,offsets=perimeter,alignment=alignment)
(root/'sight.json').write_text(json.dumps(report,separators=(',',':'))+'\n')
for k in ('previousMetal','young','centres','edges'):print(k,report[k]['clear'],report[k]['samples'])
print('off-axis',[(r['unblocked'],r['count'])for r in perimeter],alignment)
