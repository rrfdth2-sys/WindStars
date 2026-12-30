"""Summarise the rail-only trace with previous Four and original CPU list captures as independent inputs."""
import csv,hashlib,json,sys
from collections import Counter,defaultdict
from pathlib import Path
from attribution import roles
assert __debug__ and len(sys.argv)==5
current,four,mobile,out=map(Path,sys.argv[1:])
out.mkdir(exist_ok=True,parents=True)
def read(p):return json.loads(p.read_text())
def emit(name,keys,rows):
 with (out/(name+'.csv')).open('w',newline='') as fp:
  w=csv.writer(fp,lineterminator='\n');w.writerow(keys.split());w.writerows(rows)
def digest(a):return hashlib.sha256(json.dumps(a,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def own(rows):return [q for q in rows if q['owner']=='rail']
def record(q):return {k:v for k,v in q.items()if k!='railTest'}
def fixed(q):
 return {k:v for k,v in q.items() if k not in ('railTest','pass','below','units','d','bbox','layer','y')}
sites=read(current/'sites.json')
frames=read(current/'frames.json')
assert (current/'frames.json').read_bytes()==(four/'frames.json').read_bytes()
assert max(x['dev'] for x in frames)<.00001
F={x['n']:x for x in frames}
anchors=[42,118,148,160,178,184]
base=sorted([q for q in own(read(current/'rows-184.json')) if q['pass']=='main'],key=lambda q:q['id'])
assert len(base)==len(sites)==len(set(q['id']for q in base))==978
slots={q['id']:i for i,q in enumerate(base,1)}
manifest={q['id']:fixed(q)for q in base}
codes={}; roster=[];mix=[];sums=defaultdict(Counter);byOrigin=defaultdict(Counter)
for q in base:
 meta=sites[str(q['id'])]
 assert meta['onBefore'] and not meta['instCol'] and not any(q['flags'][k]for k in [0,1,3,4])
 assert q['frustum'] and not q['casts'] and q['mode']==4 and not q['double']
 family,parts=roles(q,meta)
 feature='+'.join(sorted(parts))
 tag=meta['site'][0].rsplit(':',1)[0]
 root=q['branch'][-1]if q['branch']else 'direct'
 bucket='single'
 if q['kind']=='instanced':
  bucket={'m02-transfer-native-fixture':'region16','m02-world-ride':'line','m02-shaft-entry':'span','m02-s43-carrier':'movable'}[tag.split('.')[0]]
 if root=='m02.return-heavy-sample' and '.intertie.' in q['name']:bucket='long'
 key=(root,tag,bucket,family,feature)
 code=codes.setdefault(key,len(codes)+1)
 slot=slots[q['id']]
 k=q['instances']
 roster.append([slot,code,q['geometry'].removesuffix('Geometry'),meta['col'],k,q['triangles'],q['transparent']])
 if len(parts)>1:
  assert q['triangles']==k*12 and family=='track'
  for role,count in sorted(parts.items()):mix.append([slot,role,count,count*12])
 for counts in [sums[family],byOrigin[key]]:
  counts.update(dict(calls=1,units=k,triangles=q['triangles'],instanced=int(k>1),transparent=q['transparent']))
emit('objects','slot category shape color units triangles transparent',roster)
emit('mixed','slot role units triangles',mix)
def totals(g):return [g[k]for k in 'calls units triangles instanced transparent'.split()]
emit('categories','category root site batch family role calls units triangles instanced transparent',([v,*k,*totals(byOrigin[k])]for k,v in codes.items()))
emit('families','family calls units triangles instanced transparent',([k,*totals(v)]for k,v in sorted(sums.items())))
stats=[];reach=[];spans=[];proof=[];summary=[];poolRows=[]
for n in anchors:
 keyfile='rows-%d.json'%n
 vp='vp-%d.json'%n
 rows=read(current/keyfile)
 rail=own(rows)
 ordered=list(map(record,rail))
 for previous in [four,mobile]:
  assert (current/vp).read_bytes()==(previous/vp).read_bytes()
  assert ordered==own(read(previous/keyfile))
 scene=read(current/('scene-%d.json'%n))
 nodes={q[0]:q for q in scene['pool']}
 assert len(nodes)==len(scene['pool']) and scene['n']==n
 assert all(not x[5]for x in nodes.values())
 assert Counter(x[0]for x in scene['matrix'])==Counter({i:2 for i in nodes})
 assert all(x[1:]==[1,1,1] for x in scene['matrix'])
 assert set(scene['views'])=={'mirror','main','shadow','grade'}
 idsBefore={q[0] for q in nodes.values() if q[3]}
 proof.append([n,digest(ordered),digest(read(current/vp)),digest(scene),len(nodes),len(idsBefore),len(scene['matrix'])])
 for view in ['main','mirror','shadow','grade']:
  allRows=[q for q in rows if q['pass']==view]
  assert [len(allRows),sum(q['triangles']for q in allRows)]==F[n]['passes'][view]
  group=scene['views'][view]
  calls=[q for q in rail if q['pass']==view]
  ids={q['id']for q in calls}
  seen={i for i,b in group['layers']}
  checked={i for i,b in group['tests']}
  hits={i for i,b in group['tests']if b}
  assert seen<=idsBefore and len(seen)==len(group['layers']) and all(b for i,b in group['layers'])
  assert len(group['tests'])==len(checked) and hits==ids
  if view in ('main','mirror'):
   assert len(ids)==len(calls)==len(base) and ids==slots.keys()
   assert {i for i in seen if nodes[i][4]}==checked
   assert all(fixed(q)==manifest[q['id']]for q in calls)
  else:
   assert not calls and not checked
   if view=='grade':assert not seen
  if view=='shadow':assert seen=={i for i,b in scene['views']['main']['layers']}
  if view!='grade':
   scopes=defaultdict(Counter)
   for i,(_,root,typ,visible,mesh,*rest) in nodes.items():
    scopes[root].update(nodes=1,meshes=mesh,hidden=1-visible,masked=int(i in idsBefore and i not in seen),
      layers=int(i in seen),sphere=int(i in checked),rejected=int(i in checked and i not in hits),calls=int(i in hits))
   for root,v in sorted(scopes.items()):
    reach.append([n,view,root,*[v[k]for k in 'nodes meshes hidden masked layers sphere rejected calls'.split()]])
  totalsByView=Counter()
  assert all(not q['out'] and not q.get('units',{}).get('miss') for q in calls)
  for q in calls:
   geo=q['railTest']
   assert geo['inside']+geo['edge']+geo['out']==q['triangles']
   assert geo['miss']==0 and geo['inside']>0
   totalsByView.update({k:geo[k]for k in ['inside','edge','out','cut','miss']})
   if geo['out'] or geo['edge']:
    assert q['name'].startswith('m02.jade-mirror.intertie.') and q['kind']=='Mesh'
    spans.append([n,view,slots[q['id']],q['name'].split('.intertie.')[1],
      round(q['bbox'][5]-q['bbox'][2]-.2,2),q['triangles'],geo['inside'],geo['edge'],geo['out']])
  pool=[]
  for owner in ['forge59','returns59']:
   extra=[q for q in allRows if q['owner']==owner]
   assert all(q['name'].startswith('p0-59/') and q['id']not in ids for q in extra)
   pool.extend([len(extra),sum(q['triangles']for q in extra)])
  f=F[n]
  stats.append([n,view,*f['passes'][view],len(seen),len(checked),len(checked)-len(hits),len(calls),
    sum(q['instances'] for q in calls),sum(q['triangles']for q in calls),
    *[totalsByView[k] for k in ['inside','edge','out','cut','miss']],*pool])
emit('views','step view allDraws allFaces layers sphere rejected railDraws units railFaces inside crossing outside partialUnits missedUnits forgeDraws forgeFaces returnPoolDraws returnPoolFaces',stats)
emit('traversal','step view outerName nodes meshes priorHidden masked layers sphere rejected railDraws',reach)
emit('crossing','step view slot part spanZ_m faces inside crossing outside',spans)
emit('replay','step orderedRailSha cameraSha traversalSha nodes priorVisible updateMatrixWorld',proof)
print(len(base),len(codes),len(mix),len(spans))
