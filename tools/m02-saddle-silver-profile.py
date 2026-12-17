"""Constrained profile survey, not automatically approved construction.
Native 1 m terrain grid, physical pinned tangent, footprints and old features.
Horizontal candidates always detour the retired direct attempt. Run final
Forge checks on exact continuous host, not this screening interpolation.
"""
import json,sys,hashlib,math,itertools
from pathlib import Path
import os
import numpy as np
from scipy.interpolate import CubicSpline,RegularGridInterpolator
from scipy.optimize import linprog
from scipy.spatial import cKDTree

data_path,out_path=map(Path,sys.argv[1:3])
raw=data_path.read_bytes(); d=json.loads(raw); g=d['grid']
targetProof=os.environ.get("WS_SURVEY_EARLY_WEST_PORT","")
fullLink=bool(targetProof)
conservativePortals=os.environ.get("WS_PORTAL_FOOTPRINT_BUFFER")=="fixed"
extraOld=[]
if fullLink:
 checkpoint=json.loads(Path(targetProof).read_bytes())
 endpoint=checkpoint["port"]
 assert not endpoint["authorized"] and endpoint["gaugeM"]==1.06 and checkpoint["testStatus"]["native"]=="PASS"
 geometry=Path("studio/examples/m02/silver-saddle-early-west.candidate.json")
 assert hashlib.sha256(geometry.read_bytes()).hexdigest()==endpoint["geometrySha256"]
 for e in json.loads(geometry.read_bytes())['edges']:
  q,r,u,v=np.array(e['points'])
  for t in np.linspace(0,1,30):extraOld.append(((1-t)**3*q+3*t*(1-t)**2*r+3*t*t*(1-t)*u+t**3*v).tolist())
 d['to']={'id':endpoint['id'],'xyz':endpoint['position'],'tangent':endpoint['forward'],'cap':endpoint['actualCapId']}
A=np.array(d['from']['position']); B=np.array(d['to']['xyz'])
F=np.array(d['from']['forward']); G=-np.array(d['to']['tangent'])
A2=A[[0,2]];B2=B[[0,2]]
F2=F[[0,2]]/np.linalg.norm(F[[0,2]]);G2=G[[0,2]]/np.linalg.norm(G[[0,2]])
g0=F[1]/np.linalg.norm(F[[0,2]]);g1=G[1]/np.linalg.norm(G[[0,2]])
zxs=(np.arange(g['z0'],g['z1']+1),np.arange(g['x0'],g['x1']+1))
sample=np.array(d['samples'],dtype=float).reshape((len(zxs[0]),len(zxs[1]),10))
def grid_interp(k,method="linear",default=np.nan):
 return RegularGridInterpolator(zxs,np.nan_to_num(sample[:,:,k],nan=default),method=method,bounds_error=False,fill_value=np.nan)
height,road=grid_interp(0),grid_interp(1)
reserve,open_cave,wet,cave_floor,cave_top=grid_interp(3,'nearest'),grid_interp(9,'nearest'),grid_interp(5,'nearest',-999.),grid_interp(7,'nearest',-999.),grid_interp(8,'nearest',-999.)
case=os.environ.get("WS_SURVEY_RESEAT_398","")
if case:
 src=Path(case); state=json.loads(src.read_text()); v=state['display']; old=v['historicalRow']
 assert v['plot']==398 and old==[-56.1822,-55.27512,1.19678,1.00401,0]
 assert state.get("transplant") is True and state.get("cart",{}).get("reached") is True and v.get('renderSweep',{}).get('contact')==0
 assert state['gauge']==1.06 and state['source']['terrain']==d['pins']['terrain']
 root=next(p for p in d['plants'] if p['id']=='tree.398')
 assert np.linalg.norm(np.array(v['next'])-np.array(v['prior']))<7.0
 root.update(x=v['next'][0],y=v['next'][1],z=v['next'][2])
 seatSeal=hashlib.sha256(src.read_bytes()).hexdigest()
else:seatSeal=None
roots=np.array([[q['x'],q['z'],q['y'],q['roots'],q['h'],q['r']]for q in d['plants']])
rocks=np.array([[q['x'],q['z'],q['y'],q['r'],q['h'],q['r']]for q in d['rocks']])
old=np.array([p for r in d['oldRail'] for p in r['rows']]+extraOld)
old_near=cKDTree(old[:,[0,2]])
negative_breakdown={}
def refuse(label):
 negative_breakdown[label]=negative_breakdown.get(label,0)+1
 return None

def dedupe(values):
 last=None
 for v in values:
  if last!=v:yield v
  last=v

def normalize(v):return v/np.linalg.norm(v)
def left(v):return np.array([-v[1],v[0]])
def heading(n):return np.array([math.cos(n),math.sin(n)])
def straight(a,b):
 return dict(p=a.tolist(),q=b.tolist(),x=normalize(b-a).tolist(),d=float(np.linalg.norm(b-a)),radius=None)
def curve(a,u,turn,radius):
 n=math.atan2(u[1],u[0]);v=heading(n+turn);sgn=np.sign(turn)
 center=a+sgn*radius*left(u);b=center-sgn*radius*left(v)
 return dict(p=a.tolist(),q=b.tolist(),x=u.tolist(),end=v.tolist(),d=abs(turn)*radius,
             radius=radius,turn=turn,center=center.tolist())
def reverse(part):
 return (straight(np.array(part['q']),np.array(part['p'])) if part['radius'] is None else
        curve(np.array(part['q']),-np.array(part['end']),-part['turn'],part['radius']))
def make_tail(radius=7.25,tail_straight=4.):
 U=-G2
 alpha=math.atan2(U[1],U[0]);p=curve(B2,U,math.pi/2-alpha,radius)
 q=straight(np.array(p['q']),np.array(p['q'])+[0,tail_straight])
 r=curve(np.array(q['q']),np.array([0.,1.]),math.pi/2,8.)
 return [reverse(x) for x in [r,q,p]]
def with_fillets(W,R=8.0):
 work=[];last=W[0]
 for i,p in enumerate(W[1:-1],start=1):
   a=normalize(p-W[i-1]);b=normalize(W[i+1]-p)
   turn=math.atan2(a[0]*b[1]-a[1]*b[0],np.dot(a,b))
   if abs(turn)<.01:continue
   trim=R*math.tan(abs(turn)/2)
   start=p-trim*a
   if np.dot(start-last,a)<.20 or np.linalg.norm(W[i+1]-p)<trim+.30:return None
   if np.linalg.norm(start-last)>.015:work.append(straight(last,start))
   v=curve(start,a,turn,R);work.append(v);last=np.array(v['q'])
 if np.dot(W[-1]-last,normalize(W[-1]-W[-2]))<.2:return None
 work.append(straight(last,W[-1]));return work
def inspect_piece(rows,s):
 ends=np.cumsum([r['d'] for r in rows]);pos=np.zeros((len(s),2));tangent=pos.copy()
 for i,row in enumerate(rows):
  q=(s<=ends[i]+1e-9)&(s>(ends[i-1]+1e-9) if i>0 else np.ones(len(s),bool))
  if not np.any(q): continue
  u=s[q]-(0 if i==0 else ends[i-1]);start=np.array(row['p']);forward=np.array(row['x'])
  if row['radius'] is None:pos[q]=start+u[:,None]*forward;tangent[q]=forward
  else:
   sg=np.sign(row['turn']);theta=math.atan2(forward[1],forward[0])+sg*u/row['radius']
   v=np.column_stack((np.cos(theta),np.sin(theta)))
   pos[q]=np.array(row['center'])-sg*row['radius']*np.column_stack((-v[:,1],v[:,0]))
   tangent[q]=v
 return pos,tangent
def trace(family,W,mode,tail_R,tail_straight,starter=8.5):
 if fullLink:
  start=curve(A2,F2,-math.pi/4,8.)
  p=np.array(start['q'])
  final=curve(B2,-G2,math.pi/2,tail_R)
  T=np.array(final['q'])
  W=np.vstack((p,p+[starter,0],W,T+[0.,-tail_straight],T))
  prefix=[start];tail=[reverse(final)]
 else:
  tail=make_tail(tail_R,tail_straight)
  T=np.array(tail[0]['p'])
  W=np.vstack((A2,A2+starter*F2,W,[T[0]-8.0,T[1]],T))
  prefix=[]
 base=with_fillets(W)
 if not base:return refuse("horizontal run too short for a true fillet")
 parts=prefix+base+tail;L=sum(p['d'] for p in parts);s=np.linspace(0,L,max(230,round(L*2)))
 if L<(115 if fullLink else 126):return refuse("insufficient detour and road separation")
 if L>246:return refuse("excessive detour")
 m,md=inspect_piece(parts,s)
 Radius=min(row['radius'] for row in parts if row['radius'] is not None)
 norm=np.column_stack((-md[:,1],md[:,0]))
 def row(v):return (m[:,None,:]+norm[:,None,:]*np.asarray(v)[None,:,None])[:,:,::-1]
 span=row([-2.15,-1.36,-.65,0,.65,1.36,2.15])
 M=height(span);hmin=np.min(M,axis=1);hmax=np.max(M,axis=1);h0=M[:,3]
 if not np.isfinite(M).all():return refuse("outside genuine sampling grid")
 if np.any(reserve(span)>.5) or np.any(open_cave(span)>.5):return refuse("legacy reserve or open cave")
 Q=np.min(road(span),axis=1)
 receiver=(s>L-8.0)&(not fullLink)
 narrowRoad=np.min(road(row([-1.175,0,1.175])),axis=1)
 centerRoad=road(row([0]))[:,0]
 if not fullLink and (np.min(narrowRoad[receiver])<1.51 or np.min(centerRoad[receiver])<2.62):
  return refuse("receiving arc does not preserve the actual old walking core")
 # Old route path never regraded. At the cap the existing 2.35 m deck
 # flanks the roadway; for this short tangent-fit the new deck must have
 # dry piers on the opposite side and no pier within the original shoulder.
 # Exact occupied cross-section/clearance will be validated independently.
 cross=(Q<2.45)&~receiver; water=np.max(wet(span),axis=1)
 if any(cross[:10]) or any(cross[-10:]):return refuse("approach conflicts with old road")
 if not fullLink and not any(cross):return refuse("expected original ring road witness not crossed")
 nn=old_near.query(m)[0]
 if np.any((s>=3.)&(s<=L-3.)&(nn<2.6)):return refuse("legacy rail corridor")
 # Version 1 shields root and stone support. Optimizer may grade ordinary
 # earth only. Trees close in XZ require fully retained cover OR vertical
 # bypass above their existing crown; rock may not be buried by plan.
 def clash(T,width=1.30,column=3):
  dd=np.linalg.norm(m[:,None,:]-T[None,:,:2],axis=2)
  return dd<(T[None,:,column]+width)
 tree=clash(roots,2.65 if conservativePortals else 1.30); stone=clash(rocks,2.65 if conservativePortals else 1.30); obj=tree.any(axis=1)|stone.any(axis=1)
 stems=clash(roots,1.21,5);stones=clash(rocks,1.21,5)
 body=stems.any(axis=1)|stones.any(axis=1)
 needsBuried=(tree&stems.any(axis=0)[None,:]).any(axis=1)|(stone&stones.any(axis=0)[None,:]).any(axis=1)
 shoulder=obj&~needsBuried
 blocked=tree.sum(axis=1)+stone.sum(axis=1)
 bmode=mode[0]; objectMode=mode[1]
 if objectMode=="avoid" and any(obj):return refuse("root or stone avoidance")
 # Y interval for native surface never includes automatic broad fill.
 # Above old roads use a clear 2.9m walking aperture and .6m girder.
 lower=hmax-(14.0 if fullLink else 5.0);upper=hmin+11.
 if bmode=="bore":upper[cross]=np.minimum(upper[cross],hmin[cross]-4.40)
 else:lower[cross]=np.maximum(lower[cross],hmax[cross]+3.55)
 cp=np.max(cave_top(span),axis=1)
 hasCave=cp>-500
 lower[hasCave]=np.maximum(lower[hasCave],cp[hasCave]+1.90)
 waterway=water>-100
 lower[waterway]=np.maximum(lower[waterway],water[waterway]+1.3)
 if any(obj):
  tlow=np.min(np.where(tree,roots[None,:,2],1000.),axis=1)
  rlow=np.min(np.where(stone,rocks[None,:,2],1000.),axis=1)
  thigh=np.max(np.where(tree,roots[None,:,2]+roots[None,:,4],-1000.),axis=1)
  rhigh=np.max(np.where(stone,rocks[None,:,2]+rocks[None,:,4],-1000.),axis=1)
  if objectMode=="bore":upper[obj]=np.minimum(upper[obj],np.minimum(tlow,rlow)[obj]-4.55)
  elif objectMode=="bridge":lower[obj]=np.maximum(lower[obj],np.maximum(thigh,rhigh)[obj]+.9)
  elif objectMode=="offset-bent":
   # Keep all foundations out of protected roots or rock. Side bents and
   # minimum native swept clearance still require independent proofs.
   lower[shoulder]=np.maximum(lower[shoulder],hmax[shoulder]+.46)
   lower[body]=np.maximum(lower[body],np.maximum(thigh,rhigh)[body]+.62)
  elif objectMode=="offset-and-bore":
   # A retained tree receives one uniform crossing policy across its entire
   # root zone. Partial over/under commands on adjacent samples are invalid.
   lower[shoulder]=np.maximum(lower[shoulder],hmax[shoulder]+.46)
   upper[needsBuried]=np.minimum(upper[needsBuried],np.minimum(tlow,rlow)[needsBuried]-4.55)
  elif objectMode=="all-root-cover":upper[obj]=np.minimum(upper[obj],np.minimum(tlow,rlow)[obj]-4.55)
  elif objectMode=="road-only-diagnostic":pass
 if np.any(lower>upper):return refuse("incompatible vertical protection")
 nodes=np.linspace(0,L,int(L/5.5)+1)
 initial=np.zeros(len(nodes));initial[0]=A[1]; initial[-1]=B[1]
 spanlen=len(nodes)-2;columns=np.eye(len(nodes))[:,1:-1]
 cs=CubicSpline(nodes,initial,bc_type=((1,g0),(1,g1)))
 M0=CubicSpline(nodes,columns,bc_type=((1,np.zeros(spanlen)),(1,np.zeros(spanlen))))
 Y=cs(s); V=cs(s,1); C=cs(s,2); D=M0(s); S=M0(s,1); C2=M0(s,2)
 sub=np.arange(0,len(s),4);nn2=len(sub)
 I=np.eye(nn2);Z=np.zeros((len(s),nn2));desired=h0+.58
 # A stable continuous cubic profile. Full max-grade/curve checks after
 # reconstruction, plus later Exact Forge proof.
 lows=np.r_[-lower+Y,upper-Y,.158-V,.158+V,.031-C,.031+C,
   desired[sub]-Y[sub],-desired[sub]+Y[sub]]
 mat=np.vstack([np.c_[-D,Z],np.c_[D,Z],np.c_[S,Z],np.c_[-S,Z],
   np.c_[C2,Z],np.c_[-C2,Z],np.c_[D[sub],-I],np.c_[-D[sub],-I]])
 opt=linprog(np.r_[np.zeros(spanlen),np.ones(nn2)],A_ub=mat,b_ub=lows,
   bounds=[(None,None)]*spanlen+[(0,None)]*nn2,method="highs")
 if not opt.success:return refuse("vertical grade / legacy clearance infeasible")
 heights=initial+columns@opt.x[:spanlen];v=cs(s)+D@opt.x[:spanlen]
 typ=np.where(v-hmin>2.7,"bridge",np.where(v<hmax-.42,"cut","grade"))
 typ[(v<hmin-3.99)&(typ=="cut")]="bore"
 typ[cross]="bore" if bmode=="bore" else "bridge"
 if objectMode=="bore":typ[obj]="bore"
 if objectMode=="bridge":typ[obj]="bridge"
 if objectMode in ("offset-bent","offset-and-bore"):
  typ[shoulder]="bridge"
  typ[needsBuried]="bridge" if objectMode=="offset-bent" else "bore"
 if objectMode=="all-root-cover":typ[obj]="bore"
 section_list=[]
 for name in ('bore','bridge','cut','grade'):
   ids=np.flatnonzero(typ==name)
   if not len(ids):continue
   groups=np.split(ids,np.where(np.diff(ids)>1)[0]+1)
   section_list.extend(dict(part=name,lo=float(s[i[0]]),hi=float(s[i[-1]]),
      maxFoundationM=float(max(v[i]-hmin[i])),maxExcavationM=float(max(hmax[i]-v[i])),
      road=bool(np.any(cross[i])),oldObjects=int(sum(blocked[i]))) for i in groups)
 qloop=sorted(section_list,key=lambda x:x['lo']);pieces={q:round(float(sum(typ==q)*L/(len(s)-1)),3) for q in ('bore','bridge','cut','grade')}
 # Discourage expensive construction and transitions; topology remains a candidate.
 score=pieces['bore']*4.7+pieces['bridge']*2.2+pieces['cut']*1.5+pieces['grade']+.4*L+len(section_list)*.9
 return dict(family=family,method=bmode,oldObjectMode=objectMode,bodyOverlapM=float(sum(body)*L/(len(s)-1)),score=score,lengthM=float(L),radiusM=float(Radius),
   grade=float(max(abs(V+S@opt.x[:spanlen]))),anchorsXZ=W.tolist(),horizontal=parts,elevationS=nodes.tolist(),elevationY=heights.tolist(),
   portGrades=[float(g0),float(g1)],segments=qloop,piecesM=pieces,roadM=[float(s[cross][0]),float(s[cross][-1])] if any(cross) else [],
   receiverLateralMinRoad=float(min(narrowRoad[receiver])) if any(receiver) else None,receiverCenterMinRoad=float(min(centerRoad[receiver])) if any(receiver) else None,
   receiverWidthM=2.35,receiverArcRadiusM=tail_R,
   exactWalkingCoreGateM=1.51,
   raisedAboveRoadMinM=float(min((v-hmax)[cross])) if any(cross) else None,coverUnderRoadMinM=float(min((hmin-v)[cross])) if any(cross) else None,
   wetCount=int(sum(waterway)),caveCrossCount=int(sum(hasCave)),
   nearRootM=float(sum(obj)*L/(len(s)-1)),pointEnvelope=np.c_[s,m[:,0],v,m[:,1],hmin,hmax,Q].round(5).tolist())

families={
 "east lee shoulder":[[-110,-127],[-90,-104],[-83,-78],[-83,-59],[-83,-44]],
 "central rock bypass":[[-113,-126],[-102,-103],[-96,-79],[-89,-60],[-83,-45]],
 "west shelf detour":[[-124,-122],[-121,-100],[-114,-76],[-101,-62],[-88,-49]],
 "east high bridge":[[-107,-131],[-85,-111],[-64,-95],[-63,-70],[-75,-56],[-84,-48]],
 "s-shape shoulder":[[-112,-126],[-91,-114],[-76,-94],[-80,-75],[-92,-60],[-87,-46]],
 "western granite apron":[[-110,-126],[-104,-103],[-108,-80],[-99,-62],[-87,-47]]
}
runs=[]
if fullLink:
 for x0,x1,x2,x3 in itertools.product(([-108,-106,-104,-102,-100,-98,-96] if conservativePortals else [-116,-112,-108,-104,-100]),[-112,-108,-104,-100,-96],[-112,-108,-104,-100],[-111,-107,-103,-99,-94]):
   W=np.array([[x0,-130],[x1,-111],[x2,-89],[x3,-74]],dtype=float)
   for mode in [("overpass","offset-bent"),("overpass","offset-and-bore"),("overpass","all-root-cover"),("overpass","road-only-diagnostic")]:
    r=trace("east bore to fern-free receiving curve "+str((x0,x1,x2,x3)),W,mode,7.4,10.,starter=6.)
    if r:runs.append(r)
elif seatSeal:
 # Bypass the other trees in the terrain, do not issue moving requests.
 # Local lead-in variation is independent from the old ring road crossing.
 for start,nx,mx,cx in itertools.product([4.8,6.6],[-126,-123,-120,-116,-112],[-104,-101,-98,-95],[-92,-89,-86,-83]):
  W=np.array([[nx,-126],[mx,-102],[cx,-79],[-83,-61],[-79,-45]],dtype=float)
  for mode in itertools.product(("overpass","bore"),("offset-bent","offset-and-bore","road-only-diagnostic")):
   r=trace("ridge sheltered spur "+str((start,nx,mx,cx)),W,mode,7.1,2.0,starter=start)
   if r:runs.append(r)
else:
 for name,W in families.items():
  for ox,oz,tail_R,st in itertools.product([-5,0,5],[-4,0,4],[6.8,7.25,8.0],[2.,5.,8.]):
   variant=(np.array(W,dtype=float)+np.array([ox,oz])).tolist()
   for mode in itertools.product(("overpass","bore"),("offset-bent","offset-and-bore","road-only-diagnostic")):
    r=trace(name+" / "+str((ox,oz,tail_R,st)),variant,mode,tail_R,st)
    if r:runs.append(r)
runs.sort(key=lambda x:x['score'])
only=[r for r in runs if r['oldObjectMode']=="road-only-diagnostic"]
runs=[r for r in runs if r['oldObjectMode']!="road-only-diagnostic"]
fixture=dict(schema="windstars.m02.saddle-silver-profile.v1",survey=hashlib.sha256(raw).hexdigest(),
             nativePins=d['pins'],optionalExactTree398SeatProof=seatSeal,optionalWestPortProof=hashlib.sha256(Path(targetProof).read_bytes()).hexdigest() if fullLink else None,fromPort=d['from']['id'],toPort=d['to']['id'],fromCap=d['from']['cap'],toCap=d['to']['cap'],
             slopeLimit=.16,turnLimitM=6.75,obstaclesExamined={k:len(d[k]) for k in ('plants','rocks','oldRail')},
             rejected=negative_breakdown,found=len(runs),winners=runs[:24] if conservativePortals else runs[:12],ignoreVegetationDiagnostics=only[:8],constructedM=0,phase="screened; requires exact-geometry Forge")
with out_path.open("x") as f:json.dump(fixture,f,separators=(',',':'))
for r in runs[:12]:
 print(r['family'],r['method'],r['oldObjectMode'],round(r['lengthM'],2),round(r['radiusM'],2),r['roadM'],r['piecesM'],r['raisedAboveRoadMinM'],r['coverUnderRoadMinM'])
print(negative_breakdown,"feasible",len(runs))

for r in only[:4]:print("ROAD ONLY (NOT BUILDABLE)",r["family"],r["method"],r["lengthM"],r["piecesM"],r["roadM"],r["nearRootM"])
