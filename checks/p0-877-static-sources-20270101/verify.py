"""Offline consistency check. Default mode compares committed observations, without writing."""
from pathlib import Path
from collections import Counter,defaultdict
import base64,lzma,io,csv,json,sys,hashlib,math,statistics
if not __debug__:raise SystemExit('enable assertions')
D=Path(__file__).resolve().parent
CREATE=sys.argv[1:]==['--create']
assert CREATE or len(sys.argv)==1
def sha(b):return hashlib.sha256(b).hexdigest()
def put(name,body):
 b=body.encode()
 if CREATE and not(D/name).exists():
  with (D/name).open('xb')as f:f.write(b)
 else:assert(D/name).read_bytes()==b,name
def emit(name,rows):
 f=io.StringIO()
 w=csv.DictWriter(f,list(rows[0]),lineterminator='\n')
 w.writeheader()
 for row in rows:w.writerow(row)
 put(name,f.getvalue())
identity=json.loads((D/'inputs.json').read_bytes())
def data(name):
 x=identity['packed'][name]
 assert all(Path(p).name==p and p.startswith(name+'.xz.b64.') for p in x['parts'])
 b=base64.b64decode(''.join((D/p).read_text().strip()for p in x['parts']),validate=True)
 raw=lzma.decompress(b,memlimit=64000000)
 assert len(raw)==x['bytes'] and sha(raw)==x['SHA256']
 return json.loads(raw)
r=data('lists.json')
b=data('trial.json')
assert identity['source']=='c0fb5bfd4628709bbc3461ce0abe12157bc0927561c21bfab7c96801d4a0831d'
assert identity['web']=='b571493a29fe120239530cf64058295e7b2cf7554e58e7fbf815bd73e974c9e1'
assert identity['existingSibling']['source'].startswith('ed429ed1')
assert identity['packed']['trial.json']['SHA256']==identity['localRaw']['trial']['SHA256']
assert r['plan']==b['plan']==identity['entry'] and r['pin']==b['pin']and r['pin']['observed']==identity['web']
assert r['quality']==b['quality']==2 and r['viewport']==b['viewport']==[844,390,1]and r['adaptive']==b['adaptive']==False
assert r['actions']==b['actions'] and r['pins']==b['pins'] and len(r['frames'])==len(b['frames'])==21
assert r['actions']==[['settings',6],['close',6],['down','KeyW',54],['up','KeyW',66],['map',90],['layer','L-1'],['windstars.base.strata.crystal',90],['down','KeyW',97],['up','KeyW',109]]
frames={f['stage']:f for f in r['frames']}
steps={f['steps']:f for f in r['frames']}
for f,g in zip(r['frames'],b['frames']):
 assert {**f,'passes':{p:q[:2]for p,q in f['passes'].items()}}==g
 assert f['grounded'] and f['rail']==[False,True,True,True,False,False] and f['buffers']==[True,True]
 assert (f['bones'],f['clips'],f['vehicles'],f['lifts'],f['bodies'])==(65,28,5,2,627)
 assert f['quality']==2 and f['size']==[844,390]and f['resolution']==1
 assert f['steps']==f['restored']==f['window']['restored']and f['window']['bypass']==0
 assert f['closed']and not f['authority']and f['active']>0
for ref in identity['existingStock']['samples']:
 f=steps[ref['n']]
 assert ref['p']==f['p']and ref['drawn']==[f['renderer']['calls'],f['renderer']['triangles']]
 assert ref['colliders']==f['colliders']and ref['active']==f['active']and ref['buffers']==f['buffers']and ref['anim']==f['anim']
assert [e['n']for e in identity['existingStock']['samples']]==[48,54]
side=[]
for n,d,t in identity['existingSibling']['samples']:
 if n not in steps:continue
 f=steps[n]['renderer']
 if (f['calls'],f['triangles'])!=(d,t):side.append([n,f['calls'],f['triangles'],d,t])
assert side==[[103,1309,2833162,1307,2833138]]
stages=['surface','pre-W','surface-run','map-edge','cave-land','cave-run','cave-stop']
assert list(r['records'])==stages and [frames[s]['steps']for s in stages]==[48,54,66,90,97,109,127]
objs={int(k):v for k,v in r['meta'].items()}
poses=defaultdict(set)
allrows=[q for rows in r['records'].values()for q in rows]
assert len(allrows)==23417 and len(objs)==2704
def src(q):return r['mats'][str(q[2])+'.'+str(q[3])]
def sent(q):return r['mats'][str(q[4])+'.'+str(q[5])]
for q in allrows:
 x=objs[q[1]]
 assert x['id']==q[1]and src(q)and sent(q)
 poses[q[1]].add(q[12])
 assert q[11]==(0 if x['form']in ('Points','LineSegments')else q[9]*q[10]//3)
def cohort(x):
 if x.get('family'):return x['family'] if x['owner']=='rail'else 'late-rail'
 return x['owner']
def owner(q):return 'grade'if q[0]=='grade'else cohort(objs[q[1]])
def static_screen(q):
 x=objs[q[1]];m=src(q)
 # Necessary conditions, never a sufficient proof of static membership.
 return x['form']=='mesh'and not(x['dynamic']or x['lod']or x['hook']or x['special']or x['multiple']or len(poses[x['id']])>1)and x['visible']and x['cull']and x['hand']==1 and m[1]==0 and not(m[2]or m[3]or m[4]or m[8]or m[9]or m[10]or m[18]or m[19]) and m[5]and m[6]and m[7]==1 and m[14]==1
def family(q):
 x=objs[q[1]]
 return (q[0],q[2],q[3],q[4],q[5],x['cast'],x['receive'],x['layers'],x['order'],x['topology'],x['parent'],x['cell'])
roles={'CylinderGeometry':'lamp','TorusGeometry':'ring','OctahedronGeometry':'crest'}
targets={}
for q in allrows:
 x=objs[q[1]];m=src(q)
 if x['owner']=='caverns'and 'band'in x and m[0]=='MeshBasicMaterial' and m[13]in (0xffd793,0x91fbff):
  assert x['root']==x['parent']and static_screen(q)and x['cast']and x['receive']and x['order']==0 and x['layers']==1
  assert x['source']==q[2]and q[10]==1 and q[7]==-1
  targets[x['id']]=(roles[x['type']],q[2],x['band'])
assert Counter(v[0]for v in targets.values())==dict(lamp=30,ring=14,crest=40)
assert len(set(v[1]for v in targets.values()))==2 and len(set(objs[i]['parent']for i in targets))==1
assert len(set(objs[i]['topology']for i in targets))==3 and len(set(targets.values()))==12
receipt=b['receipt']
assert sorted(Counter(targets.values()).values())==sorted(receipt['stats']['bins'])
assert len(receipt['denied'])==len(set(receipt['denied']))==10 and receipt['verified']==len(targets)==84
assert receipt['modelSlots']==84*16
assert 0<receipt['stats']['maxDrift']<0.000006
assert len(b['acks'])==11
look={(h['stage'],p):v for h in b['acks']for p,v in h['phases'].items()}
assert len(look)==18
owners=[];coverage=[];perStage={};summary={}
for stage in stages:
 rows=r['records'][stage];f=frames[stage]
 assert len(rows)==f['renderer']['calls'] and sum(q[11]for q in rows)==f['renderer']['triangles']
 assert len(set(tuple(q)for q in rows))==len(rows)
 # Insist on pass, object, source + dispatched material, primitive, start and count.
 assert len(set(tuple(q[:12])for q in rows))==len(rows)
 byp=defaultdict(list);byo=defaultdict(list)
 for q in rows:byp[q[0]].append(q);byo[owner(q)].append(q)
 assert set(byp)==set(f['passes']) and len(byp['grade'])==1
 detail=dict(draw=len(rows),triangles=f['renderer']['triangles'],objects=len(set(q[1]for q in rows)),sameCommand=0)
 sets={p:set(q[1]for q in byp.get(p,[])) for p in ('main','mirror','shadow')}
 detail.update(mainAlsoMirror=len(sets['main']&sets['mirror']),mainAlsoShadow=len(sets['main']&sets['shadow']))
 detail['instanceCalls']=sum(objs[q[1]]['form']=='instance'for q in rows)
 detail['instanceTriangles']=sum(q[11]for q in rows if objs[q[1]]['form']=='instance')
 detail['nonTriangleCalls']=sum(objs[q[1]]['form']in ('Points','LineSegments')for q in rows)
 for k,ls in sorted(byo.items(),key=lambda el:(-len(el[1]),el[0])):
  obj=[objs[q[1]]for q in ls]
  eligible=[q for q in ls if static_screen(q)]
  forms=Counter(x['form']for x in obj)
  stream=dict(stage=stage,owner=k,calls=len(ls),triangles=sum(q[11]for q in ls))
  for p in ('main','mirror','shadow','grade'):
   subset=[q for q in ls if q[0]==p]
   stream[p]=len(subset);stream[p+'Tri']=sum(q[11]for q in subset)
  stream.update(objects=len(set(x['id']for x in obj)),meshes=forms['mesh'],instanced=forms['instance'],sprites=forms['sprite'],skinned=forms['skinned'],
   pointsLines=forms['Points']+forms['LineSegments'],sourceTransparent=sum(bool(src(q)[2])for q in ls),sentTransparent=sum(bool(sent(q)[2])for q in ls),
   dynamicTag=sum(bool(x['dynamic'])for x in obj),lod=sum(bool(x['lod'])for x in obj),varyPose=sum(len(poses[x['id']])>1 for x in obj),
   opaqueScreen=len(eligible),sameParentOverlap=len(eligible)-len(set(family(q)[:-1]for q in eligible)),
   same16mCellOverlap=len(eligible)-len(set(family(q)for q in eligible)),pilotMembers=sum(q[1]in targets for q in ls))
  owners.append(stream)
 assert sum(q['calls']for q in owners if q['stage']==stage)==len(rows)
 old,new,tri=0,0,0
 for p,ls in byp.items():
  u=f['passes'][p]
  assert u[:2]==[len(ls),sum(x[11]for x in ls)]
  assert r['cameras'][stage][p]['from']==('main'if p=='shadow'else p)
  selected=sorted(q[1]for q in ls if q[1]in targets)
  per=Counter(targets[i][0]for i in selected)
  groups=len(set(targets[i]for i in selected))
  calls=len(ls)-len(selected)+groups
  if p!='grade':
   v=look[(stage,p)]
   assert v['a']==len(ls)and v['b']==calls and v['tri']==[u[1],u[1]]
   assert selected==v['ids']==v['newIds']and v['members']==v['matches']==len(selected)
   assert all(v[k][0]==v[k][1]for k in ('expanded','transparent','other'))
   assert v['touched']==sum(x[11]for x in ls if x[1] in targets)
   assert v['transparentCount']==sum(bool(sent(q)[2])for q in ls)
  else:
   assert calls==1 and not selected
   v=dict(touched=0,wholeOrder='stock-only',targetOrder='stock-only')
  coverage.append(dict(stage=stage,passName=p,callsA=len(ls),callsB=calls,triangles=u[1],members=len(selected),lamp=per['lamp'],ring=per['ring'],crest=per['crest'],
     nonemptyBatches=groups,memberTriangles=v['touched'],sameMemberOrder=v['targetOrder'],sameFullOrder=v['wholeOrder']))
  old+=len(selected);new+=groups;tri+=v['touched']
 detail.update(old=old,new=new,affectedTriangles=tri,drawB=len(rows)-old+new,apparentCallReductionPct=round(100*(old-new)/len(rows),3))
 perStage[stage]=detail
assert perStage['surface']['drawB']==4740 and perStage['cave-land']['drawB']==1227
def sums(phase,condition,fields):
 return [sum(x[k] for x in owners if x['stage']==phase and condition(x['owner']))for k in fields]
for s,rail,other,mine in [('surface',[1987,1211500],[2897,472,350,256],[445,522128]),('cave-land',[738,298160],[574,130,112,85],[276,301506])]:
 assert sums(s,lambda k:'rail'in k,['calls','triangles'])==rail
 assert sums(s,lambda k:'rail'not in k,['calls','opaqueScreen','sameParentOverlap','same16mCellOverlap'])==other
 assert sums(s,lambda k:k in ('caverns','galleries','excavation'),['calls','triangles'])==mine
 assert sums(s,lambda k:True,['calls','triangles'])==[perStage[s]['draw'],perStage[s]['triangles']]
assert sum(v['targetOrder']==False for v in look.values())==14
assert all(v['targetOrder']==v['wholeOrder']==(v['members']==0) for v in look.values())
assert all(p['crest']==40 for p in coverage if p['stage'].startswith('cave-') and p['passName']=='shadow')
assert [p['crest']for p in coverage if p['stage'].startswith('cave-')and p['passName']=='main']==[20,20,18]
def rnd(x):return round(x,4)
def stats(ss):
 return dict(sum=rnd(sum(ss)),mean=rnd(statistics.mean(ss)),median=rnd(statistics.median(ss)),p95=sorted(ss)[math.ceil(len(ss)*.95)-1],max=max(ss))
def perf(section):
 timings={}
 for u in ('A','B'):
  arr=[z for z in section if z[3]==u]
  assert len(arr)==12
  timings[u]=dict(threadMs=stats([z[5]for z in arr]),wallMs=stats([z[4]for z in arr]))
 for label,col in (('threadMs',5),('wallMs',4)):
  a=timings['A'][label]['sum'];c=timings['B'][label]['sum']
  blocks=[]
  for i in range(0,len(section),4):
   block=section[i:i+4]
   assert ''.join(q[3]for q in block)in ('ABBA','BAAB')
   blocks.append(rnd(sum((1 if z[3]=='B'else -1)*z[col]for z in block)))
  timings[label+'Diff']=dict(percent=rnd((c-a)/a*100),BminusA=blocks,fasterBlocks=sum(x<0 for x in blocks))
 return timings
timings={};byScreen=defaultdict(list)
assert len(b['bench'])==72
for z in b['bench']:
 stage,screen,j,mode,wall,cpu,calls,tri,heap,buf,rss=z
 assert wall>0 and cpu>0 and rss>heap>0 and buf>0
 selected=[p for p in coverage if p['stage']==stage and (p['passName']==screen or (p['passName']=='shadow'and screen=='main'))]
 assert calls==sum(s['calls'+mode]for s in selected)and tri==sum(s['triangles']for s in selected)
 byScreen[stage+'/'+screen].append(z)
assert list(byScreen)==['surface/mirror','surface/main','cave-land/main']
for k,section in byScreen.items():
 assert [z[2] for z in section]==list(range(24))
 assert ''.join(z[3]for z in section)=='ABBABAAB'*3
 timings[k]=perf(section)
# Surface sums are arithmetic totals from different windows, never one measured frame.
surf={}
for label in ('threadMs','wallMs'):
 a,c=[sum(timings[k][m][label]['sum']for k in ('surface/main','surface/mirror'))for m in ('A','B')]
 surf[label]=dict(A=rnd(a),B=rnd(c),percent=rnd((c-a)*100/a))
delta={k:receipt['after'][k]-receipt['before'][k] for k in receipt['after']}
summary=dict(disposition='HOLD / QA only',poseCount=len(stages),calls=len(allrows),objects=len(objs),stableBrowserAnchors=[48,54],
 referenceOnlySiblingDifferences=side,targets=len(targets),slices=perStage,
 build=dict(wallMs=receipt['timing'][0],threadMs=receipt['timing'][1],beforeAfterDeltaBytes=delta,arrays=receipt['stats'],
  guarded=receipt['denied'],uniqueSourceGeometryBytes=receipt['sourceGeometryBytes'],sourceGeometries=receipt['sourceGeometries']),
 schedule='ABBABAAB x3 per screen, after list verification and one warm pair',timings=timings,nonContiguousSurfaceTotals=surf,
 changes=[[e['stage'],e['screen'],sum(v[1]for v in e['remap']),sum(v[1]*v[2]for v in e['remap'])]for e in b['acks']],
 NOT_RUN=['candidate WebGL and extension availability','GPU' ,'pixels and depth edges','device FPS','steady resident memory'])
emit('owners.csv',owners)
emit('passes.csv',coverage)
emit('bench.csv',[dict(zip(['stage','screen','ordinal','mode','wallMs','threadMs','calls','triangles','heapUsed','arrayBuffers','rss'],q))for q in b['bench']])
put('summary.json',json.dumps(summary,indent=1,ensure_ascii=False)+'\n')
if not CREATE:
 for line in (D/'SHA256SUMS').read_text().splitlines():
  digest,name=line.split('  ',1)
  assert Path(name).name==name and sha((D/name).read_bytes())==digest
print('OK',len(allrows),'stock draws |',len(objs),'objects |',len(look),'paired passes |',len(b['bench']),'command clocks |',len(targets),'static members | QA-only HOLD')
