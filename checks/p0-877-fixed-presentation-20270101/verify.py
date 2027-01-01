"""Recheck captured scope, outcomes AND failures, without production inputs or a network."""
from collections import Counter,defaultdict
import hashlib,lzma,json,math,base64,sys,statistics as st,csv
from pathlib import Path
if not __debug__:raise SystemExit('enable assertions')
d=Path(__file__).resolve().parent
def sha(b):return hashlib.sha256(b).hexdigest()
def load(n):return json.loads((d/n).read_bytes())
def digest(x):return sha(json.dumps(x,sort_keys=True,separators=(',',':')).encode())
def unpack(k,row,d=d):
 b=lzma.decompress(base64.b64decode(b''.join((d/n).read_bytes().strip()for n in row['parts']),validate=True))
 assert sha(b)==row['SHA256']and len(b)==row['bytes']
 if k.endswith('.csv'):return list(csv.DictReader(b.decode().splitlines()))
 return json.loads(b)
manifest=load('raw.json')
raw={k:unpack(k,row)for k,row in manifest.items()}
assert len(raw)==15
if len(sys.argv)==3 and sys.argv[1]=='--show':
 print(json.dumps(raw[sys.argv[2]],ensure_ascii=False,indent=1));sys.exit(0)
prior=d.parent/'p0-877-moving-steel-20270101'
assert sha((prior/'raw.json').read_bytes())=='eecf5aed623c54579f6b8a9ade4d28226bc69f2642948de6dca17b3f91b72c90'
def previous(k):return unpack(k,json.loads((prior/'raw.json').read_bytes())[k],prior)
previousRoute=previous('route-A1.json')
priorContacts=previous('contacts.json')
platform=(d.parent/'p0-877-journal-straight-20270101'/'station.json').read_bytes()
assert sha(platform)=='3ffa15f2894f71ed74154ec26a49dd1f5aa811cfecccfa053a97198e672962ad'
old=json.loads(platform)
P=load('pins.json')['A']
I=load('identity.json')
assert I['source']==I['build']['source']==I['launcher']['source']=='c0fb5bfd4628709bbc3461ce0abe12157bc0927561c21bfab7c96801d4a0831d'
assert I['files']==877 and I['launcher']['directFiles']==121 and I['build']['identicalAssets']==70
assert I['build']['manifest']==P['observed']=='b571493a29fe120239530cf64058295e7b2cf7554e58e7fbf815bd73e974c9e1'
assert I['verification']=='OK 101 '+P['observed'] and I['build']['indexSHA']==P['main']
R,S,T=(raw[f+'.json']for f in ('route','station','detail'))
assert R['plan']==P['main'] and R['pin']==P and R['quality']==2 and not R['adaptive']
assert (R['beforeFirstSettings'],R['checksAfterSettings'])==(0,2)
assert '2 !== 1' in raw['logs.json']['route-1.log']
assert 'is not valid JSON' in raw['logs.json']['approach-1.log']
assert R['actions'][:len(previousRoute['actions'])]==previousRoute['actions']
assert R['gps'][:126]==previousRoute['gps'] and len(R['gps'])==147
assert len(previousRoute['frames'])==21
for a,b in zip(R['frames'],previousRoute['frames']):
 assert {k:v for k,v in a.items()if k not in ['yaw','camera','yard']}==b
assert len(R['frames'])==29
for q in R['frames']:
 assert q['restored']==q['steps'] and not q['window']['bypass']
 assert q['buffers']==[True,True] and (q['vehicles'],q['lifts'],q['bodies'],q['sealed'],q['bones'],q['clips'])==(5,2,627,7784,65,28)
 assert q['closed'] and not q['authority']
 assert q['quality']==2 and q['resolution']==1 and q['size']==[844,390] and q['rail']==[False,True,True,True,False,False]
 assert [sum(z[i]for z in q['passes'].values())for i in (0,1)]==[q['renderer']['calls'],q['renderer']['triangles']]
assert R['frames'][20]['steps']==R['frames'][21]['steps']==R['frames'][22]['steps']==127
assert all(q['grounded']for q in R['frames'][19:])
assert abs(R['frames'][-1]['yaw']-R['frames'][20]['yaw']-1.26)<1e-7
for x in [S,T]:
 assert x['runId']=='A' and not x['candidate'] and x['high'] and x['saveUnchanged']
 assert x['inputSha']=='abe66fb916a2561a1f01a54b4f412e68a7bbcebb0906d8e94407758024d812d8'
 assert x['frameSha']=='2e3bfe4cc4229cf614dfc723e0536dce6234527b30642417e31ae79603778040'
 assert x['frames']==260 and x['guards']==[5,2,[True,True]] and x['start']==0 and x['end']==1221
 assert x['final']['steps']==x['final']['restored']==1221 and not x['final']['bypass']
 for k in set(old)-set(['runId','candidate','boot','calls','startLoad','endLoad','hooked','duration','peakKiB']):assert x[k]==old[k],k
 assert [x[0]for x in x['events']][-6:]==['seated','stand','exit','platform','retract','off']
 assert x['steps'][-1][4:7]==[1,1,0] and x['steps'][-1][9:14]==[0,'brake',False,True,False]
def pct(a,b):return round(100*a/b,4) if b else None
def ms(us):return round(us/1000,4)
def stats(a):
 v=sorted(a)
 return [len(v),ms(sum(v)),ms(st.median(v)),ms(v[math.ceil(len(v)*.95)-1]),ms(v[-1])] if v else [0,0,None,None,None]
def stepList(w):return [t for f in w for t in f['steps']]
def event(m,s):
 names=m['names']
 for i,p,a,b,c,e in s['events']:yield names[i],names[p] if p>=0 else None,a,b,c,e
draw=['physicsDraw','camera','rigPose','railDraw','railUI','fxDraw','wakeDraw','fishDraw']
small={'yardControls','yardJSON','coachControls','coachText','coachJSON'}
other={'worldTick','tour','journal','fishTick','visit','wakeTick'}
report={'yardReport','coachReport'}
def validate(m):
 for q in m['windows']:
  assert [x[0] for x in event(m,q['outside'])]==draw
  assert all(x[1]==None for x in event(m,q['outside']))
  assert len(q['steps'])<=6
  for s in q['steps']:
   a=list(event(m,s))
   assert a[-1][0]=='step' and a[-1][1]==None and all(x[1]for x in a[:-1])
   assert not any(x[0]in draw for x in a)
   assert abs(sum(x[4]for x in a)-a[-1][2])<3 and sum(x[5]for x in a)==a[-1][3]
   names=Counter(x[0]for x in a)
   for k in ['pad','rail','step','worldTick','fishTick']:assert names[k]==1,(k,names)
   assert names['yardJSON']+names['coachJSON']==1
   assert names['play']==names['movement'] and names['movement']<=1
   assert len(s['encoded'])==1
def study(x,parts):
 m=x['meter'];w=m['windows'];validate(m)
 allSteps=stepList(w)
 by=defaultdict(list)
 writes=defaultdict(lambda:[0]*4);chars=Counter();cost=Counter()
 for f in w:
  for idx,s in enumerate(f['steps']):
   early=idx+1<len(f['steps'])
   for k,v in s['writes'].items():
    for j,z in enumerate(v):
     writes[k][j]+=z
     if early:writes[k][2+j]+=z
   chars.update(s['encoded'])
   for k,p,a,b,c,e in event(m,s):
    by[k].append((a,b,c,e,early))
  for k,p,a,b,c,e in event(m,f['outside']):by[k].append((a,b,c,e,False))
 def tab(rows):
  inc=stats(z[0]for z in rows)
  return inc+[ms(sum(z[1]for z in rows)),ms(sum(z[2]for z in rows)),ms(sum(z[3]for z in rows)),ms(sum(z[2]for z in rows if z[4]))]
 def phase(sw):
  ss=stepList(sw);wall=[q['wall']for q in sw];cpu=sum(q['cpu']for q in sw)
  a=[t for q in sw for s in q['steps'][:-1] for t in event(m,s)]
  early=sum(max(len(q['steps'])-1,0)for q in sw)
  stime=[s['events'][-1][2]for s in ss];scpu=sum(s['events'][-1][3]for s in ss)
  picked=sum(z[4]for z in a if z[0]in small)
  return dict(callback=stats(wall),cbThread=ms(cpu),step=stats(stime),stepThread=ms(scpu),
   earlierSteps=early,uiSelf=ms(picked),uiSelfThread=ms(sum(z[5]for z in a if z[0]in small)),
   uiVsCbPct=pct(picked,sum(wall)),uiVsFixedPct=pct(picked,sum(stime)),
   plusReportSelf=ms(sum(z[4]for z in a if z[0]in small|report)),
   otherMixed=ms(sum(z[4]for z in a if z[0]in other)))
 return dict(entries=len(allSteps),callbacks=len(w),histogram=dict(sorted(Counter(len(q['steps'])for q in w).items())),
   peakKiB=x['peakKiB'],startLoad=x.get('startLoad'),endLoad=x.get('endLoad'),
   emptyScopeWallUs=round(sum(t[1]for t in m['calibrate'])/sum(t[0]for t in m['calibrate']),3),
   writes=dict(sorted(writes.items())),jsonChars=dict(chars),calls={k:tab(rows)for k,rows in sorted(by.items())},
   partitions={'all':phase(w),**{k:phase(w[a:b])for k,a,b in parts}})

routeParts=[('first',0,1),('warm',1,9),('surfaceWalk',9,15),('caveArrival',15,16),('caveWalk',16,21),('paused',21,23),('turn',23,None)]
coachParts=[('before',0,3),('call',3,119),('board',119,188),('sit',188,195),('stand',195,217),('exit',217,258),('retract',258,260)]
summary={'resolution':'No production change. Keep per-step protections. Native-only, no GPU.',
 'route':study(R,routeParts),'station':study(S,coachParts),'detail':study(T,coachParts)}
assert len(stepList(R['meter']['windows']))==147
assert [len(q['steps'])for q in R['meter']['windows']][-8:]==[0,0,1,2,3,4,5,6]
assert [len(q['steps'])for q in R['meter']['windows'][:21]]==[6]*21
assert summary['station']['writes']==summary['detail']['writes']
for x in [S,T]:
 step=0
 for k,w in zip(x['steps'],x['meter']['windows']):
  step+=len(w['steps'])
  assert k[0]==step
 assert step==1221
def nested(m,a,b):
 ss=stepList(m['windows'])[a:b]
 parents=Counter()
 buckets=defaultdict(list)
 early=0
 for s in ss:
  rows=list(event(m,s));stack=[];local=0
  for i,(k,p,dur,ct,selfW,selfC) in enumerate(rows):
   if k=='nativeTree':parents[p]+=1
   if k in ['bench','coachPresent','coachRider','cabinFloor','pinReport','nativeTree']:
    buckets[k].append(dur)
   if k=='bench'and p=='coachPresent':
    local+=1
    buckets['bench'+str(local)].append(dur)
    if i>=3 and rows[i-2][:2]==('nativeTree','bench'):
     assert rows[i-3][:2]==('openIndex','bench') and rows[i-1][:2]==('closeIndex','bench')
     buckets['indexedBench'+str(local)].append(dur)
     buckets['insideNative'].append(rows[i-2][2])
     buckets['insideOpen'].append(rows[i-3][2])
     buckets['insideClose'].append(rows[i-1][2])
  if a>=945 and b<=1013:assert local==2
 return {'steps':len(ss),'treeParents':dict(parents),**{k:stats(v)for k,v in buckets.items()}}
tree={k:nested(T['meter'],a,b)for k,a,b in [('all',0,1221),('sitting',945,971),('seated',971,987),('rising',987,1013),('transfer',945,1013)]}
assert [tree[k]['treeParents'].get('bench',0)for k in ('sitting','seated','rising')]==[26,0,25]
assert tree['transfer']['indexedBench1'][0]==51 and 'indexedBench2' not in tree['transfer']
assert tree['transfer']['bench2'][0]==68
summary['index']=tree
summary['sources']={'base21':digest(previousRoute['frames']),'base126':digest(previousRoute['gps']),'stationFrames':S['frameSha'],'stationInputs':S['inputSha'],'firstPartyLogs':sorted(raw['logs.json'])}
summary['index']['instrumentedIndexTotal']=summary['detail']['calls']['nativeTree'][0]
summary['index']['worldEndCounter']=T['steps'][-1][-1]
summary['index']['notAttributed']=T['steps'][-1][-1]-summary['detail']['calls']['nativeTree'][0]
def traversal(name):
 r=raw[name+'.json'];trail=r['steps'];part=trail[r['start']:r['last']];end=part[-1]
 assert len(part)>0 and r['high'] and r['saveUnchanged'] and r['settingsProbes']==1
 assert r['pin']==P and r['plan']==P['main'] and r['webAfter']==I['build']['index']
 assert r['viewport']==[844,390,1] and math.dist(r['restored'],r['spot'])<.08
 assert all(t[0]==i+1 for i,t in enumerate(trail))
 assert all(t[1]=='approach'and t[2]==['KeyW']for t in part)
 for f in r['frames']:
  assert f[1]==f[2]==f[13] and f[3:9]==[5,2,[True,True],'L0',100,627] and f[14:]==[False,False]
  assert f[10:12]==[sum(l[i]for l in f[12].values())for i in (0,1)]
 hits=Counter(h[0]for t in part for h in t[-1]);tail=Counter(h[0]for t in part[-20:]for h in t[-1])
 back=0
 for t in reversed(part):
  if end[3]!=t[3]:break
  back+=1
 point=min(part,key=lambda t:abs(t[4]-4.99))
 return dict(frames=len(r['frames']),fixed=len(trail),start=r['start'],until=r['last'],inputs=len(r['actions']),p0=r['spot'],original=r['restored'],
  runSteps=len(part),cross=point[3:7],end=r['end'],stop=r['stalled'],lastIdentical=back,
  noProgressSeconds=round((back-1)/60,3),grounded=sum(t[7]for t in part),wall=sum(t[8]for t in part),endXYZ=end[3],
  tailHits=dict(tail),westHits=sum(v for k,v in hits.items()if k.startswith('m02.s43.west.')),
  side=next((t[2]for t in trail if t[1]=='sidestep'),None),afterRelease=r['paused'],last=r['final'],lastGrounded=trail[-1][7],
  avatarControl=trail[-1][9],probe=r.get('landingProbeAfter'),anim=dict(Counter(t[9]for t in part)))
labels=['approach','straight','ground','join','hop']
mainHead='m02.s43.west.-1.0.19.0'
assert priorContacts['right']['A']['last10']=={mainHead:200}
track={q:traversal(q)for q in labels}
for nm in labels:
 q=track[nm]
 assert q['wall']==0 and q['grounded']==q['runSteps'] and q['lastGrounded']
 if nm in ['ground','join']:
  assert q['end'][0]>8 and not q['stop']
 else:
  assert q['stop'] and 4.97<=q['end'][0]<=5.01 and q['lastIdentical']>85
  assert q['tailHits']=={mainHead:400}
  sample=raw[nm+'.json']
  assert all(t[7] and not t[8] and t[9]=='run' for t in sample['steps'][sample['last']-q['lastIdentical']:sample['last']])
assert [track[t]['lastIdentical'] for t in ['approach','straight','hop']]==[92,106,150]
assert track['approach']['side']==['KeyA'] and track['approach']['last'][0]<5.1
for k in ['straight','hop']:
 assert track[k]['side']==['KeyD'] and track[k]['last'][0]>8 and not any(t[1]=='jump'for t in raw[k+'.json']['steps'])
for k in ['ground','join','hop']:
 assert track[k]['p0']==track[k]['probe']==track['straight']['probe']
p=track['straight']['p0'];a=track['straight']['probe']
assert math.hypot(p[0]-a[0],p[2]-a[2])==1.25
assert raw['straight.json']['actions'][:2]==[[18,'keydown','KeyW'],[205,'keyup','KeyW']]
hop=raw['hop.json'];assert any(t[9]=='jump'and not t[7] for t in hop['steps'])
assert hop['steps'][hop['start']-1][7:10]==[True,False,'idle']
summary['track']=track
trial=['straight-edge','straight-inner','hop-inner','ground-inner','join-inner','approach-inner']
for name in trial:
 a=raw[name.split('-')[0]+'.json'];b=raw[name+'.json']
 t=traversal(name);track[name]=t
 head='-inner' in name
 expected=['west.-1.0.19.'+str(i)for i in range(40)] if head else ['west.-1.0.19.0','west.1.0.19.0']
 assert b['registered']==expected
 assert b['start']==a['start']and b['last']==a['last'] and b['spot']==a['spot'] and b['restored']==a['restored']
 end=a['last']
 aa=[v for v in a['actions'] if v[0]<=end];bb=[v for v in b['actions'] if v[0]<=end]
 assert len(aa)==len(bb)==b['matched']
 for x,y in zip(aa,bb):
  assert x[:2]==y[:2]
  if x[1]=='drag':assert abs(x[2]-y[2])<1e-7
  else:assert x[2]==y[2]
 for x,y in zip(a['steps'][:end],b['steps'][:end]):
  assert x[0:3]==y[0:3] and abs(x[10]-y[10])<1e-6
 act=b['attempts'];first=act[0]['n']-1 if act else end
 assert a['steps'][:first]==b['steps'][:first]
 for z in act:
  req=z['request'];v=z['v']
  assert req['y']==v[1]/60 or abs(req['y']-v[1]/60)<1e-8
  assert math.hypot(req['x'],req['z'])<=math.hypot(v[0],v[2])/60+1e-8
  assert z['grounded'] and z['n']<=end
 finish=b['steps'][end-60:end]
 t['sameInputs']=len(aa)
 t['retries']=[z['n']for z in act]
 t['last60Contacts']=dict(sorted(Counter(len(x[-1])for x in finish).items()))
 t['last60NetsM']=math.dist(finish[0][3],finish[-1][3])
 t['last60HitKinds']=dict(Counter(c[0]for x in finish for c in x[-1]))
 t['last60Multi']=sum(len(set(c[0]for c in x[-1]))>1 for x in finish)
 t['sameFinalFrameList']=a['frames']==b['frames']
 if name in ['ground-inner','join-inner']:
  assert not act and a['steps']==b['steps'] and a['frames']==b['frames']
assert track['straight-edge']['stop'] and track['straight-edge']['tailHits']=={'m02.s43.west.-1.0.19.1':400}
assert not track['straight-inner']['stop'] and track['straight-inner']['end'][0]>8
assert track['hop-inner']['stop'] and track['hop-inner']['last60NetsM']<.02 and track['hop-inner']['last60Multi']>0
assert track['approach-inner']['stop'] and track['approach-inner']['last60Multi']==60
assert track['approach-inner']['last60HitKinds']=={mainHead:1080,'m02.s43.main.1.0.19.0':120}
assert track['hop-inner']['last60Multi']==18
assert all(track[k]['runSteps']==track[k]['grounded'] and not track[k]['wall'] for k in trial)
assert all(R['frames'][i]['anim']=='idle'and R['frames'][i]['grounded']for i in [13,20])
summary.pop('track')
def out(f,x):
 body=(json.dumps(x,indent=1,ensure_ascii=False)+'\n').encode()
 if sys.argv[1:]==['--emit']and not (d/f).exists():
  with (d/f).open('xb')as file:file.write(body)
 else:assert (d/f).read_bytes()==body,f
out('metrics.json',summary);out('track.json',track)
print('Verified archives and assertions including failures. No product changes.')
for n in ['route','station','detail']:
 r=summary[n]['partitions']['all']
 print(n,'steps',r['step'][0],'earlier UI ms',r['uiSelf'],'wall %',r['uiVsCbPct'])
for n,v in track.items():print(n,'end',round(v['end'][0],2),'blocked',v['stop'],'final',round(v['last'][0],2))
