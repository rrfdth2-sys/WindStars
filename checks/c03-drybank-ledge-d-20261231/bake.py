"""D. Survey fixed angular slices once, then bake a stepped solid from the shipped model.
No actor coordinates, gameplay recordings, simulation, or sweep answers enter this bake."""
from pathlib import Path
import sys,hashlib,math,json,difflib,collections,struct,os
assert __debug__
os.umask(0o077)
dry,prior,out=map(lambda s:Path(s).resolve(),sys.argv[1:])
g=(prior/'geometry.py').read_bytes()
assert hashlib.sha256(g).hexdigest()=='ff0395159580594ae7dc6f8ba49c4b43e71842f60ee5c9f85822f9796dc8fad4'
# This prefix validates the original DryBank sources and GLBs, then defines analytic intersections.
geom={}
exec(g.split(b'report=dict(')[0],geom)
sha=geom['sha'];hits=geom['hits'];origin=geom['xyz']
assert origin==[-3,17.761,114]and geom['stone']['yaw']==24 and geom['stone']['scale']==.72
assert len(geom['triangles'])==522
x0,z0=.12,.30
# Split the lower apron from the upper block where the contour recedes abruptly.
# The upright riser uses one surveyed radius on both levels, never a new horizontal landing.
# Two additional samples follow the authored nose. Other azimuths are 15 degrees apart.
headings=sorted([*range(-180,180,15),52.5,67.5])
def radius(deg,y):
 ang=math.radians(deg)
 p=(origin[0]+x0,origin[1]+y,origin[2]+z0)
 r=hits(p,(math.cos(ang),0,math.sin(ang)))
 assert r and len(r)%2==1,(deg,y,r)
 return round(1000*r[-1])
rings=[]
for deg in headings:
 apron=round(1000*{60:.64,67.5:.61,75:.58,90:.49,105:.46,120:.47,135:.51}.get(deg,.67))
 riser=60<=deg<=120
 rim=1100 if riser else 940
 upper=radius(deg,rim/1000)
 lower=upper if riser else radius(deg,apron/1000)
 rings.append([deg,radius(deg,.39),apron,lower,rim,upper,radius(deg,1.28)])
peak=round(1000*(2-hits((origin[0]+x0,origin[1]+2,origin[2]+z0),(0,-1,0))[0]))
assert 1300<peak<1500
points=[];cells=[]
for deg,r,a,s,h,u,t in rings:
 ang=math.radians(deg)
 for d,y in [(r,-180),(r,390),(s,a),(u,h),(t,1280)]:
  points.append([x0+math.cos(ang)*d/1000,y/1000,z0+math.sin(ang)*d/1000])
hub=len(points);points.extend([[x0,-.18,z0],[x0,peak/1000,z0]])
for i in range(0,hub,5):
 n=(i+5)%hub
 for b in range(4):
  m=i+b;l=n+b
  cells.extend([(m,m+1,l),(l,m+1,l+1)])
 cells.extend([(i,n,hub),(i+4,hub+1,n+4)])
adj=collections.Counter((j,k)for tri in cells for j,k in zip(tri,tri[1:]+tri[:1]))
assert len(adj)==3*len(cells)and all(adj[k,j]==1 for j,k in adj)
assert all(math.hypot(*geom['cross'](geom['sub'](points[b],points[a]),geom['sub'](points[c],points[a])))>1e-6 for a,b,c in cells)
vol=sum(geom['dot'](points[i],geom['cross'](points[j],points[k]))for i,j,k in cells)/6
assert vol>0 and len(points)-len(adj)//2+len(cells)==2
# A single closed proxy. Positions below are relative to the original world-space placement
# after the asset's scale and yaw. Their D-only layout is checked again at the real collider.
rows='\n'.join('    '+json.dumps(k,separators=(',',':'))+','for k in rings)
code='''// One surveyed solid for the two-tier rock at the start of the meadow.
// Each spoke gives degrees, foot radius, shoulder height/radius, rim height/radius
// and cap radius in millimetres. Equal shoulder and rim radii form upright faces.
function meadowLedge(phys: Physics, x: number, y: number, z: number) {
  const spokes = [
ROWS
  ];
  const xyz: number[] = [], cells: number[] = [];
  for (const [degrees, foot, a, shoulder, h, rim, top] of spokes) {
    const theta = degrees * Math.PI / 180;
    const dx = Math.cos(theta) / 1000, dz = Math.sin(theta) / 1000;
    const vertex = (r: number, level: number) => xyz.push(.12 + r * dx, level / 1000, .30 + r * dz);
    vertex(foot, -180);
    vertex(foot, 390);
    vertex(shoulder, a);
    vertex(rim, h);
    vertex(top, 1280);
  }
  const hub = xyz.length / 3;
  xyz.push(.12, -.18, .30, .12, PEAK / 1000, .30);
  for (let i = 0; i < hub; i += 5) {
    const next = (i + 5) % hub;
    for (let b = 0; b < 4; b++) {
      const m = i + b, n = next + b;
      cells.push(m, m + 1, n, n, m + 1, n + 1);
    }
    cells.push(i, next, hub, i + 4, hub + 1, next + 4);
  }
  const solid = R.ColliderDesc.trimesh(
    new Float32Array(xyz), new Uint32Array(cells), R.TriMeshFlags.FIX_INTERNAL_EDGES,
  );
  phys.world.createCollider(solid.setTranslation(x, y, z));
}

'''.replace('ROWS',rows).replace('PEAK',str(peak))
tag='''        if (f.id === "meadow-stone" && f.model === "Rock_Medium_3" &&
            f.scale === .72 && f.yaw === 24 && x === -3 && y === 17.761 && z === 114 &&
            model instanceof T.Mesh && model.children.length === 0 &&
            model.geometry.index?.count === 1566 && model.geometry.getAttribute("position")?.count === 531) {
          meadowLedge(phys, x, y, z);
          continue;
        }
'''
name='src/cartography/props.ts'
p=geom['s'][name];src=p.decode()
assert sha(p)=='1e17a19041eb8af60acbf41c5330f6426123e52a7c0de53606148de09bcc6322'
def change(s,b,a):assert s.count(b)==1;return s.replace(b,a)
dst=change(src,'import * as T from "three";','import * as T from "three";\nimport R from "@dimforge/rapier3d-compat";')
dst=change(dst,'export function prefab',code+'export function prefab')
dst=change(dst,'      if (f.solid) {\n','      if (f.solid) {\n'+tag)
patch=''.join(difflib.unified_diff(src.splitlines(True),dst.splitlines(True),'a/'+name,'b/'+name)).encode()
data=b''.join(struct.pack('<fff',*p)for p in points)+b''.join(struct.pack('<III',*t)for t in cells)
proof=dict(file=name,before=sha(p),after=sha(dst.encode()),patch=sha(patch),singleClosedSolid=True,vertices=len(points),triangles=len(cells),spokes=len(rings),
           orientedEdges=len(adj),volume=round(vol,6),collisionArrays=sha(data),stockSource=geom['root'],model=sha(geom['w']['scenery.glb']))
if __name__=='__main__':
 for f,b in [('ledge.patch',patch),('bake.json',(json.dumps(proof,indent=1)+'\n').encode())]:
  with(out/f).open('xb')as fh:fh.write(b)
 print(json.dumps(proof))
