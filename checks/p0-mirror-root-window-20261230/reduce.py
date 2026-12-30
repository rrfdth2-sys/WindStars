"""Produce small, coordinate-free evidence. Use only after A1, B, A2 and both field negatives."""
import csv,hashlib,json,math,sys,shutil
from pathlib import Path
assert __debug__
w,out,prior=map(lambda k:Path(k).resolve(),sys.argv[1:])
assert w!=out
out.mkdir(parents=True,exist_ok=True)
def get(k):return json.loads((w/k).read_bytes())
def digest(k):return hashlib.sha256((w/k).read_bytes()).hexdigest()
def emit(k,v):(out/k).write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n')
def table(k,rows):
 with (out/k).open('w',newline='')as h:
  t=csv.DictWriter(h,fieldnames=list(rows[0]),lineterminator='\n')
  t.writeheader();t.writerows(rows)
def q(v):return round(v,6)
def quant(v):return [q(sorted(v)[math.ceil(p*len(v))-1]) for p in (.5,.95,1)]
for k in ['budget.json','guards.json','types.json','negatives.json','gates.json','window.json']:
 shutil.copyfile(w/k,out/k)
shas=['engine.ts','profile.json','bindings.ts','clock.node']
manifest=get('window.json')
assert len(manifest['cells'])==56
assert get('types.json')['pin']==manifest['pin']==digest('area/window.wsrc')
assert get('types.json')['epoch']==manifest['epoch'] and manifest['profile']==get('profile.json')['epoch']
info={'source':get('profile.json')['commit'],'inputs':{k:digest(k) for k in shas},
      'privateHost':'native WorldCore / Node UI and disk adapter / no GPU',
      'web':'NOT RUN','android':'NOT RUN','apkEntry':'NOT RUN','physicalColdRead':'NOT RUN',
      'arms':{},'runs':1,'enabled':False}
frames=[];marks=[];geometry=[];summary=[];changes=[];scenes=[];motion=[];pauses=[];phase=[];refMotion=None
for arm in ['A1','B','A2']:
 def name(k):return arm+'.'+k
 assert (w/name('exit')).read_text().strip()=='0'
 data=get(name('raw.json'));obs=get(name('observed.json'))
 assert obs['arm']==arm and obs['build']==get('types.json')['candidate']
 s=data['summary'];r=data['rows'];ep=obs['details']
 assert s['quality']==2 and not s['adaptive']and s['step']==1/60 and not s['saved']
 assert s['origin']and s['dest']and s['layer']and not s['mount']and s['capsule']and s['grounded']
 assert s['total']==7784 and s['paused']==9 and s['confirm']['steps']==1 and len(r)==len(obs['frames'])==22
 assert all(x['count']==x['solves']==x['step1']-x['step0'] and x['pins']and not x['fallback']for x in r)
 assert len(s['cal'])==257 and len(s['traceTail'])==5
 assert all(x['fixed']==x['solves']==y['count']and x['queries']==y['queries']and x['owner']==y['step1']for x,y in zip(s['traceTail'],r[17:]))
 assert all(row['grounded']for row in r[16:])
 scenes.append([(row['actor'],row['cam'])for row in r[16:]])
 assert r[17]['actor']==r[21]['actor']and r[17]['cam']==r[21]['cam']and r[17]['cam']!=r[18]['cam']
 if arm=='A1':refMotion=r
 for i in range(16,22):
  x=r[i];prev=0
  if i>16:
   prev=r[i-1]['acc']
   assert abs(prev+x['dt']-x['count']/60-x['acc'])<1e-10
  motion.append(dict(arm=arm,i=i,actorDeltaM=math.dist(x['actor'],refMotion[i]['actor']),
    cameraDeltaM=math.dist(x['cam'],refMotion[i]['cam']),accMs=round(x['acc']*1000,9),
    simTime=round(x['simTime'],10),fixed=x['count'],queries=x['queries']))
 m={x['tag']:x for x in obs['marks']};base=m['tab']
 assert len(m)==len(obs['marks']) and (ep is not None)==(arm=='B')
 def rel(t):return q(t-base['t'])
 for key,x in m.items():
  marks.append(dict(arm=arm,tag=key,ms=rel(x['t']),threadMs=q((x['thread']-base['thread'])/1e3),
     processMs=q((x['proc']-base['proc'])/1e3),
     **{k:x[k]for k in ['rss','heap','external','buffers','hwm','ready','held','inflight','read','vol','invol','major','fsRead']},
     markUs=q(x['markUs'])))
 for i,(x,y) in enumerate(zip(r,obs['frames'])):
  a,am,b,bm=y['counts']
  assert y['i']==i and a+b==y['g']['enter'] and len(x['wall'])==len(x['thread'])==11
  line=dict(arm=arm,i=i,stampMs=rel(x['stamp']),gapMs=q(x['gap']),dtMs=q(x['dt']*1e3),
       wallMs=q(x['wallUs']/1000),threadMs=q(x['threadUs']/1000))
  for label,index in [('sim',4),('other',6),('eco',7),('grass',8)]:
   for clock,suffix in [('wall','Ms'),('thread','CpuMs')]:
    t=x[clock];line[label+suffix]=q((t[index]-t[index-1])/1e3)
  line.update({k:int(x[k])for k in ['step0','step1','count','solves','queries','active','registered','updates','pins','fallback','grounded','children']})
  line.update(original=a,originalMask=am,compact=b,compactMask=bm)
  for k in ['g','u']:
   for j in ['enter','leave','total']:line[k+j]=y[k][j]
  line.update(snapshotUs=q(x['snapshotUs']),observerUs=q(y['observerUs']))
  frames.append(line)
 for f in obs['geometry']['result']:
  assert f['matched']==f['overlap']
  geo=dict(arm=arm)
  geo.update({k:v for k,v in f.items()if k not in ('g','u')})
  for k in ['g','u']:geo.update({k+j:v for j,v in f[k].items()})
  geometry.append(geo)
 io=obs['adapter'].copy()
 for k in ['firstRequest','firstBytes','lastRead','lastClose']:io[k]=rel(io[k])if io[k]else None
 if ep:
  assert ep['hits']==sum(y['counts'][2] for y in obs['frames'])
  assert not ep['held'] and not ep['inflight'] and not io['open'] and not io['readsLive']
  assert io['requests']==1 and sum(y['counts'][0] + y['counts'][2] for y in obs['frames'][16:])==63
  for k in ['start','received','hashed','verified','select','stop','settle']:ep[k]=rel(ep[k]) if ep[k] else None
 else:assert not io['requests']and not sum(y['counts'][2]for y in obs['frames'])
 fields=['cfg','quality','step','node','three','paused','initial','ordinary','interruptedRows','deltaHistory','traceTail',
    'origin','dest','layer','mount','capsule','total','grounded','saved','adaptive','confirm','labels']
 info['arms'][arm]={'heldAtEnd':obs['held'],'host':{k:s[k]for k in fields},'adapter':io,'loader':ep,
   'readyState':obs['before'],'finalState':obs['after'],'cameraTurnedAndReturned':True,'sameActor':True,
   'memoryPages':[get(name(k)) for k in ['pre','post']],
   'clockUs':{'calls':len(s['cal']),'wall':quant([t[0]for t in s['cal']]),'thread':quant([t[1]for t in s['cal']])},
   'digestAfterMs':q(obs['geometry']['ms']),'rawHashes':[digest(name(k))for k in ('raw.json','observed.json')],
   'startsEnds':[(w/name(k)).read_text().strip()for k in ['start','end']],
   'load1m':[float(line.split()[0]) for line in (w/name('load')).read_text().splitlines()]}
 def period(x,y,col='t'):return q((m[y][col]-m[x][col])/(1 if col=='t' else 1e3))
 def cost(x,y):return [period(x,y,c)for c in ['t','thread','proc']]
 for i in range(5,10):
  k='pause'+str(i);priorKey='pause'+str(i-1)if i>5 else 'tabDone'
  pauses.append(dict(arm=arm,stop=k,start=priorKey,**dict(zip(['ms','threadMs','processMs'],cost(priorKey,k))),
    bytesRead=m[k]['read']-m[priorKey]['read'],ready=m[k]['ready'],
    involuntary=m[k]['invol']-m[priorKey]['invol'],voluntary=m[k]['vol']-m[priorKey]['vol']))
 for section,lo,hi in [('prepare','tab','click'),('handle','click','confirmed'),('land','confirmed','end16'),
     ('settle','end16','end17'),('out','end17','end19'),('back','end19','end21')]:
  phase.append(dict(arm=arm,section=section,start=lo,end=hi,**dict(zip(['ms','threadMs','processMs'],cost(lo,hi)))))
 d=dict(arm=arm)
 for key,start,end in [('tabToClick','tab','click'),('tabToStable','tab','end17'),('mapToStable','map','end17'),
   ('clickToGrounded','click','end16'),('confirmEndToGrounded','confirmed','end16'),('clickToStable','click','end17'),
   ('tabToReturn','tab','end21'),('tabToDrained','tab','drained'),
   ('mapToReturn','map','end21'),('turn','end17','end21'),('firstOuter','start16','end16'),
   ('fromClick','click','end21'),('fromGrounded','end16','end21')]:
  d.update({key+k:v for k,v in zip(['Ms','CpuMs','ProcMs'],cost(start,end))})
 if ep:
  for title,start in [('requestToClick','request'),('requestToStableOuter','request'),('requestToReturn','request')]:
   end={'requestToClick':'click','requestToStableOuter':'end17','requestToReturn':'end21'}[title]
   info['arms'][arm][title]=dict(zip(['ms','threadMs','processMs'],cost(start,end)))
  info['arms'][arm]['prepThroughReturnMs']=q(rel(m['end21']['t'])-ep['start'])
 d.update(confirmMs=q(s['confirm']['wall']/1e3),confirmCpuMs=q(s['confirm']['thread']/1e3),
     prepToStableMs=q(rel(m['end17']['t'])-ep['start']) if ep else '',
     requestToStableMs=q(rel(m['end17']['t'])-io['firstRequest'])if ep else '',
     firstMs=q(r[16]['wallUs']/1e3),firstCpuMs=q(r[16]['threadUs']/1e3),
     firstGrassMs=q((r[16]['wall'][8]-r[16]['wall'][7])/1e3),
     firstGrassCpuMs=q((r[16]['thread'][8]-r[16]['thread'][7])/1e3),
     firstIntervalMs=q(r[17]['gap']),turnMaxIntervalMs=q(max(x['gap']for x in r[18:])),
     turnMaxCallbackMs=q(max(x['wallUs']for x in r[18:])/1e3),
     entered=obs['frames'][16]['g']['enter'],original=obs['frames'][16]['counts'][0],hits=obs['frames'][16]['counts'][2],
     wholeOriginal=sum(y['counts'][0]for y in obs['frames'][16:]),wholeHits=sum(y['counts'][2]for y in obs['frames'][16:]),
     activeGrassMs=q(sum((f['wall'][8]-f['wall'][7])/1e3 for f in r[16:])),
     activeGrassCpuMs=q(sum((f['thread'][8]-f['thread'][7])/1e3 for f in r[16:])),
     turnMaxGrassMs=q(max((f['wall'][8]-f['wall'][7])/1e3 for f in r[18:])),
     peakReturn=m['end21']['hwm'],rssStart=m['tab']['rss'],rssReturn=m['end21']['rss'],
     rssPeakObserved=max(x['rss'] for x in m.values() if base['t']<=x['t']<=m['end21']['t']),
     buffersPeakObserved=max(x['buffers'] for x in m.values() if base['t']<=x['t']<=m['end21']['t']),
     heapPeakObserved=max(x['heap'] for x in m.values() if base['t']<=x['t']<=m['end21']['t']),
     rssPreDelta=m['click']['rss']-m['tab']['rss'],buffersPreDelta=m['click']['buffers']-m['tab']['buffers'],
     peakBefore=m['tab']['hwm'],peakStable=m['end17']['hwm'],peakEnd=m['drained']['hwm'])
 summary.append(d)
assert len(geometry)==18
info['maxCameraDeltaVsA1']=max(x['cameraDeltaM']for x in motion)
info['maxActorDeltaVsA1']=max(x['actorDeltaM']for x in motion)
info['allLaterPosesExact']=all(not x['cameraDeltaM']and not x['actorDeltaM']for x in motion if x['i']>16)
info['allStableStateEqual']=all(q['readyState']==info['arms']['A1']['readyState']for q in info['arms'].values())
info['geometryEqual']=all(geometry[j]=={**geometry[j%6],'arm':geometry[j]['arm']}for j in range(18))
info['cameraAndActorEqual']=scenes[0]==scenes[1]==scenes[2]
orig=list(csv.DictReader((prior/'geometry.csv').open()))
assert hashlib.sha256((prior/'geometry.csv').read_bytes()).hexdigest()=='b728ebe4813fa45149aa66c36afc80a70b948004b2a5319f2ea71a3bb517346a'
info['oldWindowsMatched']=sum(all(str(g[k])==orig[i%6][k] for k in g if k not in ['arm','overlap','matched'])for i,g in enumerate(geometry))
for a in (summary[0],summary[2]):
 b=summary[1]
 for k in summary[0]:
  if k=='arm' or k in ['original','hits','entered','wholeOriginal','wholeHits','rssPreDelta','buffersPreDelta'] or not a[k]:continue
  changes.append(dict(baseline=a['arm'],metric=k,A=a[k],B=b[k],delta=q(b[k]-a[k]),pct=q(100*(b[k]/a[k]-1))))
for f,records in [('frames.csv',frames),('marks.csv',marks),('geometry.csv',geometry),('intervals.csv',summary),('changes.csv',changes),('motion.csv',motion),('pauses.csv',pauses),('phases.csv',phase)]:table(f,records)
emit('observed.json',info)
print('One A/B/A',len(frames),'callbacks,',len(geometry),'views. Geometry',info['geometryEqual'],info['oldWindowsMatched'],'same poses',info['cameraAndActorEqual'])
