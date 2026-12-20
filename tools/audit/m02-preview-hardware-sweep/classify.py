import argparse,json,math,pathlib
p=argparse.ArgumentParser();p.add_argument('scene');args=p.parse_args()
d=json.load(open(args.scene))
def bound_yaw(v,theta):
 x,y,z=v
 lo,hi=sorted((0,theta))
 def extrema(a,b):
  t=math.atan2(b,a)
  val=[a*math.cos(k)+b*math.sin(k) for k in [lo,hi]+[t+i*math.pi for i in range(-2,3) if lo<=t+i*math.pi<=hi]]
  return min(val),max(val)
 return [extrema(x,z),(y,y),extrema(z,-x)]
def intersects(a,b): return all(x[1]>=y[0] and y[1]>=x[0] for x,y in zip(a,b))
def forge_bounds(row):
 _,x,y,z,qx,qy,qz,qw,ex,ey,ez,*_=row
 m=[[1-2*(qy*qy+qz*qz),2*(qx*qy-qz*qw),2*(qx*qz+qy*qw)],
    [2*(qx*qy+qz*qw),1-2*(qx*qx+qz*qz),2*(qy*qz-qx*qw)],
    [2*(qx*qz-qy*qw),2*(qy*qz+qx*qw),1-2*(qx*qx+qy*qy)]]
 e=[sum(abs(v)*h for v,h in zip(r,(ex,ey,ez))) for r in m]
 return [[a-b,a+b] for a,b in zip((x,y,z),e)]
bounds=[]; records=[]
for g in d['groups']:
 px,py,pz=g['p']; qx,qy,qz,qw=g['q']
 assert max(abs(qx),abs(qz))<1e-6
 theta=2*math.atan2(qy,qw)
 assert abs(abs(theta)-.049)<1e-7
 for s in g['shapes']:
  assert s['enabled'] and not s['sensor'] and s['p']==g['p']
  v=s['vertices']; assert len(v)%3==0
  bb=[bound_yaw(v[i:i+3],theta) for i in range(0,len(v),3)]
  box=[(min(q[i][0] for q in bb)+c-.002,max(q[i][1] for q in bb)+c+.002) for i,c in enumerate((px,py,pz))]
  bounds.append(box)
  records.append(dict(vertices=len(bb),axis=theta,xyz=box,maxNominalArc=max(math.hypot(v[i],v[i+2])*abs(theta) for i in range(0,len(v),3))))
all_forge=[(x,forge_bounds(x)) for x in d['forge']]
hits=[x[0] for x,a in all_forge if any(intersects(a,b) for b in bounds)]
def separation(a,b):
 return math.sqrt(sum(max(0,x[0]-y[1],y[0]-x[1])**2 for x,y in zip(a,b)))
nearest=min(separation(a,b) for _,a in all_forge for b in bounds)
caps=[x for x in d['forge'] if x[-1]]
assert len(caps)==2 and all(x[-3] and not x[-2] for x in caps)
print(json.dumps(dict(status='SWEPT_TONGUE_QUERY_ONLY_NO_REMOVAL',swingArms=len(d['groups']),meshes=records,retainedCaps=len(caps),forgeCandidates=len(hits),nearestAabbSeparationM=nearest,forgeCount=len(d['forge']),omittable=0),indent=2))
