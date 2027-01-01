"""Rebuild all comparison tables offline. Inputs are the anonymised native records."""
from pathlib import Path
from statistics import mean
from math import ceil,dist
import base64,hashlib,gzip,json,csv,io,sys
if not __debug__:raise RuntimeError('Do not disable assertions')
D=Path(__file__).absolute().parent
generate=sys.argv[1:]==['--emit']
def sha(b):return hashlib.sha256(b).hexdigest()
def raw(n):return (D/n).read_bytes()
def load(n):return json.loads(raw(n))
def log(n):
 k=n+'.json'; row=load('compressed.json')[k]
 payload=gzip.decompress(base64.b64decode(b''.join(raw(p).strip()for p in row['parts']),validate=True))
 assert sha(payload)==row['SHA256']and len(payload)==row['bytes']
 return json.loads(payload)
def write(f,b):
 if (D/f).exists()or not generate:assert raw(f)==b,f
 else:
  with(D/f).open('xb')as p:p.write(b)
def dump(name,record):write(name+'.json',(json.dumps(record,ensure_ascii=False,indent=1)+'\n').encode())
def table(name,rows):
 p=io.StringIO();w=csv.DictWriter(p,fieldnames=rows[0].keys(),lineterminator='\n')
 w.writeheader();w.writerows(rows);write(name+'.csv',p.getvalue().encode())
def rnd(n):return round(n,3)
def pct(b,a):return round((b/a-1)*100,2)if a else None
def stats(values):
 d=sorted(values);n=len(d)
 return dict(n=n,mean=rnd(mean(d)),p50=d[ceil(.50*n)-1],p95=d[ceil(.95*n)-1],max=d[-1],sum=rnd(sum(d)))
def wgc(gc,start,wall):
 # Intersection solely in the performance.now clock. Never subtract GC as CPU.
 return rnd(sum(max(0,min(start+wall,t+d)-max(start,t))for t,d,*_ in gc))
s=load('source.json');proof=load('build.json');files=load('files.json')
assert len(files)==121 and len(load('manifest.json'))==101
assert sha(raw('files.json'))=='e5bc57ceb05d944bc4638ffa55ebfb4943f50cae21593e364f8e360b2d84c99a'
assert s['oldSource']==s['reverseVerified']=='c0fb5bfd4628709bbc3461ce0abe12157bc0927561c21bfab7c96801d4a0831d'
assert s['oldWeb']=='b571493a29fe120239530cf64058295e7b2cf7554e58e7fbf815bd73e974c9e1'
assert sha(raw('stationary.patch'))==s['patchSHA']==load('reverse.json')['delta']==load('apply.json')['delta']
assert proof['source']==s['source']==load('apply.json')['output']==load('reverse.json')['input']
assert load('reverse.json')['output']==load('apply.json')['input']==s['oldSource']
assert proof['sourceFiles']==877 and proof['pins']==106 and s['unchanged']==869 and len(s['changed'])==8
assert proof['typecheck']and proof['identicalAssets']==70 and proof['storage']==30 and proof['rejected']==6
assert proof['manifest']==load('launcher.json')['web']
assert proof['effective']==57 and not proof['flagsAdded']and proof['chunks']==proof['reachable']==29
for f in load('manifest.json'):assert files['web/'+f['name']]==f['sha256']
order=load('order.json')
assert order['source']==sha(raw('travel.mjs'))and len(order['order'])==104
assert all(r[1:]==(['A1','B']if i%2==0 else['B','A1'])for i,r in enumerate(order['order']))
profile=log('profile');old=load('scopes.json')
assert old['plan']==profile['plan']=='84b0f5e1124c0d7a027c01ce8a58eeb8399a8a0390d049524d31d1b38e43d4a3'
assert len(old['measure'])==108 and len(profile['solves'])==110
assert profile['frames'][-1]['queries']==14413 and profile['frames'][-1]['fullIndexes']==24
spans=[]
for row in old['measure']:
 spans.append(dict(solveNo=row['n'],stage=row['stage'],wallMs=row['wall']/1000,cpuMs=row['cpu']/1000,
    **{k:row['s'].get(k,[0,0,0])[2]/1000 for k in old['layers']},
    gcOverlapWallMs=wgc(old['gc'],row['begin']/1000,row['wall']/1000),full=row['total'],age=row['age'],held=row['held']))
 for i,q in [(1,'wall'),(2,'cpu')]:assert sum(v[i]for v in row['s'].values())==row[q]
table('breakdown',spans)
sample=max(spans,key=lambda z:z['cpuMs'])
attribution={'old':old['pin'],'scopes':{},'slowest':sample,'no71':next(x for x in spans if x['solveNo']==71),'filters':old['filters']}
for k in old['layers']:
 matches=[r['s'][k]for r in old['measure']if k in r['s']]
 attribution['scopes'][k]=dict(count=sum(x[0]for x in matches),cpuMs=stats([x[2]/1000 for x in matches]),wallMs=stats([x[1]/1000 for x in matches]))
dump('attribution',attribution)
summary={};metrics=[];activations=[];timers=[];slow=[];paired=[];tracked=[]
def canonical(q):
 return [{k:v for k,v in f.items()if k not in ('window','restored')}for f in q['frames']]
def selected(tag,scope):
 if scope=='full':return True
 if scope=='regular':return tag.startswith(('surface-','underground-'))and 'prime'not in tag
 if scope=='arrive':return tag.endswith('-arrival')
 if scope=='travelIdle':return tag.endswith('-idle')
 if scope=='look':return '-turn'in tag or '-still'in tag
 if scope=='moving':return '-walk'in tag or '-brake'in tag
 if scope in ['surface','underground']:return tag.startswith(scope+'-turn')
 return tag=='birth'if scope=='birth'else '-'+scope in tag
def group(x):return 'entrance'if x=='birth'or x.endswith(('-arrival','-idle'))else x.split('-')[1]
def record(phase,k,q):
 b=q['mode']=='B';f=q['frames'];sol=q['solves'];st=q['steps'];cb=q['callbacks']
 assert q['pin']['observed']==(proof['manifest']if b else s['oldWeb'])
 assert q['pin']['main']==q['plan'] and not q.get('unexpected')
 assert q['webAfter'].endswith('.js') and q['node']=='v24.24.0'
 assert len(cb)==len(f)==(91 if phase=='aba'else 107)
 assert len(st)+2==len(sol)==f[-1]['steps']==(548 if phase=='aba'else 520)
 assert f[-1]['queries']==(72594 if phase=='aba'else 70218)
 assert f[-1]['fullIndexes']==(29 if phase=='aba'else 28)
 assert [r[0]for r in sol]==list(range(1,len(sol)+1))
 for z in f:
  w=z['window']
  assert z['quality']==2 and z['resolution']==1 and z['size']==[1280,720]
  assert (z['bones'],z['clips'],z['vehicles'],z['lifts'])==(65,28,5,2)
  assert z['buffers']==[True,True] and not z['authority']and z['rail']==[False,True,True,True,False,False]
  assert not w['bypass'] and z['steps']==w['steps']
  assert sum(x[0]for x in z['passes'].values())==z['renderer']['calls']
  assert sum(x[1]for x in z['passes'].values())==z['renderer']['triangles']
  if b:assert w['closed']==w['steps']and w['armed']and not(w['failed']or w['borrow']or w['held']or w['unexpected'])and w['off']==w['on'] and w['entries']==w['ends']
  else:assert w['restored']==z['steps']
 for zone in ['surface','underground']:
  start=next(z for z in f if z['stage']==zone+'-still-3')
  frames=[z for z in f if z['stage'].startswith(zone+'-turn')]
  turn=frames[len(frames)//2-1]
  assert abs(turn['yaw']-start['yaw']-3.4)<1e-6 and abs(frames[-1]['yaw']-start['yaw'])<1e-6
  assert dist(start['eye'],turn['eye'])>.3 and all(z['grounded']and z['anim']=='idle' for z in frames)
  assert dist(frames[-1]['p'],turn['p'])<.04
  assert dist(frames[-1]['p'],next(z for z in f if z['stage']==zone+'-walk-4')['p'])>.45
 reused={a[0]for a in q['stages']if a[2]=='reuse'};byframe={}
 for i,z in enumerate(f):
  prior=f[i-1]if i else {};p=prior.get('window',{});w=z['window']
  n=z['steps']-prior.get('steps',0)
  base=sum(2*t[2]for t in sol[prior.get('steps',0):z['steps']])
  delta=lambda name:w.get(name,0)-p.get(name,0)
  writes=delta('off')+delta('on')if b else base
  assert writes==base-2*sum(x[2] for x in sol[prior.get('steps',0):z['steps']]if x[0]in reused)+2*delta('range')
  tag=z['stage']
  if tag=='birth'or '-walk-'in tag or '-turn1-'in tag or tag.endswith(('-idle','-arrival'))or n==1:
   assert writes==base and delta('entries')==delta('retained')==0,tag
  if z['anim']in ('start','run','brake'):assert not delta('retained')
  byframe[tag]=(n,delta('entries'),delta('retained'),delta('range'),delta('interrupts'),base,writes)
  if b:tracked.append(dict(test=phase,stage=tag,steps=n,cbN=z['steps'],anim=z['anim'],entered=delta('entries'),reused=delta('retained'),
      woke=delta('range'),interrupt=delta('interrupts'),enabledAfter=z['window']['held'],queries=z['queries']-prior.get('queries',0),indexes=z['fullIndexes']-prior.get('fullIndexes',0),base=base,writes=writes))
 for scope in ('full','regular','birth','prime','arrive','travelIdle','still','turn','look','turn1','turn2','turn3','turn6','surface','underground','walk','brake','moving'):
  choose=lambda tag:selected(tag,scope)
  data={'step':[x[1:3]for x in st if choose(x[0])],'callback':[x[1:3]for x in cb if choose(x[0])],'solve':[x[3:5]for x in sol if choose(x[1])]}
  if not data['step']:continue
  for part,series in data.items():
   for axis,label in enumerate(['wall','cpu']):
    metrics.append(dict(test=phase,mode=k,scope=scope,part=part,clock=label,**stats([row[axis]for row in series])))
  if b:
   rows=[u for key,u in byframe.items()if choose(key)]
   n,ent,reuse,wake,lost,base,writes=map(sum,zip(*rows))
   activations.append(dict(test=phase,scope=scope,callbacks=len(rows),used=sum(u[2]>0 for u in rows),
       steps=n,entries=ent,reused=reuse,reusedPct=round(reuse/n*100,2),woke=wake,interrupts=lost,baseline=base,candidate=writes,pct=pct(writes,base)))
 for event in ('normal','normal-exit','entry','reuse','exit'):
  items=[a for a in q['stages']if a[2]==event]
  for axis,c in [(3,'wall'),(4,'cpu')]:
   if items:timers.append(dict(test=phase,mode=k,kind=event,clock=c,**stats([x[axis]for x in items])))
 for scope in ['birth','prime','arrive','travelIdle','turn','still','walk','brake']:
  row=max((r for r in st if selected(r[0],scope)),key=lambda r:r[2])
  tag,wall,cpu,start=row
  idx=[r for r in st if r[0]==tag].index(row)
  full=[r for r in sol if r[1]==tag][idx];number=full[0]
  pre=[r for r in q['stages']if r[0]==number]
  y=next(v for v in cb if v[0]==tag)
  j=next(i for i,z in enumerate(f)if z['stage']==tag)
  slow.append(dict(test=phase,mode=k,scope=scope,tag=tag,n=number,wall=wall,cpu=cpu,nativeCpu=full[4],gcOverlapWall=wgc(q['gc'],start,wall),
      mask=pre[0][2],maskWall=rnd(sum(r[3]for r in pre)),cbCpu=y[2],cbGCWall=wgc(q['gc'],y[3],y[1]),cbRebuild=f[j]['fullIndexes']-(f[j-1]['fullIndexes']if j else 0)))
 w=f[-1]['window']
 return dict(callbacks=len(f),steps=len(st),solves=len(sol),queries=f[-1]['queries'],full=f[-1]['fullIndexes'],
  stepsSeconds=rnd(len(st)/60),callbackSeconds=rnd(sum(r[1]for r in cb)/1000),startupThroughBirth=q['startup'],
  peakMiB=rnd(q['peakKiB']/1024),routeMiB={k:rnd(v/1048576)for k,v in q['routeMemory'].items()},
  roster=[min(z['colliders']for z in f),max(z['colliders']for z in f)],liveForge=[min(z['active']for z in f),max(z['active']for z in f)],
  mask=[min(z['masked']for z in f),max(z['masked']for z in f)],reused=w.get('retained',0),writes=2*w['off']if b else sum(2*r[2]for r in sol),
  interrupt=w.get('interrupts',0),restore=w['restored'],finalHeld=w.get('held',0))

for phase,keys in [('aba',['A1','B','A2']),('pair',['A1','B'])]:
 ds=[log(('pair-'if phase=='pair'else '')+k)for k in keys]
 for q in ds:
  assert canonical(q)==canonical(ds[0])
  assert q['actions']==ds[0]['actions']
  assert [a[:3]for a in q['solves']]==[a[:3]for a in ds[0]['solves']]
  assert [a[0]for a in q['steps']]==[a[0]for a in ds[0]['steps']]
  assert [a[0]for a in q['callbacks']]==[a[0]for a in ds[0]['callbacks']]
 summary[phase]={k:record(phase,k,q)for k,q in zip(keys,ds)}
 if phase=='pair':
  for scope in ('regular','turn','turn1','turn2','turn3','turn6','still','surface','underground','walk','brake','moving','prime','arrive'):
   for segment in ('callbacks','steps'):
    for axis,unit in [(2,'cpu'),(1,'wall')]:
     a,b=[[r[axis]for r in q[segment]if selected(r[0],scope)]for q in ds]
     assert len(a)==len(b)>0
     paired.append(dict(scope=scope,part=segment,clock=unit,n=len(a),wins=sum(x>y for x,y in zip(a,b)),ties=sum(x==y for x,y in zip(a,b)),
       meanPct=pct(mean(b),mean(a)),p95Pct=pct(stats(b)['p95'],stats(a)['p95']),maxPct=pct(max(b),max(a))))
table('metrics',metrics);table('activation',activations);table('gates',timers);table('slow',slow);table('windows',tracked);table('paired',paired)
g=load('guards.json')
assert g['base']==ds[-1]['frames'][-1]['window']and g['complete']and g['locks']
assert not g['end']['held'] and not g['end']['borrow'] and g['end']['off']==g['end']['on']
assert len(g['cases'])==7
for a in g['cases']:
 assert a['before']==a['writes']==6140 and not a['after'] and not a['borrowed']and a['interrupts']==1
 assert a['untilFrameEnd'][1:]==[0,0]
cases={x['name']:x['evidence']for x in g['cases']}
assert cases['borrowed-predicate']['during']==dict(held=0,rawOther=True,publicOther=True,self=True,rawAgain=True)
assert cases['borrowed-predicate']['calls']==1
assert cases['handle']['result']and cases['cached']['result']and cases['index-before-rebuild']['restoredBoth']
assert cases['oversize-query']['restored']and cases['point-multi']['inside']
late=cases['late-physical-obstacle']
assert late['sensorSeen']and late['creation']==dict(other=True,self=True,held=0)
assert [x[0]for x in late['hits']]==['late','support']*4
assert max(x[1]for x in late['hits'][::2])<min(x[1]for x in late['hits'][1::2])
jump=g['jump']['jump']
assert all(r[-1]==0 for r in jump)and abs(jump[-1][3]-g['jump']['bottom'])<.01
assert jump[-1][2]and set(r[1]for r in jump)=={'jump','air','fall','land'}
for case in ('on','off','solve'):
 edge=load('edge-'+case+'.json');w=edge['finished']
 assert edge['rapier']=='0.17.3'and edge['source']==s['changed']['src/world/solver-regions.ts']['new']
 assert edge['failure']==case and edge['prop']['contact']and edge['prime']['retained']==0
 assert edge['sixStepWrites']==12 and edge['afterIndex']==[0]*12+[6]
 for k in ('inputBreak','foreign','readError','ctrl','multi','wide','invalid','disallowed','finally','recovered'):
  assert edge[k]==[1]*7,k
 assert edge['actualWrites']['off']==edge['actualWrites']['on']and not w['held']and not w['armed']
 assert w['failed']==1 and not w['borrow']
summary['faults']=dict(fullWorld=list(cases),jumpCallbackN=len(jump),edge=['on','off','solve'],after=g['end'])
a,b=[log('station-'+mode+'-station')for mode in 'ab']
wa,wb=[log('station-'+mode+'-station-write')for mode in 'ab']
for k in a:
 if k not in ('runId','candidate','boot','calls','startLoad','endLoad','hooked','pin','duration','peakKiB','final'):assert a[k]==b[k],k
assert len(wa)==len(wb)==a['frames']==271 and a['inputs']==118 and a['end']==1287
assert a['pin']['observed']==s['oldWeb']and b['pin']['observed']==proof['manifest']
assert a['guards']==[5,2,[True,True]]and a['saveUnchanged']and not a['missing']and a['high']
assert [x[0]for x in a['events']]==['pre-call','passenger','deploy','plate','aisle','bench','sit','seated','stand','exit','platform','retract','off']
assert all(u[:2]==v[:2]and v[2]==v[6]==v[8]==v[11]==v[12]==0 and v[3]==v[4]for u,v in zip(wa,wb))
assert all(v[10]==10 for v in wb if v[0]>=84)
assert b['final']['entries']==b['final']['ends']==2 and b['final']['closed']==1287
assert a['final']['restored']==b['final']['restored']+10==1287
assert a['steps'][-1][-2:]==[172443,92]and a['steps'][-1][7:12]==['docked','walk',0,'brake',False]
assert min(x[1]for x in wa)==max(x[1]for x in wa)==6143
summary['station']=dict(callbacks=a['frames'],steps=a['end'],inputSHA=a['inputSha'],frameSHA=a['frameSha'],queries=a['steps'][-1][-2],
 fullIndexes=a['steps'][-1][-1],rest=[v[0]for u,v in zip(wb,wb[1:])if v[10]!=u[10]],reused=b['final']['retained'],
 baseline=2*6143*1287,candidate=b['final']['off']+b['final']['on'],activationAfterCall=0,
 callsByMode={k:dict(cpuMs=stats([v[0]/1e3 for v in q['calls']]),wallMs=stats([v[1]/1e3 for v in q['calls']]),peakMiB=rnd(q['peakKiB']/1024))for k,q in [('A',a),('B',b)]})
summary['decision']='HOLD'
dump('summary',summary)
print('Records verified. Same input and route. No release. See activation.csv, paired.csv, slow.csv and summary.json.')
