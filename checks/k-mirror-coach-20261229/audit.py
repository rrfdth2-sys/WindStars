"""Replay the checks against immutable, ordered, sanitized records. No browser needed."""
from pathlib import Path
import gzip,hashlib,json,math,sys,collections,itertools,statistics
if not __debug__:raise RuntimeError('enable asserts')
p=Path(__file__).resolve().parent
def digest(b):return hashlib.sha256(b).hexdigest()
prev=json.loads((p/'first-run.json').read_bytes())
assert prev['exit']==1 and prev['status']=='HOLD' and prev['afterExitIntact']
assert digest((p/'first-events.jsonl').read_bytes())==prev['raw']['events.jsonl']
assert digest((p/'coach.jsonl').read_bytes())==prev['raw']['orders.jsonl']
pre=list(map(json.loads,(p/'first-events.jsonl').read_bytes().splitlines()))
assert len([e for e in pre if e['k']=='ready'and not e['offline']])==1
assert pre[-2]['k']=='halt'and pre[-1]['k']=='closed'and not pre[-1]['done']
assert all(e['doc']==1 and not e['num'] and not e.get('trusted')for e in pre)
record=json.loads((p/('record-'+sys.argv[1]+'.json')).read_bytes())
r=record['run']
assert r['commit']=='bcba724f03f2086ca8ba4e57c21dbc6bdd364c98'
assert r['archive']=='ed2b86095ea021384b1e75c39026a236bfa10046b04ba3f6b9865bde0ef1455b'
assert r['web']=='41bd43c07a33c6ba583bd92fac18774ae8a87337bee21f25aa0d3a4fef0cdd16'
assert r['launcher']=='80bcf02b9efc87f0c4df355cbf7ce5002bdaf1606642bf27347db712ce0dbacf'
assert r['browser']=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
assert r['args']=='node play.mjs --high'and r['synthetic']and r['softwareGraphics']and r['preload']
assert not any(r[k]for k in ['injectedState','priorJourneyReused','testArgument','windows','android'])
assert r['entries']==128 and r['files']==101 and r['size']==17961856
for k,v in r['driver'].items():
 assert Path(k).name==k and digest((p/k).read_bytes())==v
fixture=dict(sha='5352230252e643abde802e809c8e4cf5f7283f45b119d62b5b40932d0ddbe6eb',
 payloadSha='3e82339f18d81fe68e0f8a8e0014c9f8c53f87dd7b9e34091ed30ab72156b375',
 landing=[-61.764250117424474,31.24689663921701,-202.82183217151558])
assert r['input']==fixture['sha']
def read(prefix):
 d=record[prefix];raw=b''.join(gzip.decompress((p/('%s-%03d.jsonl.gz'%(prefix,i+1))).read_bytes())for i in range(d['parts']))
 assert digest(raw)==d['sha256']and raw.count(b'\n')==d['rows']
 if 'raw'in r:assert r['raw'][prefix+'.jsonl']==digest(raw)
 return raw.splitlines(keepends=True)
ev=[json.loads(b)for b in read('events')]
raw=read('frames')
h=hashlib.sha256()
hashes=[h.hexdigest()]
for line in raw:
 h.update(line);hashes.append(h.hexdigest())
frames=[json.loads(l) for l in raw]
by=lambda kind:[e for e in ev if e['k']==kind]
assert ev[-1]['num']==len(raw)
prev=0
for e in ev:
 i=e['num'];assert prev<=i<=len(raw) and e['hash']==hashes[i]
 prev=i
 if i and frames[i-1]['doc']==e['doc']:assert frames[i-1]['n']==e['n']
meta,=by('meta')
assert meta['fresh'] and meta['manifest']==r['web']and meta['boot']==r['launcher'] and meta['cli']==r['args']
assert not meta['testArgument']and meta['entry']=='https://appassets.androidplatform.net/index.html'
for e in by('driver'):assert r['driver'][e['id']+'.mjs']==e['code']
orders=list(map(json.loads,read('orders')))
assert orders==[e['actions']for e in by('batch')]
assert orders[0]==json.loads((p/'coach.jsonl').read_text())
closed=r['status']=='closed'
if closed:
 complete,=by('complete')
 assert r['afterExitIntact']and r['exit']==0 and ev[-1]['k']=='closed'and ev[-1]['closes']==1
 assert ev[-1]['done'] and not ev[-1]['crashes']and not ev[-1]['errors']
 assert complete['imports']==1 and complete['pages']==[True,True]and complete['browsers']==1 and complete['entry']
 assert complete['manifest']==r['web'] and not any(complete[k]for k in ['loadErrors','errors','extras','crashes','closes'])
nav,ready,start=map(by,['navigation','ready','boot'])
assert len(nav)==len(ready)==len(start)==2 and [e['doc']for e in nav]==[1,2]
assert all(e['entry']for e in nav)
assert all(e['old']==[True]*9 and not e['park']for e in start)
assert start[0]['before']is None and start[0]['prior']is None and start[1]['before']==fixture['payloadSha'] and start[1]['prior']
assert len(by('confirm'))==1 and by('confirm')[0]['fixture']==fixture['sha']
assert all(k in by('confirm')[0]['msg'] for k in ('2 个观景点','3 枚星光','恢复并重启'))
assert all(not q['serviceWorker']and q['entry']and q['high']==2 and not q['lost']and q['touch'][0] and q['touch'][1]>=1 for q in ready)
assert ready[1]['view']==[740,360,1]and not ready[1]['adaptive']
assert all(not by(k)for k in ['crash','monitor-failure','halt','stale-frame'])
storage=by('storage')
assert all(all(e['old']) and not e['park'] for e in storage)
assert all(e['previous']==start[1]['prior'] and e['format']==2 and e['quality']==2 and not e['adaptive'] for e in storage if e['doc']>=2)
assert all(e['counts'][3]==0 for e in storage)
inp=by('input')
assert not [e for e in inp if e['event'].startswith('key')]
assert not [e for e in inp if e['doc']>=2 and not e['trusted'] and e['event']!='change']
assert not [e for e in inp if e['button']=='wayFast']
assert not [e for e in inp if e['event'].startswith('pointer') and (e.get('device')!='touch' or not e['trusted'])]
def hits(name,doc=2):
 return [e for e in inp if e['doc']==doc and e['button']==name and e['event']=='click' and e['trusted']]
assert len(hits('importSave',1))==1
assert sum(bool(e['trusted']) and e['event']=='click' and e.get('label')=='恢复并重启' for e in inp)==1
assert len([e for e in inp if e['event']=='change' and e['button']=='saveFile'])==1
def stages(fs,label):
 return [[k,r[0]['n'],r[-1]['n']] for k,g in itertools.groupby(fs,label) if (r:=list(g))]
assert hits('settings',1)and hits('content',1)
assert not any(q['doc']==2 and q.get('button')in ['saveFile','importSave','wayFast']for q in inp)
assert all(r['doc']==2 and r['n']==r['restore']==r['solve'] and r['buffers']==[1,1] and r['fleet']==[5,2] for r in frames)
assert all(r['sealed']and r['fixedHigh']and r['diag']and not(r['lost']or r['bypass']or r['fallback']or r.get('broken'))for r in frames)
assert all(a['n']<b['n']and a['stamp']<b['stamp']for a,b in zip(frames,frames[1:]))
assert all(r['old']==[1]*6 for r in frames if r['old'])
assert len({a-b+c for z in frames for a,b,c in [z['phys'][:3]]})==1
journey=frames
assert math.dist(journey[0]['p'],fixture['landing'])<.25
assert journey[0]['dock'][2].endswith('.mine-store') and journey[0]['old']==[1]*6
assert all(r['size']==ready[1]['size']for r in journey)
actions=[(e['doc'],e['step'],e['button'])for e in inp if e['event']=='click'and e['trusted']]
report=dict(scope='one production game page after the sole initial menu restore',archive=r['archive'],manifest=r['web'],engine=meta['engine'],trace=h.hexdigest(),closed=closed,
 documents=len(nav),samples=len(raw),events=len(ev),first=frames[0]['n'],current=frames[-1]['n'],span=frames[-1]['n']-frames[0]['n'],
 simSpanSec=(frames[-1]['n']-frames[0]['n'])/60,wallSpanSec=(frames[-1]['stamp']-frames[0]['stamp'])/1000,inputs=len(inp),
 trustedPointers=sum(e['event'].startswith('pointer')and e['trusted']for e in inp),clicks=actions,viewport=ready[1]['view'],canvas=ready[1]['size'],
 allOffline=all(z['offline']for z in frames+ready),maxSampleGap=max((b['n']-a['n']for a,b in zip(frames,frames[1:])),default=0),
 firstPosition=ready[0]['p'],stationLanding=journey[0]['p'],touch=True,highFixed=True,backupPreserved=True,emptyOldKeys=9,
 driverStops=[[e['n'],e['step'][0],e['message'][:140]]for e in by('pause')],notRun=['continuous from meadow','hardware FPS','Windows','Android','dynamic clearance','real saves'])
net=[e['network']for e in ev if 'network'in e]
assert net and all(z['requests']and not(z['worker']or z['external']or z['nonread']or z['websocket'])for z in net)
report['network']=net[-1]
report['onlineIndicatorSamples']=sum(not z['offline']for z in frames)
report['bootFlagsOffline']=[e['offline']for e in ready]
report['offlineIndicator']='observed offline' if report['allOffline'] else 'HOLD'
report['priorAttempt']='HOLD before import, browser offline indicator'
def clicked(k,doc=2):
 a=hits(k,doc)
 return a[0]['step'] if a else None
def visible(r,k,scope='yard'):return [k,1] in r[scope]
def first(fs,cond):return next((r for r in fs if cond(r)),None)
def seenAt(r):return None if r is None else r['n']
def segment(a,b):return [r for r in journey if a<=r['n']<=b]
def meters(fs,key='p'):return sum(math.dist(a[key],b[key]) for a,b in zip(fs,fs[1:]))
def rounds(fs,key='p'):return round(meters(fs,key),6)
def sample(r):
 if not r:return None
 return {k:r.get(k) for k in ('n','p','ground','busy','stage','seat','railText','s','v','lift','side','dir')}
coach=[r for r in journey if r['coach']]
yard=lambda k:clicked('yard/'+k)
rail=lambda k:clicked('rail/'+k)
report.update(firstClick=yard('passenger'),last=sample(journey[-1]))
legs=[]
arrived=seated=east=returned=stood=off=clear=None
if coach:
 assert yard('passenger') is not None
 assert all(r['coach']['same'] and not r['coach']['donor'] and not r['coach']['shaft'] for r in coach)
 assert len({str(r['coach']['handles']) for r in coach})==1
 assert len({str(r['coach']['mine']) for r in coach})==1
 assert all(abs(a['coach']['total']-b['coach']['total'])<.00001 or b['coach']['total']>a['coach']['total'] for a,b in zip(coach,coach[1:]))
 assert all(r['stock'][:2]==journey[0]['stock'][:2] for r in journey)
 assert all(r['coach']['pass']['capsule']==(r['cap'] if r['active'] else r['seat']=='walk') for r in coach)
 assert all(r['coach']['point']=='through' and r['coach']['receiver'] for r in coach if r['stage'] in ('outbound','inbound','east'))
 assert all(r['coach']['lock'] and not r['coach']['door'] and r['seat']=='seated' and r['busy'] and not visible(r,'stand') for r in coach if r['stage'] in ('outbound','inbound','east'))
 assert all(not r['coach']['door'] and not visible(r,'deploy') for r in coach if r['coach']['v']!=0)
 arrived=first(coach,lambda r:r['stage']=='docked' and r['coach']['legs']==1 and r['coach']['v']==0 and visible(r,'deploy'))
 seated=first(coach,lambda r:r['seat']=='seated' and r['stage']=='docked' and r['coach']['legs']==1 and visible(r,'depart'))
 east=first(coach,lambda r:r['stage']=='east' and visible(r,'return') and r['coach']['v']==0 and r['coach']['lock'])
 returned=first(coach,lambda r:r['stage']=='docked' and r['coach']['legs']==3 and visible(r,'stand') and r['coach']['v']==0 and not r['coach']['lock'])
 stood=first(coach,lambda r:r['coach']['legs']==3 and r['seat']=='walk' and not r['busy'] and r['coach']['floor'] and r['ground'])
 off=first(coach,lambda r:r['coach']['legs']==3 and r['seat']=='walk' and not r['busy'] and r['coach']['deck'] and r['ground'])
 clear=first(coach,lambda r:r['coach']['legs']==3 and r['seat']=='walk' and r['coach']['deck'] and not r['coach']['door'] and r['ground'] and visible(r,'deploy'))
 for idx,choice,dest in [(1,'passenger',arrived),(2,'depart',east),(3,'return',returned)]:
  if not dest:continue
  begin=yard(choice)
  assert begin!=None and begin<dest['n']
  rows=segment(begin,dest['n'])
  diff=dest['coach']['total']-(legs[-1]['totalM'] if legs else 0)
  assert abs(diff-18.7392898493)<.02
  assert dest['coach']['brake']=='brake' and dest['coach']['legs']==idx
  legs.append(dict(name=choice,tap=begin,firstParkedSample=dest['n'],observedSpan=dest['n']-begin,
    meters=round(diff,6),totalM=dest['coach']['total'],maxSpeed=max(abs(r['coach']['v']) for r in rows if r['coach'])))
 timing={k:seenAt(r) for k,r in dict(arrived=arrived,seated=seated,east=east,returned=returned,stood=stood,off=off,retracted=clear).items()}
 report['coach']=dict(samples=len(coach),legs=legs,motion=stages(coach,lambda r:r['stage']),rider=stages(coach,lambda r:r['seat']),
  stationaryMine=True,sameBodySet=True,pointLockedInService=True,timing=timing,
  occupiedMeters=round(sum(o['meters'] for o in legs[1:]),6),footing=[q['n'] for q in coach if not q['ground'] and q['seat']=='walk' and q['coach']['door']])
 if clear:
  assert all(i is not None for i in timing.values()) and list(timing.values())==sorted(timing.values())
  assert yard('deploy')<yard('sit')<seated['n']<yard('depart')<east['n']<yard('return')<returned['n']<yard('stand')<stood['n']<off['n']<=yard('retract')
  report['coach'].update(exitWalk=rounds(segment(stood['n'],off['n'])),walkBackAt=off['p'])
  assert all(not r['busy'] for r in segment(off['n'],clear['n']))
stored=[x for x in storage if x['doc']==2 and x['location']]
report['saveObservations']=[dict(n=e['n'],label=e['label'],location=e['location'],backup=e['previous']==start[1]['prior']) for e in stored]
for e in stored:
 if e['label'] in ('seated','east-locked','back-seated','safe-platform'):
  assert e['location']['layer']=='L+1' and math.dist(e['location']['at'],fixture['landing'])<.25
ts=[r for r in journey if r['active']]
report.update(notSameBuildEndToEnd=True,coachComplete=bool(clear),samePageCoachToUpperBerth=False,samePageCoachToMineSeat=False,samePageCoachToDispatch=False,samePageCoachToLowerDismount=False)
requestedStop=[]
if ts:
 mapTouch=clicked('map')
 navTouch=clicked('wayNavigate')
 path=[e for e in inp if e['doc']==2 and e['event']=='click' and e['trusted'] and '松岭南站' in (e.get('label') or '') and '东坡' in e['label']]
 assert clear and path and mapTouch and navTouch and clear['n']<mapTouch<=navTouch<=path[0]['step']<ts[0]['n']
 assert all(not q['yard'] and not q['coach']['door'] and q['coach']['legs']==3 and q['coach']['v']==0 for q in ts)
 assert all(q['busy'] or q['cap'] for q in ts)
 assert all(not visible(q,'board','rail') for q in ts if q.get('call') or q.get('v') or q.get('dy'))
 assert all(not q['fault'] or q['fault']=='user-stop' and requestedStop and q['n']>=requestedStop[0]['step'] for q in ts)
 report.update(hudNavigation=[mapTouch,navTouch,path[0]['step']],noSharedPlatformButtons=True)
 assert all(r.get('v')==0 for r in journey if r['n']<(rail('call') or 10**9))
 assert all(not r.get('call') or r['cap'] and not r['busy'] for r in ts)
 moving=[r for r in ts if r.get('dy')]
 occupied=[r for r in ts if (r.get('points') or {}).get('occupied')]
 assert all(r['points']['proved'] and not r['points']['moving'] and r['points']['locked']==r['points']['seated']=='west' for r in occupied)
 assert all(r['v']==0 and not any(r['pins']+r['gate']) and not r['permit'] and r['fit'] and r['owner']=='m02.ridge-tide.loaded' for r in moving)
 assert all(r['dy']<0 or r.get('call') and r['grant'] and not r['rider'] for r in moving)
 assert all(r['dy']>0 or r['phase']=='ride' and r['busy'] and not r['cap'] and r['rider'] for r in moving)
 assert len({r['railBody'] for r in ts if r.get('railBody')})<=1
 guide=[r for r in ts if r['railText'] and '站台中部' in str(r['guide'])]
 assert not any(visible(r,'call','rail') for r in guide)
 assert all(r['fixedHigh'] and r['sealed'] for r in ts)
 firstMove=first(ts,lambda r:r.get('call') and r['s']>1.801 and r['v']>0)
 early=[r for r in ts if r['n']<(rail('call') or 10**9)]
 dispatch=rail('call')
 if clear:
  fs=segment(clear['n'],dispatch or ts[-1]['n'])
  assert all(not r['busy'] and r['anim']!='flight' and r['cap'] for r in fs)
  report['walkTransfer']=dict(start=fs[0]['n'],end=fs[-1]['n'],sampled3d=rounds(fs),
   air=[[lo,hi]for k,lo,hi in stages(fs,lambda r:r['ground'])if not k],hpMin=min(r['hp']for r in fs),
   maxSegment=round(max(math.dist(a['p'],b['p'])for a,b in zip(fs,fs[1:])),6),
   guideButtons=[mapTouch,navTouch,path[0]['step']])
 if firstMove:
  assert dispatch and dispatch<firstMove['n']
  report.update(samePageCoachToDispatch=True)
 report['tide']=dict(firstActive=ts[0]['n'],lastActive=ts[-1]['n'],railBody=sorted({r['railBody'] for r in ts if r.get('railBody')}),
  callClicks=[e['step'] for e in hits('rail/call')],firstPositive=seenAt(firstMove),guideHeld=len(guide),
  emptyBlockWhileCalled=[[k,a,b] for k,a,b in stages(ts,lambda r:r.get('section') if r.get('call') else None) if k],occupied=len(occupied),
  points=[[a,b] for k,a,b in stages(ts,lambda r:bool((r.get('points') or {}).get('occupied'))) if k],
  longitudinal=round(sum(abs(a['s']-b['s']) for a,b in zip(journey,journey[1:])),6),
  liftMotion=len(moving),liftRange=[min(r['height'] for r in moving),max(r['height'] for r in moving)] if moving else None,
  lift=[[k,a,b] for k,a,b in stages(ts,lambda r:r.get('lift')) if k],hpMin=min((r['hp'] for r in ts if r.get('hp') is not None),default=None))
 def lock(r,k):
  p=r.get('points')
  return p and p['proved'] and not p['moving'] and p['seated']==p['locked']==k
 def stopped(r,x):return r['v']==0 and abs(r['s']-x)<.002
 def road(r):return r['phase']=='walk' and r['ground'] and not r['busy'] and r['cap']
 # Inactive service HUD values are not a live owner check. Use input, active
 # phase, contact and capsule together at the handoff, never rider alone.
 rise=[r for r in moving if r['dy']>0]
 fall=[r for r in moving if r['dy']<0]
 assert all(stopped(r,36.083308) and r['brake']=='brake' and lock(r,'west') for r in moving)
 if rise or fall:
  assert all(r['section']=='lift' and r['cap'] and not r['busy'] and visible(r,'stop-tide','rail') for r in rise)
  assert all(r['dir']==-1 and not r['call'] and not visible(r,'lift','rail') for r in fall)
  report['tide'].update(verticalIntervals=[dict(sign=d,samples=len(seq),first=seq[0]['n'],last=seq[-1]['n'],firstY=seq[0]['height'],lastY=seq[-1]['height']) for d,seq in [(1,rise),(-1,fall)] if seq])
  report['tide'].update(shaftOwner=moving[0]['owner'],brakeAndPinsProvenAtSamples=True)
 hi=first(ts,lambda r:road(r) and not r['call'] and visible(r,'board','rail') and r['station']=='m02.silver-ridge.a' and stopped(r,131.100346))
 highDock=first(ts,lambda r:r.get('lift')=='dock' and r['side']=='high' and r['permit'] and r['pins'][1] and r['gate'][1] and r['aligned'][1])
 lowDock=first(ts,lambda r:r.get('lift')=='dock' and r['side']=='low' and r['permit'] and r['pins'][0] and r['gate'][0] and r['aligned'][0])
 if highDock and lowDock:
  assert rise and highDock['n']>rise[-1]['n'] and lowDock['n']<rise[0]['n']
  assert abs(highDock['height']-lowDock['height']-58.435195)<.02
  report['tide'].update(upperDock=highDock['n'],ascent=round(highDock['height']-lowDock['height'],6))
 if hi:
  assert highDock and lock(hi,'west') and hi['side']=='high' and hi['arm']=='brake'
  approach=segment(dispatch,hi['n'])
  assert all(road(r) and abs(r['s']-1.8)<129.305 for r in approach)
  assert all(a['s']<=b['s']+.00001 for a,b in zip(approach,approach[1:]))
  assert abs(hi['s']-approach[0]['s']-129.300346)<.002
  assert all(not r['call'] or r.get('fault') or visible(r,'stop-tide','rail') for r in approach)
  report['tide'].update(firstBerth=hi['n'],incoming=round(hi['s']-approach[0]['s'],6),waitPlayerDrift=round(max(math.dist(hi['p'],r['p']) for r in approach),6))
  report['samePageCoachToUpperBerth']=True
 board=rail('board')
 mounted=first(ts,lambda r:r['phase']=='ride' and r['busy'] and not r['cap'] and r.get('rider') and r['station']=='m02.silver-ridge.a')
 if mounted:
  assert board and hi and hi['n']<=board<mounted['n'] and stopped(mounted,131.100346)
  report['tide'].update(board=board,seated=mounted['n'])
  report['samePageCoachToMineSeat']=True
  end=rail('exit') or ts[-1]['n']
  riding=segment(mounted['n'],end)
  assert all(r['phase']=='ride' and r['busy'] and not r['cap'] and not r['coach']['pass']['capsule'] and not r['call'] and not r['coach']['lock'] for r in riding)
  assert all(a['s']+.00001>=b['s'] for a,b in zip(riding,riding[1:]))
  report['tide'].update(occupiedLongitudinal=round(mounted['s']-riding[-1]['s'],6),riderSamples=len(riding))
  if any(r['v']<0 for r in riding):assert any(e['button']=='rail/back' and e['event']=='pointerdown' and e['step']>board for e in inp)
 if mounted:
  deck=first(riding,lambda r:stopped(r,36.083308) and r.get('fit') and r['side']=='high' and visible(r,'lift','rail'))
  low=first(riding,lambda r:stopped(r,36.083308) and r.get('lift')=='dock' and r['side']=='low' and r.get('permit') and r['gate'][0] and r['pins'][0] and r['aligned'][0])
  signal=first(riding,lambda r:stopped(r,2.55) and not r['points']['occupied'] and lock(r,'west'))
  main=first(riding,lambda r:stopped(r,2.55) and lock(r,'main'))
  berth=first(riding,lambda r:r['station']=='m02.tide-ledge.b' and stopped(r,1.8) and r['dir']==-1 and lock(r,'main') and r['arm']=='brake')
  if fall:
   assert deck and rail('lift') and deck['n']<=rail('lift')<fall[0]['n']
   assert all(not visible(r,'board','rail') and r['busy'] and not r['cap'] for r in fall)
  if low:
   assert fall and fall[-1]['n']<low['n'] and abs(low['height']-lowDock['height'])<.01
   report['tide']['descent']=round(deck['height']-low['height'],6)
  if signal:
   assert low and low['n']<signal['n']
  if main:
   assert signal and signal['n']<main['n']
  if berth:
   assert main and main['n']<berth['n'] and rail('auto') and main['n']<=rail('auto')
   assert len([e for e in inp if e['button']=='rail/back' and e['event']=='pointerdown'])>=3
   assert abs(report['tide']['occupiedLongitudinal']-129.300346)<.002
   assert visible(berth,'exit','rail')
  landing=first(ts,lambda r:bool(rail('exit')) and r['n']>rail('exit') and road(r) and r['station']=='m02.tide-ledge.b' and visible(r,'board','rail') and stopped(r,1.8))
  if landing:
   assert berth and berth['n']<=rail('exit')<landing['n'] and landing['dir']==-1
   assert all(landing['buffers'])
   report.update(notSameBuildEndToEnd=False,samePageCoachToLowerDismount=True,landing=sample(landing))
   report['tide']['postExitRiderDiagnostic']=bool(landing.get('rider'))
  report['tide'].update(deck=seenAt(deck),liftPressed=rail('lift'),lowerDock=seenAt(low),signal=seenAt(signal),main=seenAt(main),berth=seenAt(berth),exit=rail('exit'),groundedLow=seenAt(landing))
  if landing:
   cycle=[r for r in journey if r['n']>=landing['n']]
   idle=[r for r in cycle if r['active'] and not r['busy'] and r['cap'] and r.get('rider') and not r.get('call')]
   report['tide']['oldRiderOnFoot']=[[a,b] for k,a,b in stages(cycle,lambda r:bool(r in idle)) if k]
# The existing full-world meter times nested wall intervals. Keep its raw
# values and split only disjoint intervals. Never sum a child with its parent.
def bucket(z):
 if z['dialog']:return 'menu'
 if z['active']:
  if z.get('dy'):return 'mine-shaft-empty'if z.get('call')else 'mine-shaft-rider'
  if z.get('call'):return 'mine-recall'
  if z['phase']=='ride':return 'mine-rider'
  return 'mine-platform'
 stage=z.get('stage')
 if stage=='calling':return 'coach-recall'
 if stage in ('inbound','outbound'):return 'coach-'+stage
 if clear and z['n']>clear['n']:return 'transfer-on-foot'
 if z['coach']and z['coach']['door'] and not z['busy']:return 'board-or-leave'
 return 'coach-platform'
def pct(a,f):return round(sorted(a)[math.ceil(len(a)*f)-1],3)
def dist(a):return [pct(a,.5),pct(a,.95)]
def analyze(group):
 valid=[z for z in group if z['perf']]
 if not valid:return None
 stats=[];meter=collections.Counter()
 for z in valid:
  v=z['perf']
  assert v['ownerSteps']==z['n']and v['pins']and not v['fallback']
  assert all(math.isfinite(v[k])and v[k]>=0 for k in ['sim','rapier','frame','raf','render','solver','readMs','queryStep','queryOther','fixed','draw','tri','colliders'])
  assert v['fixed']>0 and v['draw']>0 and v['tri']>0 and v['colliders']>0
  assert v['frame']+.01>=v['sim']+v['render']and v['sim']+.01>=v['rapier']
  v=dict(v,simOutsideStep=v['sim']-v['rapier'],betweenSimAndRender=v['frame']-v['render']-v['sim'],
   mainOutsideStepAndRender=v['frame']-v['render']-v['rapier'])
  stats.append(v)
  meter.update({k:v[k]for k in ('frame','raf','sim','rapier','simOutsideStep','betweenSimAndRender','render',
    'fixed','solver','queryStep','queryOther','readMs','steps','solverCalls','queryStepCalls','queryOtherCalls','reads')})
 total=meter['frame']
 keys=('rapier','simOutsideStep','betweenSimAndRender','render')
 metric=['raf','frame','sim','rapier','solver','queryStep','queryOther','readMs','simOutsideStep','betweenSimAndRender','mainOutsideStepAndRender','render','draw','tri','colliders','active','programs','reads','fixed']
 return dict(samples=len(stats),start=valid[0]['n'],end=valid[-1]['n'],sampledSimulationSec=round(meter['fixed']/60,5),
  p50p95={k:dist([v[k]for v in stats])for k in metric},
  range={k:[min(v[k]for v in stats),max(v[k]for v in stats)]for k in ['draw','tri','colliders','active']},
  totals={k:round(n,3)for k,n in meter.items()},sharePct={k:round(100*meter[k]/total,3) for k in keys},
  largestMeasuredSlice=max(keys,key=lambda k:meter[k]),
  perFixedMs={k:round(meter[k]/meter['fixed'],5)for k in ['sim','rapier','solver','queryStep','simOutsideStep']},
  solverCountsDiffer=sum(not (v['steps']==v['fixed']==v['solverCalls'])for v in stats),
  queryCountsDiffer=sum(v['queryStepCalls']!=v['steps']for v in stats))
def mainMeter():
 data=[z for z in frames if z['perf']]
 assert all(a['perf']['serial']<b['perf']['serial']for a,b in zip(data,data[1:]))
 cuts=[(a['n'],b['n'],b['perf']['serial']-a['perf']['serial'])for a,b in zip(data,data[1:])
       if b['perf']['serial']!=a['perf']['serial']+1 or b['n']-a['n']!=b['perf']['fixed']]
 segs=collections.defaultdict(list)
 for q in frames:segs[bucket(q)].append(q)
 return dict(unit='ms of measured browser wall time, counts as named, nearest rank [p50,p95]',software=True,hardwareFPS=None,
  stepSeconds=1/60,gapList=cuts,unmatchedSamples=[z['n']for z in frames if not z['perf']],
  all=analyze(frames),phases={k:analyze(group)for k,group in segs.items()})
report['timing']=mainMeter()
print(json.dumps(report,indent=2,ensure_ascii=False,allow_nan=False))
