"""Evaluate sealed observations against original DryBank scenery geometry. All distances in world metres."""
from pathlib import Path
import sys,json,hashlib,itertools,math,struct
assert __debug__
job=Path(sys.argv[1]).resolve()
src=job/'coach'
web=job/'CloudBrook-Private/web'
def sha(b):return hashlib.sha256(b).hexdigest()
def inventory(p):
 return {f.relative_to(p).as_posix():f.read_bytes()for k in p.iterdir()if k.name!='node_modules' for f in ([k]if k.is_file()else k.rglob('*'))if f.is_file()}
def digest(xs):
 h=hashlib.sha256()
 for k,v in sorted(xs.items()):h.update(k.encode()+b'\0'+v+b'\0')
 return h.hexdigest()
def manifest(xs):return sha(json.dumps([dict(name=k,bytes=len(v),sha256=sha(v))for k,v in sorted(xs.items())],ensure_ascii=False,separators=(',',':')).encode())
def glb(b):
 magic,version,length,n,t=struct.unpack_from('<4s3I4s',b)
 assert magic==b'glTF'and version==2 and len(b)==length and t==b'JSON' and b[24+n:28+n]==b'BIN\0'
 return json.loads(b[20:20+n]),b[28+n:]
s=inventory(src);w=inventory(web)
root=digest(s);online=manifest(w)
assert root=='34267cc88a3c14bd32276e876be7d350b503556814c215638df50d0540e6d145'
assert online=='574e2a40605c3647f4a923c9104b78c85f83a2d3c0a764126ae6c4fca6fe28ee'
assert len(w)==101 and sha(w['liora.glb'])=='cc2b0e4f5699d6973fbde738722dda8aba452e8c2ccc44f9082b25e010363826'
assert sha(w['scenery.glb'])=='b5de759d07ade14caf8d92b6ad65337afbaf355716fd659b2b14836ff75a6ed7'
actor,_=glb(w['liora.glb'])
joints,=[k['joints'] for k in actor['skins']]
clips=[a['name'] for a in actor['animations']]
tris=sum(actor['accessors'][p['indices']]['count']//3 for m in actor['meshes']for p in m['primitives'])
assert len(set(joints))==len(joints)==65 and len(set(clips))==28 and tris==169202
world=s['src/cartography/world.json']
stone,=[f for f in json.loads(world)['features']if f['id']=='meadow-stone']
assert stone['solid'] and stone['model']=='Rock_Medium_3'
sc,data=glb(w['scenery.glb'])
node,=[k for k in sc['nodes']if k.get('name')==stone['model']]
assert set(node)=={'name','mesh'}
prim,=sc['meshes'][node['mesh']]['primitives']
a=sc['accessors'][prim['attributes']['POSITION']]
assert a['type']=='VEC3'and a['componentType']==5126 and 'sparse'not in a
v=sc['bufferViews'][a['bufferView']]
xyz=stone['points'][0][:3]
q=math.radians(stone['yaw']);c,t=math.cos(q),math.sin(q)
def trans(x,y,z):return [p+stone['scale']*u for p,u in zip(xyz,(x*c+z*t,y,z*c-x*t))]
def bounds(ps):return [[op(row)for row in zip(*ps)]for op in(min,max)]
aabb=bounds([trans(*r)for r in itertools.product(*zip(a['min'],a['max']))])
b0=v.get('byteOffset',0)+a.get('byteOffset',0)
points=[struct.unpack_from('<fff',data,b0+k*v.get('byteStride',12)) for k in range(a['count'])]
actual=bounds([trans(*p)for p in points])
assert all(abs(a[key][j]-bounds(points)[i][j])<1e-6 for i,key in enumerate(('min','max')) for j in range(3))
assert max(abs(aabb[i][1]-actual[i][1])for i in (0,1))<1e-6 and .56<aabb[1][0]-actual[1][0]<.561
# Static geometric proximity is independent of the engine's grounded flag.
indices=sc['accessors'][prim['indices']]
assert indices['type']=='SCALAR' and indices['componentType']in (5121,5123,5125)
iv=sc['bufferViews'][indices['bufferView']];fmt={5121:'B',5123:'H',5125:'I'}[indices['componentType']]
ids=[struct.unpack_from('<'+fmt,data,iv.get('byteOffset',0)+indices.get('byteOffset',0)+k*iv.get('byteStride',struct.calcsize(fmt)))[0]for k in range(indices['count'])]
assert len(ids)%3==0 and set(ids)==set(range(len(points)))
def sub(p,q):return tuple(a-b for a,b in zip(p,q))
def dot(p,q):return sum(a*b for a,b in zip(p,q))
def proj(o,u,v,s,t):return tuple(a+b*s+c*t for a,b,c in zip(o,u,v))
def dist(p,a,b,c):
 ab,ac,ap=sub(b,a),sub(c,a),sub(p,a)
 uv,uu,vv,wu,wv=dot(ab,ac),dot(ab,ab),dot(ac,ac),dot(ap,ab),dot(ap,ac)
 den=uu*vv-uv*uv
 if den>1e-15:
  s,t=(wu*vv-wv*uv)/den,(wv*uu-wu*uv)/den
  if min(s,t,1-s-t)>=0:return math.dist(p,proj(a,ab,ac,s,t))
 def line(x,y):
  u=sub(y,x);xx=dot(u,u)
  return math.dist(p,proj(x,u,u,min(1,max(0,dot(sub(p,x),u)/xx))if xx else 0,0))
 return min(line(a,b),line(b,c),line(c,a))
wp=[trans(*v)for v in points]
triangles=[tuple(wp[k]for k in ids[i:i+3])for i in range(0,len(ids),3)]
def near(p):return min(dist(p,*t)for t in triangles)
def measure(p):
 x,y,z=p
 return {'foot':p,'modelDistance':near(p),'lowerSphereAirGap':near((x,y+.3,z))-.3}
# Minimum of distance between the capsule axis and a triangle.
# Take both axis endpoints, vertical intersection, and side-to-edge extrema.
# For an interior parallel face extremum the same value occurs at a boundary.
def gap(p,lim=.40):
 x,y,z=p;l=y+.30;h=y+1.42
 lo=(x,l,z);hi=(x,h,z);best=lim
 for (mn,mx),tri in withbox:
  if mn[0]>x+best or mx[0]<x-best or mn[2]>z+best or mx[2]<z-best or mn[1]>h+best or mx[1]<l-best:continue
  a,b,c=tri
  best=min(best,dist(lo,a,b,c),dist(hi,a,b,c))
  u,v=sub(b,a),sub(c,a);dx,dz=x-a[0],z-a[2]
  det=u[0]*v[2]-u[2]*v[0]
  if abs(det)>1e-14:
   s,t=(dx*v[2]-dz*v[0])/det,(u[0]*dz-u[2]*dx)/det
   if min(s,t,1-s-t)>=0 and l<=a[1]+u[1]*s+v[1]*t<=h:return -.30
  for a,b in zip(tri,tri[1:]+tri[:1]):
   dx,dy,dz=sub(b,a)
   d=dx*dx+dz*dz
   t=min(1,max(0,((x-a[0])*dx+(z-a[2])*dz)/d)) if d>0 else 0
   if l<=a[1]+dy*t<=h:best=min(best,math.hypot(x-a[0]-dx*t,z-a[2]-dz*t))
 return best-.30
withbox=[(bounds(t),t)for t in triangles]
assert abs(gap((wp[0][0],wp[0][1]-.45,wp[0][2]))+.3)<1e-6
assert gap((0,18,115))>.09
import collections
edges=collections.Counter(tuple(sorted((tuple(a),tuple(b))))for tri in triangles for a,b in zip(tri,tri[1:]+tri[:1]))
assert len(edges)==783 and set(edges.values())=={2}
import gzip,base64,statistics
base=Path(sys.argv[2])
def cross(a,b):return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def hits(o,d):
 out=[]
 for a,b,c in triangles:
  ab,ac=sub(b,a),sub(c,a)
  h=cross(d,ac);den=dot(ab,h)
  if abs(den)<1e-12:continue
  u=sub(o,a);s=dot(u,h)/den
  if s<0 or s>1:continue
  q=cross(u,ab);t=dot(d,q)/den
  if t<0 or t+s>1:continue
  value=dot(ac,q)/den
  if value>1e-7:out.append(value)
 return sorted(set(round(v,7)for v in out))
def signed(p):
 # Closed two-manifold surface. Choose a non-axial test ray to avoid shared vertices.
 direction=(.039544,1,.012739)
 return round(near(p)*(-1 if len(hits(p,direction))%2 else 1),6)
def sight(camera,point):
 delta=sub(point,camera)
 return any(t<1-1e-5 for t in hits(camera,delta))
def groundNormal(p):
 center=(p[0],p[1]+.3,p[2])
 tri=min(triangles,key=lambda r:dist(center,*r))
 a,b,c=tri
 n=cross(sub(b,a),sub(c,a))
 angle=math.degrees(math.acos(min(1,abs(n[1])/math.hypot(*n))))
 return dict(planeDeg=round(angle,3),lowerBallGap=round(dist(center,*tri)-.3,5))
assert signed([-3,18.35,114])<0 and signed([0,18,115])>0
report=dict(scenery=sha(w['scenery.glb']),skin=sha(w['liora.glb']),count=len(triangles),vertices=len(points),uniqueVertices=len(set(map(tuple,wp))),edgesTwice=len(edges),
 source=root,web=online,model=stone['model'],world=actual,oldBox=aabb,overreach=aabb[1][0]-actual[1][0],slideStartDeg=math.degrees(.92),maxClimbDeg=math.degrees(.88),arms={})
def pack(f):return gzip.decompress(base64.b64decode(f.read_bytes().strip(),validate=True))
for arm in 'AC':
 f=base/('native-'+arm+'.jsonl.gz.b64')
 data=pack(f)
 rows=list(map(json.loads,data.splitlines()))
 fs={k[1]:k for k in rows if k[0]=='frame'}
 wall=[(k[1],near(v['point']))for k in rows if k[0]=='wall'for v in k[2]]
 assert len(fs)==260
 clearance={tick:gap(r[8:11]) for tick,r in fs.items()}
 views=[];feet=[]
 for k in rows:
  if k[0]=='view':
   _,tick,cam,rootpos,fov,layers,dirn=k
   eye=[rootpos[0],rootpos[1]+1.46,rootpos[2]]
   views.append([tick,sight(cam,eye),math.dist(cam,eye),layers,math.degrees(math.atan2(dirn[0],-dirn[2]))])
  if k[0]=='feet' and 108<=k[1]<=204:
   _,tick,boots=k
   assert [q[0] for q in boots]==[1416,1416]
   feet.append([tick]+[signed(q[1]) for q in boots])
 _,pre,post,spheres,vertical=next(r for r in rows if r[0]=='terminal')
 side=[];top=[]
 for i,start,direction,ray,ball in spheres:
  intersections=hits(start,direction)
  expected=intersections[0]if intersections else None
  side.append([i,ray,ball,expected,round(ray-expected,6)if expected is not None else None])
 for x,z,y,floor,n in vertical:
  vals=hits((x,21,z),(0,-1,0))
  yMesh=21-vals[0]if vals else None
  top.append([x,z,y,floor,n[1],round(yMesh,6)if vals else None])
 firstPlant=next(t for t in fs if t>30 and fs[t][7])
 firstIdle=next(t for t in fs if t>firstPlant and fs[t][2]=='idle')
 p,q=fs[firstIdle][8:11],fs[194][8:11]
 advance=math.hypot(p[0]-q[0],p[2]-q[2])
 report['arms'][arm]=dict(hash=sha(data),frames=len(fs),minClearanceCap10cm=round(min(clearance.values()),6),
   within3cm=sum(abs(v)<.03 for v in clearance.values()),firstWall=wall[:1],firstPlant=firstPlant,firstIdle=firstIdle,
   driftTo194=dict(ticks=194-firstIdle,fromPosition=p,toPosition=q,xz=round(advance,5),vertical=round(q[1]-p[1],5),
   pose=sorted(set(fs[t][2]for t in range(firstIdle,195))),grounded=all(fs[t][7]for t in range(firstIdle,195))),
   nearestFacet={str(t):groundNormal(fs[t][8:11])for t in [30,firstPlant,firstIdle,164,194]},
   soleSamples=feet,views=len(views),eyeOccluded=[r[0]for r in views if r[1]],heroLayerOff=[r[0]for r in views if not r[3]&2],
   range= [round(fn(r[2]for r in views),5)for fn in [min,max]],cameraYawDeg=[round(views[0][4],4),round(views[-1][4],4)],
   rays=side,vertical=top)
print(json.dumps(report,ensure_ascii=False,indent=1))
