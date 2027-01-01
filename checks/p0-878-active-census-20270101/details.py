"""Reconcile the five solve-time rosters. Does not load a save, execute the game or change any collider."""
from reduce import *
def rows(p):return list(csv.DictReader(p.open()))
def digest(x):return sha(json.dumps(x,sort_keys=True,separators=(',',':')).encode())
def select(name,at):
 return [x for x in rows(out/name)if x['site']==at]
def role(r):return '/'.join(classify(r)[:2])
def owner(r):return classify(r)[0]
def exact_corners(r):
 assert r['shape']=='Cuboid' and r['motion']=='fixed'
 return r['p']+Rotation.from_quat(r['Q']).apply(np.array(list(product([-1,1],repeat=3)))*r['half'])
def homes(raw,at,inside):
 # The placement emits the collision metadata boxes in order followed by two
 # roof slabs and a door in its own binding. Cross-check the source, COL and LOD.
 huts=sorted([r for r in raw if r.get('via')=='settlement-trial:box:0'],key=lambda r:r['id'])
 manifest=read(src/'studio/forge/rustic-probe.json')
 assert len(huts)==74 and len(manifest['rows'])==2
 cert={}
 for record in manifest['rows']:
  checked=[]
  for ext,k in [('col','colSha'),('lod0','lod0Sha')]:
   data=(play/'web/v01f/b'/(record['id']+'_'+ext+'.glb')).read_bytes()
   assert sha(data)==record[k] and data[:4]==b'glTF' and data[16:20]==b'JSON'
   checked.append(json.loads(data[20:20+int.from_bytes(data[12:16],'little')])['scenes'][0]['extras']['windstars_v01b'])
  assert checked[0]==checked[1]
  volumes=checked[0]['collision_boxes'];assert len(volumes)==record['staticBoxes']==35
  match=[]
  for start in (0,37):
   if all(np.allclose(np.subtract(b['max'],b['min']),np.array(r['half'])*2,atol=.00002,rtol=0)for r,b in zip(huts[start:start+35],volumes)):match.append(start)
  assert len(match)==1
  for r,b in zip(huts[match[0]:match[0]+35],volumes):
   assert r['id'] not in cert
   cert[r['id']]=b['tag']
 e=[x for x in inside if x['childRole'].startswith('buildings/')]
 tags=Counter((cert[int(t['child'])],cert[int(t['parent'])])for t in e)
 assert len(e)==8 and all(a=='corner_post' for a,b in tags)and all(abs(float(t['marginM']))<.00001 for t in e)
 return {'pairs':len(e),'tags':[[a,b,n]for(a,b),n in sorted(tags.items())],'coincidentFaces':len(e),'positiveInterior':0}
def station(raw,at,inside,pairs):
 # No extra Rapier query. Direct frame conversion tests the actual cuboid extents.
 exchange=[x for x in raw if x['loc']=='m02-unified-yard.local:createCollider:0'and x['motion']=='fixed']
 beds=[r for r in exchange if r['meta'][0]=='bed']
 assert len(beds)==104 and sum(v['meta'][2]for v in beds)==14
 assert all(r['state']=='on'and r['tags'][5]==0 for r in beds)
 P=np.array([x['p']for x in beds]);H=np.array([x['half']for x in beds])
 A=Rotation.from_quat([x['Q']for x in beds]).as_matrix()
 activity=Counter();deep=[];margin=defaultdict(list);boundary=Counter()
 for x in exchange:
  kind=x['meta'][0]
  if kind not in ('stringer','support','pier','tie'):continue
  q=exact_corners(x);projection=np.einsum('ijk,ikl->ijl',q[None,:,:]-P[:,None,:],A)
  clearance=(H[:,None,:]-abs(projection)).min(axis=2)
  envelope=clearance.max(axis=0).min();single=clearance.min(axis=1);best=single.max()
  phase='inside-one' if best>.002 else 'corners-only' if envelope>=-.002 else 'outside'
  activity[(kind,x['state'],phase)]+=1
  if x['state']=='on' and best>.002:
   parent=beds[single.argmax()]
   assert parent['meta'][2] and parent['tags']==x['tags']
   deep.append((x['id'],parent['id'],kind))
   margin[kind].append(float(best))
   boundary[parent['meta'][1]]+=1
 witnesses={(int(x['child']),int(x['parent']))for x in inside if x['childRole'].startswith('exchange/')}
 assert witnesses=={(i,j)for i,j,_ in deep}
 childIDs={i for i,j,_ in deep}
 tight=[(i,j,n,k,t)for i,j,n,k,t in pairs if i in childIDs or j in childIDs]
 static={r['id'] for r in raw if r['motion']=='fixed'}
 assert all(i in static and j in static and n==k==t==0 for i,j,n,k,t in tight)
 assert len(childIDs)==62 and len(boundary)==7 and len(tight)==374
 return dict(eligibility=[[*k,v] for k,v in sorted(activity.items())],insideOn=len(childIDs),slabCount=len({b for a,b,k in deep}),spanLoads=sorted(boundary.values()),
  marginM={k:[len(v),min(v),max(v)]for k,v in margin.items()},uniquePairs=len(tight),fixedFixed=len(tight),
  withMoving=0,contacts=0,solverRows=0,insideIdentity=digest(sorted(deep)),pairIDs=digest(sorted((a,b)for a,b,n,k,t in tight)))
def summary():
 output={};alignment=[];coverage=[];top=[];pressure=[];mask=[]
 rr=read(run/'route.json')
 assert len(rr['frames'])==16 and rr['frames'][-1]['steps']==97
 for fr in rr['frames']:
  assert fr['rail']==[False,True,True,True,False,False] and fr['buffers']==[True,True] and fr['steps']==fr['restored']
  assert fr['window']['bypass']==0 and fr['bodies']==627 and fr['grounded']
  assert fr['quality']==2 and fr['resolution']==1 and fr['bones']==65 and fr['clips']==28
  assert fr['steps']==fr['window']['steps'] and fr['vehicles']==5 and fr['lifts']==2
 c0=read(out/'screen.json')
 for d in rr['result']['snapshots']:
  at=d['site'];p=run/(at+'.json');assert sha(bytes_for(p))==d['ledger']
  f=read(p);raw=f['rows'];pairs=f['pairs'];by={r['id']:r for r in raw}
  inside=select('inside.csv',at);adj=select('aligned.csv',at)
  for key in sorted(set((x['childRole'],x['parentRole'])for x in inside)):
   box=[x for x in inside if (x['childRole'],x['parentRole'])==key]
   m=[float(v['marginM'])for v in box]
   coverage.append([at,*key,len(box),len(set(v['child']for v in box)),min(m),max(m),sum(g>.002 for g in m)])
  for key in sorted(set(x['role']for x in adj)):
   links=[x for x in adj if x['role']==key]
   alignment.append([at,key,len(links),len({x[k]for x in links for k in ('a','b')}),min(float(x['gapM'])for x in links),max(float(x['gapM'])for x in links)])
  a=station(raw,at,inside,pairs);b=homes(raw,at,inside)
  cg=Counter((domain(r),r['motion'])for r in raw if r['state']=='on')
  assert sum(cg.values())==d['on'] and cg[('other','kinematic')]==14 and cg[('rail','kinematic')]==610
  counts=Counter((i)for a1,b1,*_ in pairs for i in (a1,b1))
  # Rank large, *required* meshes only as a lead for device measurement.
  cohort=[r for r in raw if r['state']=='on'and r['motion']=='fixed'and r['shape']=='TriMesh'and counts[r['id']]>=200]
  group={r['id']for r in cohort}
  for z in sorted(cohort,key=lambda z:(-counts[z['id']],z['id'])):
   j=z['id'];es=[e for e in pairs if j in e[:2]]
   top.append([at,j,role(z),z['triangles'],len(es),sum(by[i]['motion']==by[k]['motion']=='fixed'for i,k,*_ in es),sum(1 for i,k,n,m,l in es if n),sum(e[3]for e in es)])
  union=[e for e in pairs if group.intersection(e[:2])]
  fixed=[e for e in union if by[e[0]]['motion']==by[e[1]]['motion']=='fixed']
  pressure.append([at,len(cohort),len(union),len(fixed),len(union)-len(fixed),sum(bool(e[2])for e in union),sum(e[3]for e in union),len(pairs)])
  types=next(x for x in c0 if x['site']==at)
  assert len(inside)==types['scan']['insidePairs']and len(adj)==types['scan']['alignedPairs']
  assert len(group)>0
  mask.append([at,d['registered'],d['forge'],d['forgeActive'],d['forgeOff'],d['masked'],d['elseOff'],d['between'],d['on'],cg['rail','fixed'],cg['other','fixed'],cg['rail','kinematic'],cg['other','kinematic'],cg['other','dynamic'],d['potential'],d['contacts'],d['solverRows']])
  output[at]=dict(transfer=a,houses=b)
 assert len({u['transfer']['insideIdentity']for u in output.values()})==1
 csvout('coverage.csv','site child parent pairs children minMarginM maxMarginM over2mm',coverage)
 csvout('adjacency.csv','site role edges instances minGapM maxGapM',alignment)
 csvout('pair-leaders.csv','site creationOrdinal role triangles incident fixedFixed contacts solverRows',top)
 csvout('pair-union.csv','site meshes uniquePairs fixedFixed withMoving contactPairs solverRows scenePairs',pressure)
 csvout('counts.csv','site registered forge forgeActive forgeOff masked otherOff between solverOn railFixed otherFixed railKinematic otherKinematic otherDynamic potential contactPairs solverRows',mask)
 js('support.json',output)
if __name__=='__main__':summary()
