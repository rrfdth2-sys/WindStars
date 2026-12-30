"""Independent public replay of timing arithmetic, control checks and scope. No game, binary or network."""
import csv,hashlib,json,math,re,sys
from pathlib import Path
assert __debug__
p=Path(__file__).resolve().parent
def get(k):return json.loads((p/k).read_bytes())
def checked(b):return hashlib.sha256(b).hexdigest()
def matches(x):return bool(re.fullmatch('[0-9a-f]{64}',x))
def eq(a,b):assert abs(float(a)-float(b))<=.000003,(a,b)
def rows(name):
 with (p/(name+'.csv')).open(newline='')as h:return list(csv.DictReader(h))
def sub(v,a):return [r for r in v if r['arm']==a]
sums=(p/'SHA256SUMS').read_text().splitlines()
names=set()
for line in sums:
 h,f=line.split('  ');assert f not in names and Path(f).name==f and matches(h)
 assert (p/f).is_file()and not (p/f).is_symlink()and checked((p/f).read_bytes())==h,f
 names.add(f)
assert {f.name for f in p.iterdir()if f.is_file()}==names|{'SHA256SUMS'}
assert all(Path(f).suffix in ('.csv','.json','.ts','.py','.mjs','.md','.sh')and (p/f).stat().st_size<40000 for f in names)
a=get('observed.json');g=get('guards.json');n=get('negatives.json')
b=get('budget.json');w=get('window.json');t=get('types.json')
assert b['diskAvailable']>32*2**20 and b['memAvailable']>2*2**30
assert b['maxRequests']==b['activeWindows']==1 and w['headerBytes']==64+48*56==2752
assert len(w['cells'])==56 and sum(r['bytes']for r in w['cells'])+w['headerBytes']==w['bytes']==b['oneAsset']==698880
assert sum(r['bytes']for r in w['cells'][:49])==606024
for i,c in enumerate(w['cells']):
 assert c['id']==i and c['bytes']==392+8*c['groups'] and 0<=c['groups']<=1560
 assert matches(c['data'])and matches(c['digest'])
source=(p/'window.ts').read_text()
assert t['pin']==w['pin']and w['pin']in source and t['epoch']==w['epoch'] and w['epoch']in source
assert t['profile']==w['profile'] and w['profile']in source
assert 'VITE_WS_PRIVATE_K_ROOT_WINDOW==="1"'in source and 'VITE_WS_PRIVATE_K_ROOT_EPOCH===epoch15'in source
assert all(k not in source for k in ['XMLHttpRequest','node:','readSync(','require('])
assert source.count('await fetch(')==1 and 'crypto.subtle.digest("SHA-256",raw)'in source
assert 'await episode15.done'not in (p/'patch.py').read_text()
assert all(w['proof'][k]==h for k,h in t['proof'].items())
assert w['proof']['reversible']and w['proof']['unchangedSuffix']
assert w['proof']['compact']=='49bbff0cd081882cbe365295fdd29e583b19eb8f3878cb168c7a93027026bea6'
assert get('gates.json')==[{'mode':k,'on':k=='valid'}for k in ['empty','disabled','wrong-map','wrong-recipe','wrong-build','valid']]
assert g['otherZoneDropped']and g['releasedOnReturn']and g['oneCellOnly'] and len(g['malformed'])==10
assert t['strict']and t['noEmit']and t['diagnostics']==0 and t['reversible']and t['duplicateRejected']
assert g['overlay']==t['candidate']and g['material']==w['material']and g['reference']==w['cells'][0]['data']
assert all(g[k]for k in ['hidden','duplicate','closeCancelled','selectedKept','qualityFallback','earlyAbort','maskExact','rollback','release'])
assert g['noRetryCalls']==1 and g['retained']==0
assert g['mask']['kept']+g['mask']['removed']==w['cells'][0]['groups']and g['mask']['after']<g['mask']['before']
assert len(g['attempts'])==8
for r in g['attempts']:
 assert r['hits']==int(r['mode']=='normal') and r['fallback']==1-r['hits']
 assert r['broken']==int(r['mode']not in ['normal','stall'])
assert a['source']=='437291b92faa19561ae6b32c5e95fe442f11acd1'and a['runs']==1 and not a['enabled']
assert a['geometryEqual']and all(a[k]=='NOT RUN'for k in ['web','android','apkEntry','physicalColdRead'])
f=rows('frames');m=rows('marks');d=rows('intervals');geo=rows('geometry');motion=rows('motion');pauses=rows('pauses');phases=rows('phases');changes=rows('changes')
assert len(motion)==18 and len(pauses)==15 and len(phases)==18
assert not a['cameraAndActorEqual'] and a['allLaterPosesExact']and a['allStableStateEqual']and a['oldWindowsMatched']==18
assert a['maxActorDeltaVsA1']==0 and a['maxCameraDeltaVsA1']==max(float(r['cameraDeltaM'])for r in motion)<2.19e-7
assert len(f)==66 and len(geo)==18 and len(d)==3 and len(m)==185
assert [r['arm']for r in d]==list(a['arms'])==['A1','B','A2']
for j,agg in enumerate(d):
 arm=agg['arm'];o=a['arms'][arm];h=o['host'];ep=o['loader'];io=o['adapter']
 x=sub(f,arm);marks=sub(m,arm);z={r['tag']:r for r in marks}
 assert len(z)==len(marks)and len(x)==22
 assert h['quality']==2 and not h['adaptive']and not h['mount']and not h['saved']and h['capsule']and h['grounded']
 assert h['step']==1/60 and h['total']==7784 and h['paused']==9 and h['ordinary']=='interrupted'and h['interruptedRows']==3
 assert h['origin']and h['dest']and h['layer']and h['confirm']['steps']==1 and h['confirm']['queries']==32
 assert o['cameraTurnedAndReturned']and o['sameActor']and o['clockUs']['calls']==257
 assert all(o[k]['buffers']==[True,True]for k in ['readyState','finalState'])
 assert o['finalState']['steps']-o['readyState']['steps']==(23 if arm=='A2' else 24)
 assert all(v['pages']==171 and v['files']==1 and v['resident']==v['pages']for v in o['memoryPages'])
 for i,r in enumerate(x):
  assert int(r['i'])==i and int(r['step1'])-int(r['step0'])==int(r['count'])==int(r['solves'])
  assert r['pins']=='1'and r['fallback']=='0'and int(r['gtotal'])==49 and int(r['utotal'])==25
  assert int(r['genter'])==int(r['original'])+int(r['compact'])
  assert int(r['compact'])==0 or (arm=='B'and i in [16,18,20])
  if i>0:
   assert int(r['step0'])-int(x[i-1]['step1'])==int(i==16)
   if i!=16:eq(float(r['stampMs'])-float(x[i-1]['stampMs']),r['gapMs'])
  if i>=16:
   assert int(r['genter'])==int(r['gleave'])==[49,0,7,0,7,0][i-16]
   assert int(r['uenter'])==int(r['uleave'])==[25,0,5,0,5,0][i-16]
   smaller=arm=='A2'and i==20
   assert r['grounded']=='1'and int(r['count'])==(5 if smaller else 6)
   assert int(r['queries'])==(770 if i==16 else 663 if smaller else 785)
   assert int(r['active'])==132 and int(r['registered'])==19662
   if i>16:
    tail=h['traceTail'][i-17]
    assert tail['fixed']==tail['solves']==int(r['count']) and tail['queries']==int(r['queries']) and tail['owner']==int(r['step1'])
  for k in ['wall','thread']:
   suffix='Ms'if k=='wall'else'CpuMs'
   assert sum(float(r[q+suffix])for q in ['sim','other','eco','grass'])<=float(r[k+'Ms'])+.005
 for key,u,v in [('tabToClick','tab','click'),('tabToStable','tab','end17'),('mapToStable','map','end17'),
    ('clickToGrounded','click','end16'),('confirmEndToGrounded','confirmed','end16'),('clickToStable','click','end17'),
    ('tabToReturn','tab','end21'),('tabToDrained','tab','drained'),('mapToReturn','map','end21'),('turn','end17','end21'),
    ('firstOuter','start16','end16'),('fromClick','click','end21'),('fromGrounded','end16','end21')]:
  for label,clock in [('Ms','ms'),('CpuMs','threadMs'),('ProcMs','processMs')]:
   eq(agg[key+label],float(z[v][clock])-float(z[u][clock]))
 for k,v in [('firstMs','wallMs'),('firstCpuMs','threadMs'),('firstGrassMs','grassMs'),('firstGrassCpuMs','grassCpuMs'),
   ('hits','compact'),('original','original'),('entered','genter')]:eq(agg[k],x[16][v])
 eq(agg['confirmMs'],h['confirm']['wall']/1e3);eq(agg['confirmCpuMs'],h['confirm']['thread']/1e3)
 eq(agg['firstIntervalMs'],x[17]['gapMs'])
 eq(agg['turnMaxIntervalMs'],max(float(r['gapMs'])for r in x[18:]))
 eq(agg['turnMaxCallbackMs'],max(float(r['wallMs'])for r in x[18:]))
 for label,tag in [('Before','tab'),('Stable','end17'),('End','drained')]:eq(agg['peak'+label],z[tag]['hwm'])
 for k in ['rss','buffers']:eq(agg[k+'PreDelta'],int(z['click'][k])-int(z['tab'][k]))
 assert int(agg['peakEnd'])==max(int(r['hwm'])for r in marks)
 assert all(int(r['hwm'])>=int(r['rss'])for r in marks)
 for i,row in enumerate(sub(geo,arm)):
  assert row=={**geo[i],'arm':arm}and int(row['i'])==16+i
  assert int(row['gseen'])==49 and int(row['useen'])==25
  assert int(row['matched'])==int(row['overlap'])==49
  assert row['ginside']==('3' if i in (2,3)else'7')
  if i not in(2,3):assert row['sorted']==geo[0]['sorted']and row['gvisible']==geo[0]['gvisible']
 if arm!='B':
  assert ep is None and not io['requests']and agg['requestToStableMs']==''
  continue
 assert not o['heldAtEnd'] and ep['reason']=='returned' and ep['checks']==ep['nSelect']==ep['nFirst']==56
 assert ep['hits']==63 and not ep['misses'] and not ep['broken']and not ep['error']
 assert ep['held']==ep['inflight']==io['open']==io['readsLive']==io['aborted']==0
 assert ep['read']==ep['peak']==io['fsBytes']==w['bytes']and ep['chunks']==11 and io['reads']==12
 assert io['peakOpen']==io['peakRead']==io['opened']==io['finished']==io['requests']==1
 assert ep['start']<=io['firstRequest']<=io['firstBytes']<=io['lastClose']<=ep['received']<=ep['hashed']<=ep['verified']<=ep['settle']<=ep['select']<ep['stop']
 eq(agg['prepToStableMs'],float(z['end17']['ms'])-ep['start'])
 eq(agg['requestToStableMs'],float(z['end17']['ms'])-io['firstRequest'])
 eq(o['prepThroughReturnMs'],float(z['end21']['ms'])-ep['start'])
 for label,tag in [('requestToClick','click'),('requestToStableOuter','end17'),('requestToReturn','end21')]:
  for k in ('ms','threadMs','processMs'):eq(o[label][k],float(z[tag][k])-float(z['request'][k]))
 assert int(z['click']['held'])==int(z['end19']['held'])==w['bytes']and int(z['end20']['held'])==0
for agg in d:
 arm=agg['arm'];o=a['arms'][arm]
 zz={r['tag']:r for r in sub(m,arm)}
 cur=sub(f,arm)[16:];mot=sub(motion,arm)
 assert len(cur)==len(mot)==6
 for i,(row,pair)in enumerate(zip(cur,mot)):
  assert int(pair['i'])==int(row['i'])and float(pair['actorDeltaM'])==0
  if i:assert float(pair['cameraDeltaM'])==0
  assert int(row['count'])==int(pair['fixed']) and pair['queries']==row['queries']
  assert 0<=float(pair['accMs'])<1000/60
  if i:
   budget=float(mot[i-1]['accMs'])+float(row['dtMs'])
   eq(budget,float(pair['accMs'])+int(pair['fixed'])*1000/60)
   eq(float(pair['simTime'])-float(mot[i-1]['simTime']),int(pair['fixed'])/60)
 assert not o['heldAtEnd']and o['readyState']==a['arms']['A1']['readyState']
 assert o['readyState']['steps']==105 and o['readyState']['queries']==13667
 assert o['finalState']['queries']==13667+sum(int(r['queries'])for r in mot[2:])
 eq(agg['peakReturn'],zz['end21']['hwm'])
 eq(agg['rssStart'],zz['tab']['rss']);eq(agg['rssReturn'],zz['end21']['rss'])
 for k in ('rss','heap','buffers'):
  eq(agg[k+'PeakObserved'],max(int(t[k])for t in zz.values()if 0<=float(t['ms'])<=float(zz['end21']['ms'])))
 for k in ('Ms','CpuMs'):eq(agg['activeGrass'+k],sum(float(r['grass'+k])for r in cur))
 eq(agg['turnMaxGrassMs'],max(float(r['grassMs'])for r in cur[2:]))
 eq(agg['wholeHits'],sum(int(r['compact'])for r in cur));eq(agg['wholeOriginal'],sum(int(r['original'])for r in cur))
 assert int(agg['wholeHits'])==63*(arm=='B')and int(agg['wholeOriginal'])==63*(arm!='B')
 intervals=sub(phases,arm);waits=sub(pauses,arm)
 assert len(intervals)==6 and len(waits)==5
 assert intervals[0]['start']=='tab'and intervals[-1]['end']=='end21'
 assert waits[0]['start']=='tabDone'and waits[-1]['stop']=='pause9'
 for batch,endKey in [(intervals,'end'),(waits,'stop')]:
  for idx,c in enumerate(batch):
   st=zz[c['start']];en=zz[c[endKey]]
   if idx:assert batch[idx-1][endKey]==c['start']
   for k in ['ms','threadMs','processMs']:eq(c[k],float(en[k])-float(st[k]))
   if endKey=='stop':
    eq(c['bytesRead'],int(en['read'])-int(st['read']))
    for p1,p2 in [('voluntary','vol'),('involuntary','invol')]:eq(c[p1],int(en[p2])-int(st[p2]))
    eq(c['ready'],en['ready'])
 for k,c in [('Ms','ms'),('CpuMs','threadMs'),('ProcMs','processMs')]:
  eq(agg['tabToReturn'+k],sum(float(t[c])for t in intervals))
  eq(agg['tabToStable'+k],sum(float(t[c])for t in intervals[:4]))
assert max(float(v['ms'])for v in sub(pauses,'B'))>90
for row in changes:
 a0=d[0 if row['baseline']=='A1'else 2];b0=d[1];k=row['metric']
 assert row['A']==a0[k]and row['B']==b0[k]and a0['arm']==row['baseline']
 eq(row['delta'],float(b0[k])-float(a0[k]))
 eq(row['pct'],100*(float(b0[k])/float(a0[k])-1))
assert len(changes)==len(set((r['baseline'],r['metric'])for r in changes))
for k in ['tabToStableMs','tabToStableCpuMs','tabToReturnMs','tabToReturnCpuMs','firstMs','firstGrassCpuMs','turnMaxIntervalMs','turnMaxCallbackMs','clickToGroundedMs']:
 assert float(d[1][k])<min(float(d[0][k]),float(d[2][k]))
for k in ['tabToStableProcMs','tabToReturnProcMs','peakReturn']:assert float(d[1][k])>float(d[2][k])
for k in ['tabToClickMs','tabToClickCpuMs','confirmMs']:assert float(d[1][k])>max(float(d[0][k]),float(d[2][k]))
assert n['fieldOnly']and n['arrivalSpy']and n['negativeRuns']==2 and n['cancelWaitMs']==0 and n['fastWaitMs']==17
c=n['cancel'];s=n['fast']
assert c['ready']==c['hits']==c['fallback']==c['warps']==c['landings']==c['held']==0
assert c['aborted']==c['requests']==1 and c['opened'] and c['unchanged'] and c['release']=='closed'
assert s['ready']==s['atTake']==56 and s['hits']==s['restore']==s['equal']==49
assert s['requests']==s['warps']==s['landings']==1 and s['read']==s['liveHeld']==w['bytes']
assert s['activeAfter']and s['release']=='end-of-test'
assert s['held']==s['inflight']==s['aborted']==s['fallback']==s['broken']==s['original']==s['open']==0
eq(s['startThroughGrassMs'],s['atMs']+s['confirmedMs']+s['grassMs'])
print('Verified',len(names),'hashes, 56 records, 66 native callbacks, 18 views, 185 marks, 18 phases, 15 menu intervals,',len(changes),'deltas, 2 field controls.')
print('Relative to A2: active thread and turn improve. Preparation, confirmation, total process CPU and RSS remain concerns. HOLD / OFF.')
