"""Reduce private rows to counts and digests. No scene coordinates or player data exported."""
import csv,hashlib,io,json,math,sys,itertools
from pathlib import Path
from collections import Counter,defaultdict
from classify import src,part,is_rail,describe
assert __debug__
H=Path(sys.argv[1]).resolve();web=Path(sys.argv[2]).resolve();out=Path(sys.argv[3]).resolve()
D=H/'log2'
read=lambda p:json.loads(p.read_bytes())
sha=lambda b:hashlib.sha256(b).hexdigest()
digest=lambda o:sha(json.dumps(o,sort_keys=True,separators=(',',':')).encode())
def put(name,data):
 with (out/name).open('xb')as fp:fp.write(data.encode())
def js(n,v):put(n,json.dumps(v,ensure_ascii=False,indent=1)+'\n')
def table(name,header,rows):
 s=io.StringIO();w=csv.writer(s,lineterminator='\n')
 w.writerow(header.split());w.writerows(rows);put(name,s.getvalue())
raw=web/'v01f/return-closed.json';identity=sha(raw.read_bytes())
assert identity=='33c3546382de0fc80de75d4b37e500555c8a88d14a4898dff21b6969fe6b0868'
ru=read(raw)
ids={p['id']:(s['id'],p['role']) for s in ru['sections'] for g in s['partGroups']for p in g}
assert len(ids)==6439 and len(set(r for _,r in ids.values()))==96 and len(ru['physicalCaps'])==22
base=read(D/'run.json');V=read(D/'items.json')
F=read(H/'proof/shadow.json');W={x['id']:x for x in F['matrix']}
R={x['id']:x for x in V}
assert len(R)==len(V)==base['union']
assert base['rapier']=='0.17.3' and base['state']=='4862e3b54cb67bd2795c894850836fae39695540c1e3f699f4665d23997d2068'
for x in V:
 x['owner'],x['role'],x['use']=describe(x,ids);x['domain']='rail' if is_rail(x) else 'other'
 x['band']=W.get(x['id'],{}).get('band','out-of-probe')
 if x['owner']=='return':assert (x['use']=='stop')==(x['meta']in ru['physicalCaps'])
 assert x['tags'][:7]==[4294967295,4294967295,15,0,0,0,0]
shots={}
for item in base['snapshots']:
 n=item['n'];r=read(D/f'snapshot-{n}.json');assert item==r['snap']
 for k in ('ids','off','mask','f','l','eligible','protectedPins','sharedIDs','moved'):
  assert len(set(r[k]))==len(r[k]);r[k]=set(r[k])
 assert len(r['ids'])==item['registered'] and len(r['rb'])==item['bodies']==627
 assert r['f']=={i for i in r['ids'] if R[i]['owner']=='forge'} and r['l']==r['f']-r['off']
 assert r['protectedPins']<=r['l'] and r['mask']<=r['eligible'] and r['mask'].isdisjoint(r['f']|r['off'])
 assert item['steps']==item['restored']==item['stepsMasked'] and item['bypass']==0 and item['buffers']==[True,True]
 assert len(r['ids']-r['mask']-r['off'])==item['solverEnabled'] and item['masked']==len(r['mask'])
 assert len(r['off']-r['f'])==5 and all(R[i]['role']=='boarding-gate'for i in r['off']-r['f'])
 assert len(r['f'])==7784 and len(r['sharedIDs'])==319
 assert sum(b['pieces'] for b in r['rb'])==sum(R[i]['motion']!='fixed'for i in r['ids'])
 shots[n]=r
A=shots[7];B=shots[44]
assert {R[i]['meta']for i in A['ids'] if R[i]['owner']=='return'}==set(ids)
assert set(W)=={i for i in A['ids']-A['off']|A['f']if R[i]['motion']=='fixed' and R[i]['owner']!='stream'}
assert (A['ids']^B['ids'])=={i for i in A['ids']|B['ids'] if R[i]['owner']=='stream'}
fixed=A['ids']&B['ids'];assert len(fixed)==19588
assert all(fixed<=t['ids']for t in shots.values())
# Direct returns from authored source expressions only. A hit is positive evidence.
hits=read(D/'hits.json');counts=defaultdict(Counter);calls=Counter()
phases='boot spawn surface jump crystal underground'.split()
for name,entries in hits:
 for i,freq in entries:
  counts[i].update(freq)
  for phase,num in freq.items():calls[(name,R[i]['owner']if i in R else 'not-in-checkpoints',phase)]+=num
table('observed-hits.csv','source method owner phase positiveReturns',[(*k[0].split(' '),*k[1:],n)for k,n in sorted(calls.items())])
flags='floor noFloor headroom down support dual blockHit block cameraHit camera'.split()
def sumRow(a):
 def states(t):
  j=t['ids']&a
  return [len(j),len(j-t['off']),len(j&t['mask']),len(j-t['off']-t['mask']),len(j&t['l'])]
 w=[W[i] for i in a if i in W]
 ev=[sum(bool(v.get(k))for v in w)for k in flags]
 impact=sum(any(v.get(k)for k in ('noFloor','support','block','camera'))for v in w)
 c=sum((counts[i]for i in a),Counter())
 return [*states(A),*states(B),len(w),*ev,impact,c['boot'],sum(c.values())-c['boot']]
suffix='grassReg grassOn grassMask grassSolve grassForge crystalReg crystalOn crystalMask crystalSolve crystalForge tested '+' '.join(flags)+' anyEffect hitsBoot hitsRun'
def group(fields,keys=A['ids']|B['ids']):
 groups=defaultdict(set)
 for i in keys:
  x=R[i];g=tuple(src(x)if k=='source'else x[k] for k in fields.split())
  groups[g].add(i)
 return {k:sumRow(v)for k,v in sorted(groups.items())}
for file,fields in [('owners','domain owner'),('uses','domain use'),('strata','domain band'),('roles','domain owner source use role motion shape')]:
 z=group(fields)
 assert sum(v[0]for v in z.values())==19636 and sum(v[5]for v in z.values())==19662
 table(file+'.csv',fields+' '+suffix,[(*k,*v)for k,v in z.items()])
def bodies(t):
 z=Counter()
 for v in t['rb']:
  z[(src(v),v['motion'],v['pieces'],v['enabled'])]+=1
 return z
b=bodies(A);assert all(b==bodies(t)for t in shots.values())
table('bodies.csv','source mode attached enabled bodies colliders',[(*k,v,v*k[2])for k,v in sorted(b.items())])
table('route.csv','callback stepDelta totalSteps registered bodies forgeActive enabled mask solveEnabled queries fullIndexes scans plans grounded capsule anim hp busy mounted bypass',
 [[r[0],r[3]-(base['rows'][j-1][3]if j else 0),r[3],r[7],(627 if r[0] in shots else ''),r[6],(shots[r[0]]['snap']['enabled']if r[0] in shots else ''),next((v['masked']for v in base['snapshots']if v['n']==r[0]),''),next((v['solverEnabled']for v in base['snapshots']if v['n']==r[0]),''),*r[4:6],*r[8:10],*r[13:]]for j,r in enumerate(base['rows'])])
# All 8 measured corners in the plate frame. Same actual rotation, same static/filter state,
# also compare the spherical margin used in the sealed cell implementation.
p=sorted((R[i]for i in A['ids']if R[i]['role']=='end-plate'),key=lambda x:x['id'])
bolts=sorted((R[i]for i in A['ids']if R[i]['role']=='end-bolt'),key=lambda x:x['id'])
assert len(p)==386 and len(bolts)==772
def margin(b,t):
 q0=t['Q'];l=math.hypot(*q0);x,y,z,w=[v/l for v in q0]
 a,d,e=[j-k for j,k in zip(b['p'],t['p'])]
 offset=[a*(1-2*(y*y+z*z))+d*2*(x*y+w*z)+e*2*(x*z-w*y),a*2*(x*y-w*z)+d*(1-2*(x*x+z*z))+e*2*(y*z+w*x),a*2*(x*z+w*y)+d*2*(y*z-w*x)+e*(1-2*(x*x+y*y))]
 checks=[[p-abs(v+kk*r)for p,v,kk,r in zip(t['half'],offset,k,b['half'])]for k in itertools.product((-1,1),repeat=3)]
 return list(map(min,zip(*checks)))+[math.hypot(*t['half'])-math.hypot(*b['half'])-math.hypot(a,d,e)]
corners=[];omit=set()
for j,u in enumerate(bolts):
 v=p[j//2];assert u['id']==v['id']+1+j%2
 assert u['shape']==v['shape']=='Cuboid' and u['motion']==v['motion']=='fixed' and u['Q']==v['Q'] and u['tags']==v['tags']
 m=margin(u,v);assert min(m)>.0005
 same=all(math.floor(a/6)==math.floor(b/6) for a,b in zip(u['p'],v['p']))
 if same:omit.add(u['id'])
 corners.append([j,j//2,int(same),*[round(q*1000,6)for q in m]])
assert len(omit)==755 and all(not(omit&t['l'])for t in shots.values())
assert not any(counts[i] for i in omit)
assert all(not any(W[i].get(k)for k in flags)for i in omit)
table('containment.csv','boltOrdinal plateOrdinal sameCell marginXmm marginYmm marginZmm sphereMarginMm',corners)
def exact(t):
 return Counter(digest([R[i].get(k) for k in ('p','Q','half','mesh','shape','tags')])for i in t['ids']if R[i]['motion']=='fixed' and R[i]['shape']!='HeightField')
# Explicitly limited to identical translated/rotated parameters and mesh byte sequences.
duplicates={n:sum(v-1 for v in exact(t).values())for n,t in ((7,A),(44,B))}
details={k:base[k]for k in ['manifest','state','assetSet','probes','missing','snapshots','indexCalls','index','rapier','union','taggedAcrossAllWorlds']}
details.update(dict(census=read(H/'census/trace-build.json'),returnSHA=identity,archiveRoles=len(set(x[1]for x in ids.values())),
 shadow=F['counts'],identicalFixedExceptHeightfields=duplicates,allEnabledFlags=dict(collision=4294967295,solver=4294967295,activeTypes=15,sensors=0,hooks=0,events=0),
 fixedRosterExcludingTerrain=len(fixed),sameCell=len(omit),retainedBoundary=772-len(omit),cornerMinMm=list(map(min,zip(*(r[3:]for r in corners)))),
 step24Warp={k:base['jump'][k]for k in ('before','after')},layerMaskRelease=[src(R[i])for i in sorted(A['mask']-B['mask'])],
 privateDigests={q.name:sha(q.read_bytes())for q in [D/'items.json',D/'hits.json',H/'proof/shadow.json',*sorted(D.glob('snapshot-*.json'))]}))
js('catalog.json',details)
print('checked',details['cornerMinMm'],duplicates)
