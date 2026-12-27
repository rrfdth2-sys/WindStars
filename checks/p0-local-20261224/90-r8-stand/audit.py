"""Private input mode takes work + 89/N2-85/raw.json. No-arg mode checks the archived redacted evidence."""
from pathlib import Path
import json,sys,math,hashlib,statistics as st,zlib,base64,collections,struct
if not __debug__:raise RuntimeError('assertions required')
D=Path(__file__).resolve().parent
def read(p):return json.loads(Path(p).read_bytes())
def encode(d):return json.dumps(d,ensure_ascii=False,sort_keys=True,separators=(',',':'),allow_nan=False).encode()
def sha(b):return hashlib.sha256(b).hexdigest()
def hashof(d):return sha(encode(d))
def save(name,d):(D/name).write_text(json.dumps(d,ensure_ascii=False,indent=2,allow_nan=False)+'\n')
def omit(o,*keys):return {k:v for k,v in o.items() if k not in keys}
def select(o,s):return {k:o[k] for k in s.split()}
def sub(a,b):return [v-w for v,w in zip(a,b,strict=True)]
def inward(a,b):return math.hypot(a[0]-b[0],max(0,abs(a[1]-b[1])-.56),a[2]-b[2])
def simple(s):return [[k,omit(v,'id')] for k,v,*_ in s]
def f32(x):return struct.unpack('f',struct.pack('f',x))[0]
def chunkproof(s):
 a,b,c,d=s
 assert [m['i'] for m in s]==[1281,1352,3610,3684]
 for z in s:
  assert z['bodies']==0 and len(z['added'])-len(z['gone'])==z['delta']
  assert all(flag for k,x,flag in z['gone'])
  assert len(set(x['id'] for row in z['added']+z['gone'] for x in [row[1]]))==41
  for key,x,*_ in z['added']+z['gone']:
   assert x['enabled'] and not x['sensor'] and not x['parent']
   if x['type']=='Cylinder':
    assert len(x['matches'])==len(x['owners'])==1 and x['hits']
    assert len({o[-1] for o in x['hits']})==1
    assert x['r']>0 and x['h']>0
    assert key==str(math.floor(x['p'][0]/32))+','+str(math.floor(x['p'][2]/32))
   elif x['type']=='HeightField':assert x['scale']==[32,1,32] and x['n']==[32,32]
   else:assert x['type']=='TriMesh' and x['n']==[1089,2007]
 assert [x['delta'] for x in s]==[9,-9,9,-9]
 assert simple(a['added'])==simple(c['added'])==simple(b['gone'])==simple(d['gone'])
 assert simple(a['gone'])==simple(c['gone'])==simple(b['added'])==simple(d['added'])
 assert [x[:2] for x in d['gone']]==c['added'] and [x[:2] for x in b['gone']]==a['added']
 assert b['added']==[x[:2] for x in c['gone']]
 anchor=[-64,0,-224]
 def local(row):
  k,v,*rest=row
  q=omit(v,'p','bounds','hits')
  if v['type']=='TriMesh':q['extent']=[sub(vv,[o,o]) for vv,o in zip(v['bounds'],anchor,strict=True)]
  else:q['relative']=sub(v['p'],anchor)
  if v['type']=='Cylinder':
   q['models']=list(dict.fromkeys(h[0] for h in v['hits']))
   q['materials']=[h[1] for h in v['hits']]
   q['matrixSHA256']=v['hits'][0][-1]
   q['matrixRootY']=v['hits'][0][3]
   q['matchSlots']=[h[2] for h in v['hits']]
  q['chunk']=k
  return q
 return dict(added=[local(v) for v in c['added']],gone=[local(v) for v in c['gone']],
  events=[dict(step=m['i'],before=m['before'],after=m['after'],xBoundaryDelta=m['p'][0]+64,delta=m['delta'],bodyDelta=m['bodies'],
    created=[x['id'] for k,x in m['added']],removedAndInvalid=[x['id'] for k,x,t in m['gone'] if t]) for m in s])
def export(work,original):
 a,b,t,u=[read(work/k/'trace/raw.json') for k in ('A','B','clock85','clock90')]
 assert a['trace'] and b['trace'] and not t['trace'] and not u['trace']
 old=read(original)
 assert old['status']=='FINISHED' and old['version']=='85' and len(old['rows'])==5007
 assert a['rows']==old['rows'][:3883] and a['moves']==old['moves'][:10]
 assert a['inputs'][:-1]==old['inputs'][:len(a['inputs'])-1] and old['inputs'][len(a['inputs'])-1]==['',240] and a['inputs'][-1]==['',84]
 assert a['rows']==t['rows'] and b['rows']==u['rows']
 assert a['marks']==t['marks'] and b['marks']==u['marks']
 sig=hashof([omit(x,'trees') for x in a['rows']])
 for run,v in zip([a,b,t,u],['85','90']*2,strict=True):
  assert run['status']=='FINISHED' and run['version']==v and run['fixture']==old['fixture']
  assert run['inputs']==a['inputs'] and run['moves']==a['moves']
  assert len(run['rows'])==3883 and len(run['clock'])==301
  assert hashof([omit(x,'trees') for x in run['rows']])==sig
  for j,x in enumerate(run['rows'],1):
   assert x['i']==x['step']==x['solves']==x['restored']==j and not x.get('hold')
   assert x['secure'] and x['old']==8 and x['hp']==100 and x['active']==106 and x['total']==7784
   assert x['bodies']==1414 and x['guardEpoch']==1 and x['selected']==47 and not x['bypass'] and not x['failure'] and not x['reason']
  for j,(k,wall,cpu,sol,tree,extra,q) in enumerate(run['clock'],3583):
   assert j==k and len(sol)==1 and len(tree)==run['rows'][j-1]['trees']-run['rows'][j-2]['trees'] and wall>0 and cpu>=0 and q>=0
 for x,y in zip(a['rows'],b['rows'],strict=True):
  assert omit(x,'trees')==omit(y,'trees')
  assert x['trees']-y['trees']==min(25,max(0,x['i']-3591))
 for x,y in zip(a['marks'],b['marks'],strict=True):
  assert select(x,'i name buttons t solver g c m b')==select(y,'i name buttons t solver g c m b')
  assert omit(x['s'],'fullIndexes')==omit(y['s'],'fullIndexes')
 assert [k for k in ('visual','stream','cabin','capsule','plate') if a[k]!=b[k]]==[]
 assert a['plate']=='boarding-plate'
 geo=chunkproof(a['stream']);geo.update(cabin=a['cabin'],capsule=a['capsule'])
 save('geometry.json',geo)
 pairs=[];hits=[];skips=[];timeline=[]
 for x,y in zip(a['detail'],b['detail'],strict=True):
  k=x['i']
  assert omit(x,'local','build','skip','rays','reason','moves','veto','trees','solve')==omit(y,'local','build','skip','rays','reason','moves','veto','trees','solve')
  assert [omit(r,'built') for r in x['rays']]==[omit(r,'built') for r in y['rays']]
  assert len(x['trees'])==len(x['build']) and len(y['trees'])==len(y['build'])
  assert not x['skip'] and y['skip']==int(3592<=k<=3616)
  row=a['rows'][k-1];other=b['rows'][k-1]
  rec=select(row,'i seat ground deck cabin cap brake v lock door fixed blocked active total old parts bodies masked restored solves actual members leaves cohort gateLive validExtras')
  rec.update(tree85=row['trees'],tree90=other['trees'],local85=x['local'],local90=y['local'],queries=x['queries'],plate=x['plate'],support=x.get('support',[]))
  timeline.append(rec)
  if k<3592 or k>3617:continue
  assert x['bound'] and y['bound']
  assert all(t['benchSupported'] and t['standSupported'] and t['standingClear'] and t['torsoClear'] for t in x['ready'])
  assert len(x['ready'])==int(k==3592 or k==3617)
  assert x['phase']==dict(phase='stand' if k<3617 else 'walk',capsule=k==3617,revision=1 if k<3617 else 2)
  assert [f[0] for f in x['writes']]==(['setNextKinematicTranslation'] if k<3617 else ['setTranslation','setNextKinematicTranslation','enabled'])
  assert x['p']==list(map(f32,x['writes'][0][1]))
  assert not y['veto']
  brief=lambda z:[omit(r,'at') for r in z['build']]
  sample=dict(step=k,phase=x['phase'],writes=[z[0] for z in x['writes']],moves85=len(x['moves']),moves90=len(y['moves']),skip90=y['skip'],
              checks=[omit(r,'stand','surface') for r in x['ready']],build85=brief(x),build90=brief(y),
              rays=[[r['max'],r['hit'],r['dy'],r['ny'],r['built'],s['built']] for r,s in zip(x['rays'],y['rays'],strict=True)])
  if k<3617:
   assert len(x['moves'])==len(y['moves'])==len(x['veto'])==1
   move=x['moves'][0];m2=y['moves'][0];who,on,p,n,radius,cid=move
   assert (who,on,cid)==('player',False,a['capsule']['handle']) and m2[:2]==move[:2] and m2[3:]==move[3:]
   assert n==x['p'] and p==a['detail'][k-3584]['p'] and m2[2]==a['detail'][(3591 if k<3610 else 3609)-3583]['p']
   veto=x['veto'][0]
   assert veto['kind']=='castRayAndGetNormal' and veto['who']==who and veto['id']==cid and not any(veto[q] for q in ('proof','enabled','exclude'))
   origin,dir,length=veto['ray']
   assert dir==[0,-1,0] and length==(.16 if k<=3603 else .17)
   assert [h['origin'] for h in x['rays'] if h['built']]==[origin]
   for j in range(3):
    assert veto['leaf'][0][j]==min(p[j],n[j])-(radius+.1) and veto['leaf'][1][j]==max(p[j],n[j])+(radius+.1)
    assert veto['bounds'][0][j]==origin[j]+length*dir[j] and veto['bounds'][1][j]==origin[j]
   seat=next(h['origin'] for h in x['rays'] if h['max']==.17)
   floor=next(h['origin'] for h in x['rays'] if h['max']==.16)
   assert (inward(seat,p)<.28)==(k<=3603)
   assert all(veto['leaf'][0][j]<=veto['bounds'][1][j] and veto['leaf'][1][j]>=veto['bounds'][0][j] for j in range(3))
   sample.update(who=who,disabled=not on,shapeID=cid,radius=radius,delta=sub(n,p),delta90=sub(n,m2[2]),standOrigin=sub(floor,p),
                 benchOrigin=sub(seat,p),vetoLength=length,innerDistance=inward(seat,p),
                 sweep=[sub(o,p) for o in veto['leaf']],origin=sub(origin,p))
  else:
   assert x['writes'][2]==['enabled',True] and x['writes'][0][1]==x['writes'][1][1]
   assert not x['moves'] and not y['moves'] and not x['veto']
  pairs.append(sample)
 save('stand.json',pairs)
 marks={x['name']:select(x,'i buttons') for x in a['marks']}
 data=dict(fixture=a['fixture'],source85=a['source'],source90=b['source'],web85=a['web'],web90=b['web'],states=3883,sharedSHA256=sig,
   columns=sorted(set().union(*(x.keys() for x in a['rows']))-{'trees'}),replayed85SHA256=hashof(a['rows']),replayed90SHA256=hashof(b['rows']),
   inputs=a['inputs'],moves=a['moves'],marks=marks,travel=a['marks'][-1]['t']['travel'],visual=a['visual'],
   clocks={n:dict(samples=v['clock'],buttons=v['buttons'],adapter=v['adapter']) for n,v in zip(['trace85','trace90','timed85','timed90'],[a,b,t,u],strict=True)},
   rows=timeline)
 raw=encode(data)
 (D/'handoff.json.zlib.b64').write_bytes(base64.encodebytes(zlib.compress(raw,9)))
 return sha(raw)

def check_geometry(g):
 e=g['events'];assert [x['step'] for x in e]==[1281,1352,3610,3684]
 assert [x['delta'] for x in e]==[9,-9,9,-9] and not any(x['bodyDelta'] for x in e)
 for j,x in enumerate(e):
  assert (x['before'],x['after'])==(('-2,-7','-3,-7') if not j%2 else ('-3,-7','-2,-7'))
  assert (x['xBoundaryDelta']<0)==(j%2==0)
  assert len(x['created'])-len(x['removedAndInvalid'])==x['delta']
  if j: assert e[j-1]['created']==x['removedAndInvalid']
 assert [x['id'] for x in g['added']]==e[2]['created']
 assert [x['id'] for x in g['gone']]==e[2]['removedAndInvalid']
 parts=g['added']+g['gone']
 assert len(set(x['id'] for x in parts))==len(parts)==41
 assert all(x['enabled'] and not x['sensor'] and not x['parent'] for x in parts)
 assert collections.Counter(x['type'] for x in g['added'])==dict(Cylinder=22,HeightField=2,TriMesh=1)
 assert collections.Counter(x['type'] for x in g['gone'])==dict(Cylinder=13,HeightField=3)
 assert len({x['hash'] for x in parts if x['type']!='Cylinder'})==6
 proxies=[x for x in parts if x['type']=='Cylinder']
 assert len({x['matrixSHA256'] for x in proxies})==len({x['owners'][0] for x in proxies})==35
 for j,l in enumerate([g['added'],g['gone']]):
  trees=stones=0
  for x in l:
   if x['type']!='Cylinder':continue
   assert len(x['owners'])==len(x['matches'])==1
   if x['owners'][0].startswith('plants['):
    trees+=1;assert any(m.startswith('Bark') for m in x['materials']) and x['models'][0] in ('Pine_2','CommonTree_1')
   else:
    stones+=1;assert x['owners'][0].startswith('stones[') and x['models'][0].startswith('Rock_Medium')
  assert (trees,stones)==((22,0) if j==0 else (4,9))
 cap=g['capsule'];assert (cap['h'],cap['r'],cap['shape'])==(f32(.56),f32(.30),'Capsule')
 hull,*boxes=g['cabin']
 assert hull['name']=='car.passenger.body.1' and hull['type']=='ConvexPolyhedron'
 points=list(zip(*[iter(hull['geometry'])]*3,strict=True))
 assert len(set(points))==8 and {x for x,y,z in points}=={f32(-2.2),f32(2.2)} and {z for x,y,z in points}=={f32(-.88),f32(.88)}
 assert all(min(abs(y+1.085),abs(y+.775))<.0001 for x,y,z in points)
 assert len(boxes)==14 and all(q['own'] and q['enabled'] and not q['sensor'] for q in g['cabin'])
 assert len({q['name'] for q in boxes})==len({tuple(q['rel']) for q in boxes})==14
 assert all(q['type']=='Cuboid' and min(q['geometry'])>0 for q in boxes)
 assert all(sum(q['name'].endswith('.'+role) for q in boxes)==4 for role in ('bench','back'))
def check_stand(g,s):
 assert len(s)==26
 counts=collections.Counter()
 for j,x in enumerate(s,3592):
  assert x['step']==j and x['phase']['capsule']==(j==3617) and x['phase']['phase']==('walk' if j==3617 else 'stand')
  assert x['skip90']==x['moves85']==x['moves90']==int(j<3617)
  assert len(x['build85'])==1+int(j==3610) and len(x['build90'])==int(j in (3610,3617))
  assert len(x['checks'])==int(j in (3592,3617)) and all(len(t)==4 and all(t.values()) for t in x['checks'])
  for length,hit,dy,ny,buildA,buildB in x['rays']:
   counts[length]+=1
   assert not buildB and ny==1
   if length==.17:assert hit=='coach-cabin.rear-left.bench' and abs(dy-.12)<.006
   if length==.16:assert hit=='car.passenger.body.1' and abs(dy-.115)<.007
  if j in (3610,3617):
   for y in (x['build85'][0],x['build90'][0]):
    assert y['invalid'] and y['enabled']==(j==3617) and ('at Physics.stream' if j==3610 else 'at Physics.finishSeatedRail') in y['caller']
  if j==3617:
   assert x['writes']==['setTranslation','setNextKinematicTranslation','enabled']
   assert not any(r[4] for r in x['rays']);continue
  assert x['writes']==['setNextKinematicTranslation'] and x['who']=='player' and x['shapeID']==g['capsule']['handle']
  assert x['disabled'] and x['radius']==.56+.30 and not x['build85'][-1]['enabled']
  assert 'at cabinBenchReadback' in x['build85'][-1]['caller'] and 'at guard' in x['build85'][-1]['caller']
  assert [r[0] for r in x['rays'] if r[4]]==[x['vetoLength']]==[.16 if j<=3603 else .17]
  assert x['origin']==x['standOrigin' if j<=3603 else 'benchOrigin']
  assert (inward(x['benchOrigin'],[0,0,0])<.28)==(j<=3603)
  assert math.hypot(*x['delta'])>0
  for k,v in enumerate(x['origin']):
   assert v>=x['sweep'][0][k] and v-(x['vetoLength'] if k==1 else 0)<=x['sweep'][1][k]
 assert counts=={.17:55,.16:55,.15:2,.26:1}
def summary(a):
 return dict(total=round(sum(a),6),mean=round(st.mean(a),6),median=round(st.median(a),6),p95=round(sorted(a)[math.ceil(.95*len(a))-1],6),maximum=round(max(a),6))
def verify():
 raw=zlib.decompress(base64.b64decode((D/'handoff.json.zlib.b64').read_bytes()))
 h=json.loads(raw)
 identity=read(D/'build.json');back=read(D/'rollback.json')
 assert identity['patch']==back['patch']==sha((D/'stand-on-85.patch').read_bytes())
 assert identity['source']==h['source90'] and back['source']==h['source85']==identity['base']
 assert identity['web']==h['web90'] and back['web']==h['web85'] and back['same']==back['files']==identity['files']==100
 assert identity['fixed']==70 and identity['runtime']==17 and back['fullRollback'] and identity['inverse']
 g=read(D/'geometry.json');s=read(D/'stand.json')
 check_geometry(g);check_stand(g,s)
 ctrl=read(D/'guards.json')
 assert ctrl['source']==identity['source'] and ctrl['rapier']=='0.17.3' and len(ctrl['cases'])==12
 assert [s['builds'] for s in ctrl['cases']]==[1,0]+[1]*10
 assert h['states']==3883 and len(h['columns'])==52 and 'trees' not in h['columns']
 assert h['travel']['motion83']['surveys']==3 and h['travel']['motion83']['surveyMiss']==0 and not h['travel']['lastFault']
 assert len(h['visual'])==38 and len(set(x[1] for x in h['visual'] if 3592<=x[0]<=3617))==26
 assert all(x[2]==([0,0] if x[0]==3800 else [.78,0]) for x in h['visual'])
 commands=[];n=0
 for a in h['inputs']:
  if a[0]=='click':assert a[2]==n;commands.append(a[1])
  else:n+=a[1]
 assert n==3883 and commands=='passenger deploy retract sit depart return stand retract retract'.split()
 assert h['marks']['stood']['i']==3617 and h['marks']['refusal2']['i']==3750 and h['marks']['idle84']['buttons']==['deploy']
 assert all(z['ground'] and z['error']<135 and z['move']>150 for z in h['moves'][-5:])
 rows={r['i']:r for r in h['rows']};assert list(rows)==list(range(3583,3884))
 distances=[];names=collections.Counter()
 for i,r in rows.items():
  assert r['active']==106 and r['total']==7784 and r['restored']==r['solves']==i and r['ground'] and r['old']==8
  assert r['brake']=='brake' and r['v']==0 and not r['lock'] and r['leaves']==0 and not r['gateLive']
  assert r['cap']==(i>=3617) and r['seat']==('seated' if i<3592 else 'stand' if i<3617 else 'walk')
  assert r['plate']==r['door']==r['fixed']==(i<3800) and r['blocked']==(1 if i<3748 else 2)
  assert r['actual']==r['members']==r['validExtras']+1==(15 if i<3800 else 1) and r['cohort']==(3 if i<3800 else 4)
  assert r['parts']==(21793 if i>=3800 else 21817 if 3610<=i<3684 else 21808)
  assert r['tree85']-r['tree90']==min(25,max(0,i-3591))
  if i>=3617:
   hits=[x for x in r['support'] if 'hit' in x]
   tag=[x['name'] for x in hits];names['+'.join(tag)]+=1
   assert tag==(['car.passenger.body.1'] if i<3705 else ['car.passenger.body.1','boarding-plate'] if i==3705 else ['boarding-plate'] if i<3726 else ['board'])
   assert all(x['ny']>.98 and x['gap']>=0 for x in hits)
   assert all(x.get('gap',0)>=0 for x in r['support'])
   distances.append(min(x['gap'] for x in hits))
   if i>=3800:assert r['deck'] and not r['cabin']
 assert rows[3617]['cabin'] and rows[3747]['deck'] and not rows[3747]['cabin'] and rows[3799]['deck']
 windows={}
 for name,L,H in [('standing',3592,3617),('walking',3618,3799),('closed84',3800,3883),('handoff',3592,3883)]:
  out=windows[name]=dict(start=L,end=H,steps=H-L+1,queriesWithActions=rows[H]['queries']-rows[L-1]['queries'])
  for key,v in h['clocks'].items():
   x=[q for q in v['samples'] if L<=q[0]<=H]
   assert len(x)==H-L+1 and all(len(q[3])==1 for q in x)
   trees=sum(len(q[4]) for q in x);field='tree'+key[-2:]
   assert trees==rows[H][field]-rows[L-1][field]
   if name=='standing':assert trees==(27 if key.endswith('85') else 2)
   if name=='walking':assert trees==3
   if name=='closed84':assert trees==2
   out[key]=dict(builds=trees,solves=len(x),queriesInSteps=sum(q[6] for q in x),buttonBuilds=sum(q[5] for q in x),
     wallMs=summary([q[1] for q in x]),cpuMs=summary([q[2] for q in x]),solveMs=summary([sum(q[3]) for q in x]),
     nativeTreeMs=summary([sum(q[4]) for q in x]))
  assert len({out[z]['queriesInSteps'] for z in h['clocks']})==1
 assert windows['standing']['queriesWithActions']==1675
 return dict(packetSHA256=sha(raw),stateSHA256=h['sharedSHA256'],steps=h['states'],columns=h['columns'],marks=h['marks'],
  travel=h['travel'],moves=h['moves'],capsuleGapMetres=[min(distances),max(distances)],support=dict(names),windows=windows)
if __name__=='__main__':
 assert len(sys.argv) in (1,3)
 if len(sys.argv)==3:export(Path(sys.argv[1]),Path(sys.argv[2]))
 summaryFile=D/'summary.json'
 result=verify()
 if len(sys.argv)==3:save('summary.json',result)
 assert result==read(summaryFile)
 print('Verified',result['steps'],'steps,',len(result['columns']),'common fields and',sum(result['support'].values()),'supported steps')
 for k,v in result['windows'].items():
  print(k,v['queriesWithActions'],[(r,v[r]['builds'],v[r]['solves'],v[r]['wallMs']['mean'],v[r]['wallMs']['p95']) for r in ('timed85','timed90')])
