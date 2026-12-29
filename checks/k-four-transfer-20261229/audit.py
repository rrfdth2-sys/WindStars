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
assert all(set(r.get('broken',[]))==({'settings'} if not r['offline'] else set()) for r in frames)
assert len(journey)+len(refresh)==len(frames) and journey and frames==journey+refresh
assert math.dist(journey[0]['p'],fixture['landing'])<.25
assert journey[0]['dock'][2].endswith('.mine-store') and journey[0]['old']==[1]*6
assert all(r['old']==[1]*6 for r in frames if r['old'])
actions=[(e['doc'],e['step'],e['button']) for e in inp if e['event']=='click' and e['trusted']]
report=dict(notSameBuildEndToEnd=True,trace=h.hexdigest(),closed=bool(by('closed')),documents=len(nav),samples=len(raw),events=len(ev),
 inputRows=len(inp),trustedPointers=sum(e['event'].startswith('pointer') and e['trusted'] for e in inp),
 clicks=actions,nonTrustedOnStartupAndFileSelection=[[e['event'],e['button']] for e in inp if not e['trusted'] and e['doc']==1],
 importCount=1,backupPreserved=True,originalKeysAbsent=len(start[0]['old']),newProfile=True,
 beforeImportPosition=ready[0]['p'],landing=journey[0]['p'],main=stats(journey),refresh=stats(refresh) if refresh else None,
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
 assert all(r['coach']['pass']['capsule']==(r['seat']=='walk') for r in coach)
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
report.update(samePageCoachToDispatch=False,samePageCoachToLowerDismount=False,standingReverse='NOT RUN',recalledAfterReverse='NOT RUN',webFullRoundtrip='NOT RUN',dynamicClearance='NOT RUN')
if ts:
 mapTouch=clicked('map')
 navTouch=clicked('wayNavigate')
 path=[e for e in inp if e['doc']==2 and e['event']=='click' and e['trusted'] and '松岭南站' in (e.get('label') or '') and '东坡' in e['label']]
 assert clear and path and mapTouch and navTouch and clear['n']<mapTouch<=navTouch<=path[0]['step']<ts[0]['n']
 assert all(not q['yard'] and not q['coach']['door'] and q['coach']['legs']==3 and q['coach']['v']==0 for q in ts)
 assert all(q['busy'] or q['cap'] for q in ts)
 assert all(not visible(q,'board','rail') for q in ts if q.get('call') or q.get('v') or q.get('dy'))
 assert all(not q['fault'] for q in ts)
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
  tracks=[[k,a,b] for k,a,b in stages(ts,lambda r:r.get('section')) if k],occupied=len(occupied),
  points=[[a,b] for k,a,b in stages(ts,lambda r:bool((r.get('points') or {}).get('occupied'))) if k],
  longitudinal=round(sum(abs(a['s']-b['s']) for a,b in zip(journey,journey[1:])),6),
  liftMotion=len(moving),liftRange=[min(r['height'] for r in moving),max(r['height'] for r in moving)] if moving else None,
  lift=[[k,a,b] for k,a,b in stages(ts,lambda r:r.get('lift')) if k],hpMin=min((r['hp'] for r in ts if r.get('hp') is not None),default=None))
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
