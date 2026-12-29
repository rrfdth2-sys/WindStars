"""Recheck public, non-save test evidence. No game, network or elevated privileges needed."""
from pathlib import Path
import gzip,hashlib,json,math,sys,collections,itertools
if not __debug__:raise RuntimeError('assertions required')
p=Path(__file__).resolve().parent
def data(f):return json.loads((p/f).read_bytes())
def digest(b):return hashlib.sha256(b).hexdigest()
def read(prefix):
 files=sorted(p.glob(prefix+'-*.jsonl.gz'))
 assert files and [f.name for f in files]==[prefix+'-%03d.jsonl.gz'%(i+1) for i in range(len(files))]
 return b''.join(gzip.decompress(f.read_bytes()) for f in files).splitlines(keepends=True)
origin,fixture=data('source.json'),data('fixture.json')
assert origin['game']=='63de75b59f15aaf1cebbc80daa60313360e010ab' and origin['evidenceParent']=='18fb2ae629ff6ad5d2290439dd1d649812dd09e1'
assert origin['manifest']=='c1c06468ed700c272cf44f0e40394842025030c29c1a4ad5dbe8eb8e4fd59e06' and origin['count']==101
assert origin['launcher']=='647b797d0bbc33dfe15cd4480c93fc97de7715c207150233fbe2c34b4179c749' and origin['fresh']
assert origin['entry']=='https://appassets.androidplatform.net/index.html'
assert fixture['source']=='701134f53f37cf41fa780dfdae29f68c993b82c45a9e05a4eceec47e783717ae'
assert fixture['sha']=='31005b8665855d0a4bf9d7e89547cf610cc737aecf7a8da782aa4c95b6576151'
for f,h in origin['sha256'].items():
 assert Path(f).name==f and f.endswith('.mjs') and digest((p/f).read_bytes())==h
ev=[json.loads(b) for b in read('touch')]
raw=read('records')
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
for e in by('driver'):assert origin['sha256'][e['id']+'.mjs']==e['code']
assert [json.loads(b) for b in (p/'orders.jsonl').read_bytes().splitlines()]==[e['actions'] for e in by('batch')]
nav,ready,start=map(by,['navigation','ready','boot'])
assert len(nav) in (2,3) and [e['doc'] for e in nav]==list(range(1,len(nav)+1))
assert all(e['entry'] for e in nav)
assert len(start)==len(nav) and all(all(e['old']) and not e['park'] for e in start)
assert start[0]['before'] is None and start[1]['before']==fixture['payloadSha'] and start[1]['prior']
assert len(by('confirm'))==1 and by('confirm')[0]['fixture']==fixture['sha']
assert ready[0]['offline']
assert all(q['entry'] and q['high']==2 and not q['lost'] and q['touch'][0] and q['touch'][1]>=1 for q in ready)
assert ready[1]['view']==[740,360,1] and not ready[1]['adaptive']
assert math.dist(ready[1]['deck'],fixture['deck'])<.001
assert all(not by(k) for k in ['crash','monitor-failure'])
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
def stats(fs):
 ids=[r['n'] for r in fs]
 diffs=[b-a for a,b in zip(ids,ids[1:])]
 assert min(diffs,default=1)>0
 assert all(r['solve']==r['restore'] and not r['bypass'] and not r['fallback'] for r in fs)
 assert all(r['fleet']==[5,2] and r['buffers']==[1,1] and r['sealed'] and r['fixedHigh'] for r in fs)
 assert all(r['phys'][0]==106+r['phys'][1]-r['phys'][2] for r in fs)
 return dict(first=ids[0],last=ids[-1],count=len(fs),maxGap=max(diffs,default=0),solver=[fs[0]['solve'],fs[-1]['solve']],
  active=[min(r['phys'][0] for r in fs),max(r['phys'][0] for r in fs)],stepsOtherThan106=sum(r['phys'][0]!=106 for r in fs),
  browserOfflineSamples=sum(r['offline'] for r in fs),allBrowserFlagsOffline=all(r['offline'] for r in fs),bad=collections.Counter(k for r in fs for k in r.get('broken',[])))
journey=[r for r in frames if r['doc']==2]
refresh=[r for r in frames if r['doc']==3]
requestedStop=hits('rail/stop-tide')
def expectedFlags(r):
 expected={'settings'} if not r['offline'] else set()
 if r.get('fault')=='user-stop':
  assert len(requestedStop)==1 and r['doc']==2 and r['n']>=requestedStop[0]['step']
  expected.add('rail')
 return expected
assert all(set(r.get('broken',[]))==expectedFlags(r) for r in frames)
assert len(journey)+len(refresh)==len(frames) and journey and frames==journey+refresh
assert math.dist(journey[0]['p'],fixture['landing'])<.25
assert journey[0]['dock'][2].endswith('.mine-store') and journey[0]['old']==[1]*6
assert all(r['old']==[1]*6 for r in frames if r['old'])
actions=[(e['doc'],e['step'],e['button']) for e in inp if e['event']=='click' and e['trusted']]
report=dict(notSameBuildEndToEnd=True,trace=h.hexdigest(),closed=bool(by('closed')),documents=len(nav),samples=len(raw),events=len(ev),
 inputRows=len(inp),trustedPointers=sum(e['event'].startswith('pointer') and e['trusted'] for e in inp),
 clicks=actions,nonTrustedOnStartupAndFileSelection=[[e['event'],e['button']] for e in inp if not e['trusted'] and e['doc']==1],
 importCount=1,backupPreserved=True,originalKeysAbsent=len(start[0]['old']),newProfile=True,
 beforeImportPosition=ready[0]['p'],stationLanding=journey[0]['p'],main=stats(journey),refresh=stats(refresh) if refresh else None,
 driverStops=[[e['doc'],e['n'],e['step'][0],e['message'][:96]] for e in by('pause')],exportStatus=[e['status'] for e in by('export')])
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
if refresh:
 prior=start[2]
 assert prior['prior']==start[1]['prior']
 assert not refresh[0]['busy'] and not refresh[0]['coach']
 assert all(r['old']==[1]*6 for r in refresh if not r['coach'])
 assert refresh[0]['stock']==journey[0]['stock'] and refresh[0]['dock'][2].endswith('.mine-store')
 q=first(refresh,lambda r:r['ground'] and not r['busy'])
 assert q
 report['restored']=dict(beforeDigest=prior['before'],backupMatches=True,grounded=q['p'],observedAt=q['n'],
  previousPoint=journey[-1]['p'],metersToPriorFoot=round(math.dist(journey[-1]['p'],q['p']),6),
  metersToCoachLanding=round(math.dist(fixture['landing'],q['p']),6),quietNewDispatch=True)
 assert min(report['restored']['metersToPriorFoot'],report['restored']['metersToCoachLanding'])<.25
ts=[r for r in journey if r['active']]
report.update(scope='doc 2 from single imported station file through normal low stop exit',fromGrasslandWeb='NOT RUN',samePageCoachToUpperBerth=False,samePageCoachToMineSeat=False,samePageCoachToDispatch=False,samePageCoachToLowerDismount=False,standingReverse='NOT RUN',recalledAfterReverse='NOT RUN',webFullRoundtrip='NOT RUN',dynamicClearance='NOT RUN')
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
 released=next((e for e in by('snapshot') if e.get('label')=='old-press-released'),None)
 anti=False
 if released:
  held=next(e for e in by('snapshot') if e['label']=='old-press-held')
  actionable=next(e for e in by('snapshot') if e['label']=='old-press-ready')
  downs=[e for e in inp if e['doc']==2 and e['event']=='pointerdown' and e['button']=='rail/call' and e.get('disabled') and e['step']<=held['n']]
  ups=[e for e in inp if e['doc']==2 and e['event']=='pointerup' and e['button']=='rail/call' and e['step']>=actionable['n'] and e['step']<=released['n']]
  assert downs and ups and downs[-1]['id']==ups[0]['id'] and held['n']<actionable['n']<released['n']
  assert not any(r['v'] or r.get('call') for r in early)
  assert not held['call'] and not actionable['call'] and not released['call']
  anti=dict(down=downs[-1]['step'],enabled=actionable['n'],up=ups[0]['step'],lastIdle=released['n'])
 if not released and any(e['label']=='both-up-idle' for e in by('snapshot')):
  held=next(e for e in by('snapshot') if e['label']=='old-press-held')
  idle=next(e for e in by('snapshot') if e['label']=='both-up-idle')
  d=next(e for e in inp if e['doc']==2 and e['event']=='pointerdown' and e['button']=='rail/call' and e.get('disabled'))
  j=next(e for e in inp if e['event']=='pointerdown' and e['button']=='stick' and e['doc']==2 and e['step']>d['step'])
  def endPress(p):return next(e for e in inp if e['doc']==2 and e['event']=='pointerup' and e['id']==p['id'] and e['step']>p['step'])
  u=endPress(d);w=endPress(j)
  assert d['step']<=held['n']<j['step']<u['step']==w['step']<idle['n'] and u['disabled'] and u['button']=='rail/call'
  assert u['id']!=w['id'] and w['button']=='stick'
  window=segment(d['step'],u['step'])
  center=next(e for e in inp if e['doc']==2 and e['event']=='pointermove' and e['id']==j['id'] and abs(e['x']-87)<.5 and abs(e['y']-273)<.5)
  assert window and '站台中部' in window[0]['guide'] and '站台中部' not in window[-1]['guide']
  assert math.dist(window[-1]['p'],window[0]['p'])>.6 and all(r['railText']=='等候站稳' and not visible(r,'call','rail') for r in window)
  assert not any(r['v'] or r.get('call') or r['s']!=window[0]['s'] for r in segment(d['step'],idle['n']))
  assert not any(e['step']<=idle['n'] for e in hits('rail/call'))
  unlocked=first(ts,lambda r:r['n']>=u['step'] and visible(r,'call','rail'))
  assert unlocked and unlocked['n']<=idle['n'] and idle['railText']=='召唤潮汐矿车'
  assert any(e['message'].startswith('guard stationary while pressed') for e in by('pause'))
  anti=dict(down=d['step'],stickDown=j['step'],guideEnded=first(window,lambda r:'站台中部' not in r['guide'])['n'],
    stickCentered=center['step'],stillHeldAt=window[-1]['n'],up=u['step'],enabled=unlocked['n'],lastIdle=idle['n'],
    staleDispatched=False,samePointerThroughEnable='NOT RUN',pausedBecauseStickHeld=True)
 dispatch=rail('call')
 if firstMove:
  assert dispatch and dispatch<firstMove['n']
  if clear:
   assert clear['n']<dispatch
   fs=segment(clear['n'],dispatch)
   assert all(not r['busy'] and r['anim']!='flight' for r in fs)
   assert min(r['hp']for r in fs)==100 and all(r['cap'] for r in fs)
   report.update(samePageCoachToDispatch=True,walkTransfer=dict(start=fs[0]['n'],end=fs[-1]['n'],
    sampled3d=rounds(fs),sampledFootDriftMax=round(max(math.dist(a['p'],b['p']) for a,b in zip(fs,fs[1:])),6),
    air=[[lo,hi] for k,lo,hi in stages(fs,lambda r:r['ground']) if not k],
    guides=list(dict.fromkeys(r['guide'] for r in fs if r.get('guide')))))
 report['tide']=dict(firstActive=ts[0]['n'],lastActive=ts[-1]['n'],railBody=sorted({r['railBody'] for r in ts if r.get('railBody')}),
  callClicks=[e['step'] for e in hits('rail/call')],firstPositive=seenAt(firstMove),guideHeld=len(guide),staleFinger=anti,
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
   # Locate the actual change of direction, independent of an incidental
   # trusted click synthesized by Chromium when an old finger is lifted.
   def callStarts(title):
    return [e for e in inp if e['doc']==2 and e['event']=='pointerdown' and e['button']=='rail/call' and not e['disabled'] and e['step']>landing['n'] and e['label']==title]
   turns=callStarts('原地换向')
   later=callStarts('召唤潮汐矿车')
   if turns:
    assert len(turns)==1
    turn=turns[0]
    begin=next(e for e in hits('rail/call') if e['step']>=turn['step'] and e['id']==turn['id'] and e['label']=='原地换向')
    tf=segment(landing['n'],turn['step'])
    assert all(stopped(r,1.8) and not r['busy'] and r['cap'] and r['hp']==100 and r['anim']!='flight' for r in tf)
    assert all(q['coach']['legs']==3 and not q['coach']['door'] for q in tf)
    prompted=first(tf,lambda q:q['railText']=='原地换向' and visible(q,'call','rail'))
    assert prompted and prompted['dir']==-1
    liftKey=clicked('F')
    assert liftKey and landing['n']<liftKey<turn['step']
    waitStand=[q for q in tf if q['railText']=='等候站稳' and '站台中部' in q['guide']]
    assert all(not visible(q,'call','rail') for q in waitStand)
    report['tide']['returnWalk']=dict(start=tf[0]['n'],end=tf[-1]['n'],interaction=liftKey,sampled=rounds(tf),
       hold=len(waitStand),air=[[lo,hi] for k,lo,hi in stages(tf,lambda q:q['ground']) if not k],
       largestSample=round(max(math.dist(a['p'],b['p']) for a,b in zip(tf,tf[1:])),6))
    aligned=first(ts,lambda q:q['n']>begin['step'] and q.get('dir')==1 and visible(q,'call','rail') and q['railText']=='召唤潮汐矿车')
    if aligned:
     settle=segment(begin['step'],aligned['n'])
     assert all(road(q) and stopped(q,1.8) and lock(q,'main') and not q['points']['occupied'] and not q.get('grant') for q in settle)
     turning=[q for q in settle if q.get('section')=='turn']
     assert turning and all(not visible(q,'call','rail') for q in turning)
     report.update(standingReverse=dict(press=begin['step'],firstTurning=turning[0]['n'],firstReady=aligned['n'],
        noLongitudinalMotion=True,positiveGear=aligned['dir'],brake=aligned['arm']))
     oldDown=[e for e in inp if e['doc']==2 and e['event']=='pointerdown' and e['button']=='rail/call' and e['disabled'] and begin['step']<e['step']<aligned['n']]
     if oldDown:
      finger=oldDown[0]['id']
      oldUp=next((e for e in inp if e['doc']==2 and e['event']=='pointerup' and e['button']=='rail/call' and e['id']==finger and e['step']>=aligned['n']),None)
      idleSnap=next((e for e in by('snapshot') if e['label']=='positive-after-release'),None)
      if oldUp and idleSnap:
       assert all(stopped(q,1.8) and not q['call'] and q['dir']==1 and visible(q,'call','rail') for q in segment(aligned['n'],idleSnap['n']))
       report['standingReverse']['heldThroughEnable']=dict(press=oldDown[0]['step'],up=oldUp['step'],firstReady=aligned['n'],lastIdle=idleSnap['n'],
        browserClick=[e['step']for e in hits('rail/call')if e.get('id')==finger],dispatched=False)
     if later:
      assert len(later)==1 and later[0]['step']>=aligned['n']
      second=next(e for e in hits('rail/call') if e['id']==later[0]['id'] and e['step']>=later[0]['step'])
      assert all(not r['call'] and not r['v'] and stopped(r,1.8) for r in segment(aligned['n'],second['step']))
      again=first(ts,lambda q:q['n']>second['step'] and q.get('call') and q['v']>0 and q['s']>1.801)
      if again:
       assert again['railBody']==hi['railBody'] and road(again) and not again.get('rider') and visible(again,'stop-tide','rail')
       report.update(recalledAfterReverse=dict(press=second['step'],firstPositive=again['n'],sameBody=True))
       emergency=rail('stop-tide')
       if emergency:
        assert emergency>again['n'] and len(hits('rail/stop-tide'))==1
        stoppedAgain=first(ts,lambda q:q['n']>emergency and q.get('fault')=='user-stop' and not q['v'] and not q['call'])
        if stoppedAgain:
         assert road(stoppedAgain) and all(not q.get('call') and q['v']==0 and q['s']==stoppedAgain['s'] for q in ts if q['n']>=stoppedAgain['n'])
         report['recalledAfterReverse'].update(pressStop=emergency,stopped=stoppedAgain['n'],gear=stoppedAgain['dir'],brake=stoppedAgain.get('arm'),s=stoppedAgain['s'],
          reCallMeters=round(stoppedAgain['s']-1.8,6),reason=stoppedAgain['fault'])
 # Prove observed ordering with separate source samples, keeping a distinct
 # interval between pin, opening and movement authority.
 def docking(samples,vertical,index):
  if not vertical:return
  begin=vertical[-1]['n']
  tail=[r for r in samples if r['n']>begin and r.get('pins') is not None]
  docked=first(tail,lambda q:q['lift']=='dock' and q['permit'] and q['pins'][index] and q['gate'][index])
  if not docked:return
  pin=first(tail,lambda q:q['pins'][index]);gate=first(tail,lambda q:q['gate'][index])
  assert pin['n']<gate['n']<docked['n'] and not gate['permit'] and not pin['permit']
  assert all(stopped(q,36.083308) and not q['permit'] for q in tail if q['n']<docked['n'])
  leave=first(tail,lambda q:q['v']!=0)
  if leave:assert leave['n']>docked['n']
  return dict(pin=pin['n'],gate=gate['n'],permit=docked['n'],movement=seenAt(leave))
 report['tide'].update(highLockSequence=docking(ts,rise,1),lowLockSequence=docking(ts,fall,0))
evidence=by('baseline')
if evidence:
 assert not any(e.get('button','').startswith('ws-full-perf') for e in inp if isinstance(e.get('button'),str))
 for e in evidence:
  assert e['doc']==2 and e['run']['hit'] and e['copy']['hit'] and e['copy']['center']
  assert e['copy']['top']=='ws-full-perf-copy' and e['copy']['w']==e['copy']['h']==46 and not e['copy']['disabled']
  assert any(j.get('sel')=='#ws-full-perf-copy[hidden]' and e['n']-30<=j['n']<=e['n'] for j in by('point'))
 report['diagnostics']=[dict(step=e['n'],label=e['label'],hiddenCopyReceivesInput=e['copy']['hit'],copyBox=[e['copy'][key] for key in ('x','y','w','h')],noticeCenter=(e.get('toast') or {}).get('top')) for e in evidence]
site={e['label']:e for e in stored}
if 'wait-platform' in site:
 holdNames=('wait-platform','empty-rising','empty-upper-line','high-arrival','rider-high','loaded-in-shaft','low-mounted')
 basePos=site['wait-platform']['location']
 assert basePos['region'].endswith('.silver') and basePos['layer']=='L0'
 assert all(site[name]['location']==basePos for name in holdNames if name in site)
 report.update(safeHighThrough=[name for name in holdNames if name in site],unchangedHighSlot=[name for name in holdNames if name in site and site[name]['candidate']==site['wait-platform']['candidate']])
if 'low-dismount' in site:
 bottom=site['low-dismount']
 assert landing and bottom['n']>=landing['n'] and bottom['candidate']!=site['low-mounted']['candidate']
 assert bottom['location']['region']=='windstars.base.network.tide-hall' and bottom['location']['layer']=='L-2'
 assert site['low-mounted']['candidate']==site['wait-platform']['candidate']
 assert all(road(q) and stopped(q,1.8) and not q['call'] and q['dir']==-1 for q in segment(landing['n'],bottom['n']))
 report.update(lowFootSlot=dict(sample=bottom['n'],grounded=landing['n'],location=bottom['location'],changedSinceRide=True,backupPreserved=True))
 pointClick=[e for e in inp if e['doc']==2 and e['event']=='click' and e.get('label')=='← 潮汐廊原线']
 assert len(pointClick)==2
 releaseEvent,act=pointClick
 pd=next(e for e in inp if e.get('id')==act['id'] and e['event']=='pointerdown' and e['doc']==2)
 assert pd['label']==act['label'] and not pd['disabled']
 assert any(e['event']=='pointerup' and e['button']=='rail/back' and e['id']==releaseEvent['id'] and e['doc']==2 for e in inp)
 assert signal['n']<=releaseEvent['step']<pd['step']<=act['step']<main['n']
 assert all(lock(q,'west') and stopped(q,2.55) for q in segment(releaseEvent['step'],pd['step']))
 points=first(riding,lambda q:q['n']>act['step'] and q['points']['moving'])
 assert points and points['n']<main['n']
 assert all(not q['points']['occupied'] and stopped(q,2.55) for q in segment(releaseEvent['step'],main['n']))
 report['tide'].update(pointControl=dict(backUpClick=releaseEvent['step'],actualDown=pd['step'],actualClick=act['step'],firstChange=points['n'],proved=main['n']))
if report['samePageCoachToMineSeat']:
 reversePressed=[e for e in inp if e.get('button')=='rail/back' and e.get('event')=='pointerdown']
 if reversePressed:
  b=reversePressed[0]
  firstReverse=first(ts,lambda r:r['n']>=b['step'] and r['dir']==-1)
  reversing=first(ts,lambda r:r['n']>=b['step'] and r['v']<0)
  report['tide']['backPressed']=b['step']
  if reversing and firstReverse:
   assert b['step']<=firstReverse['n']<=reversing['n'] and firstReverse['v']==0
   assert all(q['busy'] and not q['cap'] and q['rider'] for q in segment(b['step'],reversing['n']))
   report['tide'].update(gearNegative=firstReverse['n'],speedNegative=reversing['n'])
 # Touch generates browser clicks on release even where a hold is driven
 # exclusively by pointerdown. Preserve the target of both events.
 spans=[]
 for down in reversePressed:
  after=[e for e in inp if e['doc']==2 and e.get('id')==down['id'] and e['step']>=down['step']]
  up=next((e for e in after if e['event'] in ('pointerup','pointercancel')),None)
  synth=next((e for e in after if e['event']=='click'),None)
  if not up:continue
  assert up['event']=='pointerup' and up['button']=='rail/back'
  sp=dict(start=down['step'],end=up['step'],pointer=down['id'],releaseOn=up['button'],clickOn=synth and synth.get('button'))
  if synth and synth.get('button')=='rail/forward':
   assert not any(e['button']=='rail/forward' and e['event']=='pointerdown' for e in inp)
   observed=segment(up['step'],min(ts[-1]['n'],up['step']+90))
   assert observed and all(q['v']==0 and q['dir']==-1 and q['s']==observed[0]['s'] for q in observed)
   sp.update(noReverseOfMotion=True,observedThrough=observed[-1]['n'])
  spans.append(sp)
 report['tide']['backHolds']=spans
 if fall:
  assert firstReverse and len(spans)>=1
  x0,y0,z0=deck['p']
  dy=max(abs((r['p'][1]-y0)-(r['height']-deck['height'])) for r in fall)
  xz=max(math.hypot(r['p'][0]-x0,r['p'][2]-z0) for r in fall)
  assert dy<.25 and xz<.25
  report['tide'].update(mountedVerticalDeltaMax=round(dy,6),mountedHorizontalDriftMax=round(xz,6))
 if spans and deck:
  stopDeck=first(riding,lambda q:stopped(q,36.083308) and q['fit'] and q['side']=='high')
  release=spans[0]['end']
  assert stopDeck and stopDeck['n']<=release<deck['n']
  assert all(q['arm']=='power' and not visible(q,'lift','rail') and not q['v'] for q in segment(stopDeck['n'],release))
  assert deck['arm']==deck['brake']=='brake' and visible(deck,'lift','rail')
  report['tide'].update(zeroWhileHeld=stopDeck['n'],liftEnabledAfterRelease=deck['n'])
  if rail('lift'):
   assert all(stopped(q,36.083308) and q['dir']==-1 and q['arm']=='brake' and not q['dy'] for q in segment(deck['n'],rail('lift')))
# A step flag alone is inconclusive. Track the player's two real forward
# inputs, continued loss of support, recovery input and subsequent crossing.
legsByName={e['label']:e for e in by('leg')}
if 'ramp-step-back' in legsByName and 'fork-plain' in legsByName:
 crest=legsByName['descent'];retreat=legsByName['ramp-step-back'];cross=legsByName['fork-plain']
 assert not crest['ground'] and retreat['ground'] and cross['ground'] and crest['n']<retreat['n']<cross['n']
 def touches(a,b,k,button):
  return [e for e in inp if e['doc']==2 and a<=e['step']<=b and e['event']==k and e['button']==button]
 upAtLip=touches(crest['start'],crest['n'],'pointerup','stick')[-1]
 push,back=touches(crest['n'],retreat['n'],'pointerdown','stick')[:2]
 sprint=touches(crest['n'],back['step'],'pointerdown','run')[0]
 released=touches(push['step'],back['step'],'pointerup','stick')[0]
 assert released['id']==push['id'] and abs(sprint['step']-push['step'])<=6 and push['y']>300 and back['y']<254
 hold=segment(push['step'],released['step'])
 stalled=segment(upAtLip['step']+1,back['step'])
 assert all(not r['ground'] and not r['busy'] and r['hp']==100 and r['cap'] for r in stalled)
 assert released['step']-push['step']>=100 and max(r['p'][2] for r in hold)-hold[0]['p'][2]<.025
 recovered=first(segment(back['step'],retreat['n']),lambda r:r['ground'])
 crossed=first(segment(cross['start'],cross['n']),lambda r:r['ground'] and r['p'][2]>-120)
 assert recovered and crossed and all(r['ground'] and r['hp']==100 for r in segment(recovered['n'],cross['n']))
 assert not touches(crest['start'],cross['n'],'pointerdown','jump')
 report['rampCrest']=dict(forwardAfterStop='FAIL',stoppedP=crest['p'],samplesOffGround=len(stalled),firstAir=stalled[0]['n'],
   lastAir=stalled[-1]['n'],forward=[push['step'],released['step']],forwardProgress=round(hold[-1]['p'][2]-hold[0]['p'][2],6),
   back=back['step'],regainedContact=recovered['n'],animation=recovered['anim'],crossedAfterBacking=crossed['n'],arrivedAtFork=cross['n'])
if by('ore-landing'):
 ore=by('ore-landing')[0];key=clicked('F')
 assert len(by('ore-landing'))==len(hits('F'))==1 and ore['from']<key<ore['to']
 ups=segment(key,ore['to']);lo=ups[0];up=ups[-1]
 assert math.dist(up['p'],ore['p'])<.01
 assert all(q['ground'] and not q['busy'] and q['cap'] and q['hp']==100 and stopped(q,1.8) for q in ups)
 assert all(q['p'][1]>=l['p'][1]-.003 and math.dist(q['p'],l['p'])<.8 for l,q in zip(ups,ups[1:]))
 rise=up['p'][1]-lo['p'][1]
 drift=max(math.hypot(q['p'][0]-lo['p'][0],q['p'][2]-lo['p'][2]) for q in ups)
 assert abs(rise-18.9)<.10 and drift<.05 and abs(rise-ore['rise'])<.01
 report['footLift']=dict(tap=key,samples=len(ups),start=lo['p'],end=up['p'],rise=round(rise,6),
   level=first(ups,lambda q:abs(q['p'][1]-up['p'][1])<.001)['n'],confirmed=up['n'],horizontalDrift=round(drift,6),
   grounded=True,mineStayedParked=True)
 if 'ore-on-upper' in site:report['footLift']['saveOnArrival']=site['ore-on-upper']['location']
 if isinstance(report['standingReverse'],dict):
  walk=report['tide']['returnWalk']
  before=segment(walk['start'],key);after=segment(ore['to'],walk['end'])
  walk.update(beforeLift=rounds(before),afterLift=rounds(after),walkingOnly=round(meters(before)+meters(after),6),liftExcluded=rounds(ups))
  assert walk['largestSample']<1.4
  assert len(hits('map'))==len(hits('wayNavigate'))==len(path)==2
  navs=[hits('map')[1]['step'],hits('wayNavigate')[1]['step'],path[1]['step']]
  assert key<navs[0]<=navs[1]<=navs[2]<walk['end']
  walk.update(secondGuide=navs)
if isinstance(report['standingReverse'],dict):
 q=report['standingReverse']
 snaps={e['label']:e for e in by('snapshot')}
 if all(k in snaps for k in ('turn-entry-held','turn-entry-centered','turn-entry-released')):
  held,centered,done=(snaps[k] for k in ('turn-entry-held','turn-entry-centered','turn-entry-released'))
  disabled=[e for e in inp if e['doc']==2 and e['event']=='pointerdown' and e['button']=='rail/call' and e['disabled'] and landing['n']<e['step']<=held['n']]
  assert len(disabled)==1
  press=disabled[0]
  stick=next(e for e in inp if e['event']=='pointerdown' and e['button']=='stick' and e['doc']==2 and e['step']>press['step'])
  def releaseOf(e):
   return next(f for f in inp if f['event']=='pointerup' and f['id']==e['id'] and f['doc']==2 and f['step']>e['step'])
  up,free=map(releaseOf,(press,stick))
  assert press['step']<=held['n']<stick['step']<centered['n']<=up['step']==free['step']<=done['n']<q['press']
  assert press['id']!=stick['id'] and press['disabled'] and up['disabled']
  window=segment(press['step'],up['step'])
  assert window and all(not visible(o,'call','rail') and o['railText']=='等候站稳' and not o.get('call') and o['dir']==-1 and stopped(o,1.8) for o in window)
  assert '站台中部' in window[0]['guide'] and '站台中部' not in window[-1]['guide']
  assert math.dist(window[-1]['p'],window[0]['p'])>.45
  active=first(ts,lambda o:o['n']>=up['step'] and visible(o,'call','rail') and o['railText']=='原地换向')
  assert active and active['n']<=done['n'] and done['railText']=='原地换向'
  assert all(not o.get('call') and o['dir']==-1 and stopped(o,1.8) for o in segment(press['step'],done['n']))
  q.update(returnTwoFingers=dict(disabledDown=press['step'],stickDown=stick['step'],guideOff=first(window,lambda o:'站台中部' not in o['guide'])['n'],
    centeredBy=centered['n'],bothUp=up['step'],firstEnabled=active['n'],idleThrough=done['n'],stillReverse=True,dispatched=False))
if isinstance(report['recalledAfterReverse'],dict) and 'stopped' in report['recalledAfterReverse']:
 r=report['recalledAfterReverse'];rot=report['standingReverse']
 old=rot['heldThroughEnable'];window=rot['returnTwoFingers']
 assert window['bothUp']<rot['press']<old['press']<old['firstReady']<old['up']<r['press']<r['pressStop']
 events2=[e for e in inp if e['doc']==2 and e['step']>=window['disabledDown'] and e['button']=='rail/call']
 starts=[e for e in events2 if e['event']=='pointerdown']
 assert [x['disabled'] for x in starts]==[True,False,True,False] and len(set(x['id']for x in starts))==4
 assert starts[2]['label']=='换向中' and starts[2]['step']==old['press'] and starts[3]['label']=='召唤潮汐矿车'
 assert all(a['trusted'] and a['device']=='touch' for a in starts)
 center=next(e for e in inp if e['event']=='pointermove' and e['doc']==2 and e['button']=='stick' and window['stickDown']<e['step']<window['bothUp'] and abs(e['x']-87)<.5 and abs(e['y']-273)<.5)
 window['stickCentered']=center['step']
 newDispatch=next(o for o in ts if o['n']>r['press'] and o.get('call'))
 braking=next(o for o in ts if o['n']>r['pressStop'] and o.get('fault')=='user-stop')
 assert newDispatch['grant'] and newDispatch['dir']==1 and not newDispatch.get('rider') and newDispatch['arm']=='power'
 assert all(o['dir']==1 and o['railBody']==hi['railBody'] and road(o) and o['grant'] and o['call'] and visible(o,'stop-tide','rail') and not o['rider'] and lock(o,'main') for o in segment(newDispatch['n'],r['pressStop']))
 assert braking['arm']=='emergency' and not braking['grant'] and not braking['permit']
 assert all(not o['permit'] and not o['grant'] and o['fault']=='user-stop' and not o['v'] and not o['call'] and not o['rider'] and o['arm']=='brake' and road(o) for o in ts if o['n']>=r['stopped'])
 assert all(o['coach']['legs']==3 and o['coach']['v']==0 and not o['coach']['door'] for o in segment(window['disabledDown'],journey[-1]['n']))
 r.update(startOfDispatch=newDispatch['n'],braking=braking['n'],emptiedRider=True,tripAfterFirstSummon=True,otherCoachDocked=True,permitsClosed=True,
       firstStopSpeed=braking['v'],pressIDs=[x['id']for x in starts],railBody=newDispatch['railBody'])
 report.update(scope='doc 2 station import through coach, mine dismount, walk back, reverse, fresh recall and brake',samePageThroughEmergency=True)
if refresh:
 before=site['before-reload']
 after=[o for o in storage if o['doc']==3 and o.get('candidate')]
 assert len(nav)==3 and len(ready)==3 and not ready[2]['adaptive']
 assert not any(e['doc']==3 and e['event'].startswith('pointer') for e in inp)
 assert all(q['ground'] and q['cap'] and not q['busy'] and not q.get('call') and not q.get('coach') and stopped(q,1.8) for q in refresh)
 assert all(q['buffers']==[1,1] and q['stock']==journey[0]['stock'] and q['sealed'] and all(q['old']) for q in refresh)
 assert prior['before']!=fixture['payloadSha']
 delta=report['restored']['metersToPriorFoot']
 report['restored'].update(slotBeforeRefreshing=before['candidate'],sameSlotAtBoot=prior['before']==before['candidate'],
     slotAfterRead=[(o['label'],o['candidate']) for o in after],
     safePosition=before['location'],atPriorFoot=delta<=.25,unmounted=True,
     oldKeys=all(prior['old']),emptyAtLowOnBoot=True,manualInputAfterRefresh=False)
 assert report['restored']['sameSlotAtBoot'] and delta<=.25
 assert len(after)>=1 and all(s['previous']==before['previous'] and s['counts']==before['counts'] for s in after)
 def atPoint(x):
  p=before['location'];z=x['location']
  assert p['region']==z['region'] and p['layer']==z['layer'] and p['yaw']==z['yaw']
  return math.dist(p['at'],z['at'])
 assert all(atPoint(o)<.25 for o in after)
 assert len(set(site[label]['candidate'] for label in ('positive-before-dispatch','stopped-safe','export-attempt','before-reload')))==1
 assert all(s['phase']=='walk' and s['ground'] and not s.get('rider') and not s.get('fault') and visible(s,'call','rail') for s in refresh)
 assert not requestedStop or all(r['railBody']==report['recalledAfterReverse']['railBody'] for r in refresh)
 report['restored'].update(maxStoredFootChangeMeters=round(max(atPoint(v) for v in after),8),countsStable=True,
    sameSavedSlotAfterPlay=all(o['candidate']==before['candidate'] for o in after),noSavedVehicleCarriedOver=True,sameDigestThroughExportAttempt=True)
 if by('export'):
  assert len(by('export'))==len(hits('exportSave'))==1 and by('export')[0]['doc']==2
  report['exportTouch']=dict(press=clicked('exportSave'),message=by('export')[0]['status'])
if report['closed']:
 end=by('complete')[-1]
 assert end['imports']==1 and all(end['pages']) and end['browsers']==1
 assert not any((end['closes'],end['extras'],end['crashes'],end['errors'],end['loadErrors']))
 assert end['manifest']==101 and end['entry'] and by('closed')[-1]['closes']==1
 report.update(onlineIndicatorAtClose=end['online'],checkedAtExit=end['manifest'],assetsRequested=end['seen'])
if '--write' in sys.argv:
 (p/'summary.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
else:
 assert data('summary.json')==json.loads(json.dumps(report)), 'summary mismatch'
print('verified',len(frames),'display samples',len(ev),'event hashes, coach legs',len(legs),'relay dispatch',report['samePageCoachToDispatch'],'docs',len(nav),'closed',report['closed'])
