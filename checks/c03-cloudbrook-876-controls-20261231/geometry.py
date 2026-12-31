"""Read-only verification against the original locked CloudBrook 876 build job."""
from pathlib import Path
import sys,json,hashlib,itertools,math,struct
assert __debug__
job=Path(sys.argv[1]).resolve()
src=job/'brook/coach'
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
assert root=='9040000a2119be6af4e44487781c897398890d60aab8d9d20800bdeac1a523b3'
assert online=='df1be56ee50f45b8656c6f781482c472be0a85fb7af144b202ec68acb158e72e'
assert len(w)==101 and sha(w['liora.glb'])=='cc2b0e4f5699d6973fbde738722dda8aba452e8c2ccc44f9082b25e010363826'
for fname in ['scenery.glb','liora.glb']:assert w[fname]==(job/'public'/fname).read_bytes()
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
if len(sys.argv)==2:
 print(json.dumps(dict(source=root,webManifest=online,sourceCount=len(s),webCount=len(w),
 files={k:sha(x)for k,x in list(w.items())+list(s.items())if k in ['liora.glb','scenery.glb','src/physics.ts','src/game.ts','src/cartography/props.ts','src/cartography/world.json']},
 actor=dict(bones=len(joints),clips=clips,triangles=tris),stone=dict(id=stone['id'],model=stone['model'],position=xyz,scale=stone['scale'],yaw=stone['yaw'],vertices=len(points),uniquePositions=len(set(map(tuple,wp))),triangles=len(triangles),edgesSharedTwice=len(edges),A=aabb,B=actual,eastExcessM=aabb[1][0]-actual[1][0])),indent=1,ensure_ascii=False))
else:
 # Recompute from actual recorded foot anchors. No synthetic colliders, physics calls or state writes.
 import gzip,base64
 root=Path(sys.argv[2]);summary={}
 for mode in ['approach-A','approach-B','approach-C','edge-A','edge-B','edge-C']:
  f=root/(mode+'.jsonl.gz.b64')
  data=gzip.decompress(base64.b64decode(f.read_bytes().strip(),validate=True))
  rows=list(map(json.loads,data.splitlines()))
  frames={r[1]:r for r in rows if r[0]=='frame'}
  walls={r[1]:r[2] for r in rows if r[0]=='wall'}
  sampled=[]
  steps=[50,51,63,64,79,135,140,156,161,194,225,314]if mode.startswith('approach')else[204,208,210,218,219,247,267,297,305,315,356]
  steps+=list(walls)[:1]
  for tick in sorted(set(steps)):
   if tick not in frames:continue
   r=frames[tick]
   sampled.append(dict(step=tick,anim=r[2],grounded=bool(r[7]),**measure(r[8:11])))
  contact=[]
  for step,hits in walls.items():
   for hit in hits:
    p=hit['point']
    contact.append(dict(step=step,point=p,shape=hit['shape'],modelDistance=near(p)))
  clearances={k:gap(v[8:11])for k,v in frames.items()}
  summary[mode]=dict(hash=sha(data),gapUpperCap=.10,closestStep=min(clearances,key=clearances.get),minSignedGap=min(clearances.values()),stepsWithin3cm=sum(abs(v)<.03 for v in clearances.values()),axesChecked=len(clearances),samples=sampled,firstWall=contact[:1],wallHits=len(contact),
    minWallDistance=min((h['modelDistance']for h in contact),default=None),maxWallDistance=max((h['modelDistance']for h in contact),default=None))
 print(json.dumps(summary,indent=1))
