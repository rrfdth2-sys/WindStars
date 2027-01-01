"""878 production observations only. The 876 name table identifies functions, NEVER counts.
Run in a fresh QA output directory with Python assertions, NumPy and SciPy."""
import csv,sys,io,json,hashlib,itertools,collections,os,subprocess,math
from pathlib import Path
from collections import defaultdict,Counter
from itertools import product
import numpy as np
from scipy.spatial import cKDTree, ConvexHull
from scipy.spatial.transform import Rotation
assert __debug__
here=Path(__file__).resolve().parent
old=here.parent/'p0-876-terrain-solver-20270101'
sha=lambda b:hashlib.sha256(b).hexdigest()
def bytes_for(p):
 if p.is_file():return p.read_bytes()
 if p.suffix!='.json' or p.parent!=run:raise FileNotFoundError(p)
 import lzma
 return lzma.decompress(p.with_suffix('.json.xz').read_bytes())
read=lambda p:json.loads(bytes_for(p))
assert sha((old/'classify.py').read_bytes())=='ab3a8fed0e9d7a7a32b9ef331ba5f8f48e2eb42af21f59c312ff1fa93ca5c435'
sys.path.insert(0,str(old))
from classify import describe as historic
play,src,run,out=map(lambda p:Path(p).resolve(),sys.argv[1:5])
path=play/'web/v01f/return-closed.json'
assert sha(path.read_bytes())=='33c3546382de0fc80de75d4b37e500555c8a88d14a4898dff21b6969fe6b0868'
ids={p['id']:(s['id'],p['role'])for s in read(path)['sections']for g in s['partGroups']for p in g}
assert len(ids)==6439
siteMap={row['binding']:row['source876']for row in csv.DictReader(open(here/'bindings.csv'))}
assert len(siteMap)==107
def classify(o):
 key=o.get('via',o['loc'])
 name=siteMap[key];meta=o.get('meta')
 if name.startswith('p0-playable-forge:'):
  return ('forge',meta,{'buffers':'stop','civil':'sealed-civil','solidTrack':'sealed-track','walkMesh':'walk-bed','railStrip':'running-head'}[meta])
 if name.startswith('m02-transfer-native-fixture:'):
  t=meta[0]
  role='seven-straights' if meta[2] else ('bed-other' if t=='bed' else t)
  if meta[2]:assert t=='bed'
  return ('exchange',role,{'steel':'running-head','deck':'walk-bed','bed':'walk-bed','support':'civil-support','walk':'walk-bed','tie':'walk-bed','pier':'civil-support','stringer':'civil-support','bumper':'stop','vehicle':'vehicle','receiver-closed':'stop'}[t])
 if name=='physics:214':return 'props','prop-'+o['shape'],'impulse-prop'
 if name.startswith('m02-intertie-switch:76'):return 'intertie',meta.split('.')[-1],'interlock'
 return historic({**o,'loc':name,'via':name},ids)
def csvout(name,keys,data):
 with (out/name).open('x') as f:
  w=csv.writer(f,lineterminator='\n');w.writerow(keys.split());w.writerows(data)
def js(name,x):
 with (out/name).open('x')as f:f.write(json.dumps(x,ensure_ascii=False,indent=1)+'\n')
def signature(rows):
 h=hashlib.sha256()
 for k,v in sorted(rows.items()):h.update(k.encode()+b'\0'+v+b'\0')
 return h.hexdigest()
def current():
 stuff={}
 for p in src.iterdir():
  if p.name=='node_modules':continue
  assert not p.is_symlink()
  for f in ([p]if p.is_file()else p.rglob('*')):
   assert not f.is_symlink()
   if f.is_file():stuff[f.relative_to(src).as_posix()]=f.read_bytes()
 assert len(stuff)==878
 code=signature(stuff)
 assert code=='60324d9f6141d3f3eec49150504e12092735899e57c7536342d22e2b51e68041'
 web=subprocess.check_output(['node','play.mjs','--verify'],cwd=play,text=True).strip()
 assert web=='OK 101 4599d12e3a3eeb3afeca38e49fab5e29e6da3d33bab5d6d58dc8f2110919608f'
 return dict(source=code,count=len(stuff),entry=web,files={k:sha(v)for k,v in stuff.items()if k in ['src/physics.ts','src/world/sealed-cells.ts','src/world/solver-regions.ts','src/world/scenery.ts','src/world/caverns.ts','src/water/stone.ts','src/cartography/m02-transfer-native-fixture.ts','src/cartography/m02-loaded-field-preview.ts','src/cartography/m02-return-shared-mesh.ts','src/world/rail-footing.ts','src/cartography/traffic.ts','src/valley.ts']or k.endswith(('/timber.ts','/rustic-probe.ts'))})
def geometry(r):
 return tuple(map(str,(r['motion'],r['shape'],r['p'],r['Q'],r.get('half'),r.get('mesh'),r.get('height'))))
def repeats(li):
 return sum(c-1 for c in Counter(li).values())
def screen(rows):
 # Sources are fixed and enabled at this step. AABB inclusion is necessary only.
 # For rounded mesh points use a generous 2mm outward inclusion tolerance.
 # Convex hulls over-estimate concave material and are never removal approval.
 eps=.002
 signs=np.array(list(product([-1.,1.],repeat=3)))
 shapes=[];excluded=Counter()
 for r in rows:
  if r['motion']!='fixed' or r['state']!='on':continue
  t=r['shape'];p=np.array(r['p']);Q=Rotation.from_quat(r['Q']).as_matrix();h=np.array(r.get('half',[]))
  if t=='Cuboid':v=(signs*h)@Q.T+p;radius=0
  elif t=='Cylinder':
   if abs(Q[1,1])<.9999999:excluded['inclined-cylinder']+=1;continue
   # Tangent points form an inscribed polygon. A surviving child may protrude.
   u=np.arange(16)*(math.pi/8);rim=np.column_stack((np.cos(u)*h[0],np.zeros(16),np.sin(u)*h[0]))
   v=np.vstack((rim+[0,h[1],0],rim-[0,h[1],0]))@Q.T+p;radius=h[0]
  elif t=='TriMesh' and 'pts'in r:v=np.array(r['pts']);radius=0
  else:excluded[t]+=1;continue
  lo,hi=v.min(0),v.max(0)
  shapes.append((r,t,p,Q,h,v,lo,hi,radius))
 center=np.array([(v[6]+v[7])/2 for v in shapes]);extent=np.array([(v[7]-v[6])/2 for v in shapes])
 tree=cKDTree(center)
 contained=[];touch=[];broad=0;skipped=0
 for i,(r,t,p,Q,h,v,lo,hi,rad)in enumerate(shapes):
  choices=tree.query_ball_point(center[i],np.linalg.norm(extent[i])+2*eps)
  ids=[j for j in choices if j!=i and (shapes[j][6]>=lo-eps).all()and(shapes[j][7]<=hi+eps).all()]
  broad+=len(ids)
  if t=='TriMesh'and ids:
   if np.linalg.matrix_rank(v-v[0],tol=.00001)!=3:
    skipped+=len(ids);continue
   planes=ConvexHull(v).equations
  for j in ids:
   s=shapes[j][0];u=shapes[j][5]
   if t=='Cuboid':margin=float(np.min(h-np.abs((u-p)@Q)))
   elif t=='Cylinder':
    w=(u-p)@Q
    margin=float(min(h[1]-np.max(np.abs(w[:,1])),rad-np.max(np.linalg.norm(w[:,[0,2]],axis=1))))
   else:margin=-float(np.max(u@planes[:,:3].T+planes[:,3]))
   if margin>=-eps:
    contained.append((s['id'],r['id'],round(margin,6)))
 # One-axis adjacent or overlapping boxes: ignore axis signs. Require aligned
 # frames, equal cross-section and filters, test all 3 possible longitudinal axes.
 # 2 mm lateral, .1 degree basis, 6 mm longitudinal gap are search tolerances.
 boxes=[x for x in shapes if x[1]=='Cuboid']
 by=defaultdict(list)
 for x in boxes:by[(x[0]['role'],tuple(x[0]['tags']))].append(x)
 for bucket in by.values():
  if len(bucket)<2:continue
  centers=np.array([z[2]for z in bucket]);sizes=np.array([z[4]for z in bucket]);rots=np.array([z[3]for z in bucket])
  ar=np.array(list(cKDTree(centers).query_pairs(2*float(sizes.max())+.01)),dtype=int)
  if not len(ar):continue
  ii,jj=ar.T
  mat=rots[ii].transpose(0,2,1)@rots[jj]
  parallel=(np.abs(np.diagonal(mat,axis1=1,axis2=2))>=math.cos(math.pi/1800)).all(axis=1)
  xy=np.abs(np.einsum('nij,ni->nj',rots[ii],centers[ii]-centers[jj]))
  sh=np.abs(sizes[ii]-sizes[jj]);gaps=xy-sizes[ii]-sizes[jj]
  for axis in range(3):
   others=[k for k in range(3)if k!=axis]
   ok=parallel & (xy[:,others]<=eps).all(axis=1)&(sh[:,others]<=eps).all(axis=1)&(gaps[:,axis]<=.006)
   for k in np.flatnonzero(ok):
    a,b=bucket[ii[k]][0],bucket[jj[k]][0]
    if xy[k,axis]<=abs(sizes[ii[k],axis]-sizes[jj[k],axis])+eps:continue
    touch.append((min(a['id'],b['id']),max(a['id'],b['id']),axis,round(float(gaps[k,axis]),5)))
 return dict(testable=len(shapes),excluded=dict(excluded),broad=broad,skipped=skipped,contained=sorted(contained),touch=sorted(touch))
def domain(o):return 'rail' if o['forge']or o.get('via',o['loc']).startswith('m02-') else 'other'
def label(x):return '/'.join(x['role'][:2])
def metrics(data):
 rows=data['rows'];by={r['id']:r for r in rows};s=data['snap'];pairs=data['pairs']
 assert len(by)==s['registered'] and len(pairs)==s['potential']
 for r in rows:r['role']=classify(r)
 states=Counter(x['state'] for x in rows)
 assert all(states[k]==s[k]for k in ['on','masked','forgeOff','elseOff'])
 assert s['on']+s['masked']==s['between']
 assert sum(x['forge']for x in rows)==s['forge']==7784
 assert s['guard']==2 and all(r['state']=='on'for r in rows if r['role'][2]=='stop' and r['forge'])
 assert len(set((a,b)for a,b,*_ in pairs))==len(pairs)
 inc=defaultdict(Counter);systems=Counter()
 for a,b,points,solver,imp in pairs:
  A,B=by[a],by[b]
  assert a<b and A['state']==B['state']=='on'
  sides='-'.join(sorted((A['motion'],B['motion'])))
  systems[sides]+=1
  for x in (a,b):
   inc[x]['pairs']+=1;inc[x]['contactPairs']+=bool(points);inc[x]['solverRows']+=solver
 assert sum(i['pairs']for i in inc.values())==2*len(pairs)
 seen=Counter()
 for f in rows:
  seen[f['id']]=Counter(dict(reg=1,**{f['state']:1},**inc[f['id']]))
  if f['state']=='on'and not inc[f['id']]['pairs']:seen[f['id']]['noPair']=1
  if f['forge']and f['state']=='on':seen[f['id']]['forgeActive']=1
 motion=Counter(x['motion']for x in rows if x['state']=='on')
 assert motion['kinematic']==624 and motion['dynamic']==18
 static=[x for x in rows if x['motion']=='fixed'];mesh=[x for x in static if x['shape']=='TriMesh']
 dups=dict(allInstance=repeats((geometry(x),str(x['tags']))for x in rows),fixedInstance=repeats((geometry(x),str(x['tags']))for x in static),fixedGeometry=repeats(geometry(x)for x in static),fixedMeshes=len(mesh),smallMeshes=sum('worldMesh'in x for x in mesh),smallRepeatedFacesets=repeats(x['worldMesh']for x in mesh if 'worldMesh'in x))
 stats=screen(rows)
 cont=stats.pop('contained');adj=stats.pop('touch')
 stats.update(inside=len(set(a for a,b,g in cont)),insidePairs=len(cont),insideClear=len(set(a for a,b,g in cont if g>.002)),alignedPairs=len(adj))
 return dict(site=s['site'],step=s['step'],onByMotion=dict(motion),pairTypes=dict(systems),duplicate=dups,scan=stats),by,seen,cont,adj
if __name__=='__main__':
 rec=read(run/'route.json');auth=current()
 assert rec['quality']==2 and not rec['adaptive'] and rec['plan']=='f0f692e4d82942f4a2c054827f15302ae0951a0a4b330f12e80ba9ad61f02413'
 fmt='reg forgeOff masked elseOff on forgeActive noPair pairs contactPairs solverRows'
 tables=defaultdict(list);summary=[];cnt=[];edges=[];names=set()
 for sample in rec['result']['snapshots']:
  site=sample['site'];p=run/(site+'.json')
  assert sha(bytes_for(p))==sample['ledger']
  data=read(p);m,by,seen,cont,adj=metrics(data);summary.append(m)
  assert data['snap']=={k:v for k,v in sample.items()if k!='ledger'}
  assert (m['scan']['testable']+sum(m['scan']['excluded'].values()))==m['onByMotion']['fixed']
  for name,group in [('owners',lambda x:(domain(x),x['role'][0],x['motion'])),('roles',lambda x:(domain(x),*x['role'],x['motion'],x['shape'])),('uses',lambda x:(domain(x),x['role'][2],x['motion']))]:
   blocks=defaultdict(Counter)
   for j,r in by.items():
    names.add(r.get('via',r['loc']));blocks[group(r)].update(seen[j])
   for k,v in sorted(blocks.items()):
    assert v['reg']==sum(v[key]for key in ['on','forgeOff','masked','elseOff'])
    tables[name].append([site,*k,*[v[key]for key in fmt.split()]])
  for a,b,g in cont:cnt.append([site,a,b,label(by[a]),label(by[b]),g])
  for a,b,k,g in adj:edges.append([site,a,b,label(by[a]),k,g])
  print(m,flush=True)
 assert set(siteMap)==names
 js('identity.json',auth);js('screen.json',summary)
 for name,head in [('owners','domain owner motion'),('roles','domain owner role use motion shape'),('uses','domain use motion')]:
  csvout(name+'.csv','site '+head+' '+fmt,tables[name])
 csvout('inside.csv','site child parent childRole parentRole marginM',cnt)
 csvout('aligned.csv','site a b role axis gapM',edges)
