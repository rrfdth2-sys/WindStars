"""Independent audit of the 454818c high-quality touch trip. Offline, no game needed."""
from pathlib import Path
from seal import restore,here,read,render,sha,store_once
import collections,math,itertools,sys,json,hashlib
if not __debug__:raise RuntimeError()
def one(seq):
 assert len(seq)==1,str(seq)[:110]
 return seq[0]
def phases(seq):return [v for v,_ in itertools.groupby(seq)]
def xz(p,q):return math.hypot(p[0]-q[0],p[2]-q[2])
def lengths(rows):
 pairs=list(zip(rows,rows[1:]))
 return dict(chordsM=sum(math.dist(a['p'],b['p'])for a,b in pairs),xzM=sum(xz(a['p'],b['p'])for a,b in pairs))
def qa(label):
 data=restore(label)
 p,rows,ev,touch,orders,status=[data[k]for k in ('receipt','frames','events','touch','orders','once')]
 drivers=read(here/'drivers.json');host=read(here/'host.json')
 assert all(sha((here/k).read_bytes())==v for k,v in drivers.items())
 assert status['exclusive'] and status['started'] and status['attempts']==1
 assert status['driver']==drivers['drive.mjs'] and status['walk']==drivers['stick.mjs']
 assert status['browser']=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
 assert p['source']=='3a2fafd34ad403a461a095772144d1142f2a98225306765c323f5598e2dbc024'
 assert p['manifest']==host['manifest']==status['input']=='029368e6c0c4ef63d3b366165e71f172850523d2460c030b5e493103d23f4917'
 assert p['launcher']==host['privateLauncher']==status['launcher']=='a368ee16b4a75e511a948d7084efe49a5e6072cd146342893955da7eb598241f'
 assert p['viewport']==[800,400] and p['fresh'] and p['documents']==1 and not p['errors'] and not p['missing']
 assert p['browser']=='158.0.8127.0'
 def event(k):return one([e for e in ev if e['name']==k])
 opts=event('ready')
 assert opts['coarse'] and opts['multi']>0 and opts['res']==[800,400,800,400] and opts['q']==2 and not opts['adaptive']
 assert event('document')['openWorld'] and event('document')['production'] and event('document')['fresh'] and event('document')['high']
 assert not any(e['name']=='renavigation' for e in ev)
 assert event('empty')['slot'] and not event('empty')['visits'] and not event('empty')['quests']
 assert event('layer')['layers']==5 and event('layer')['blank']
 assert '传送至 L+1' in event('pick')['preview']
 assert orders[0]==read(here/'start.jsonl') and [e['actions']for e in ev if e['name']=='batch']==orders
 assert all(t['trusted'] and t['pointer']=='touch' for t in touch)
 by={r['n']:r for r in rows};assert len(by)==len(rows)
 keys=[t for t in touch if t['kind']=='click']
 def picked(name):return [t for t in keys if t['key']==name]
 def button(name):return one(picked(name))['n']
 def snap(k):return by[one([e['n']for e in ev if e['name']=='snapshot'and e['label']==k])]
 def seg(start,end):return [r for r in rows if start<=r['n']<=end]
 def enabled(r,k,listName='yard'):return any(t[0]==k and t[1]for t in r[listName])
 def stick(a,b):return [t for t in touch if t['key']=='stick' and t['kind']=='pointerdown'and a<=t['n']<=b]
 assert all(not t['off'] and t['under']==t['key'] for t in keys if t['key']!='stick' and t['key']!='run')
 assert math.dist(snap('meadow')['p'],[0,18.3,115])<.05
 yard=snap('at-yard')
 assert yard['ground'] and enabled(yard,'passenger') and math.dist(yard['p'],[-61.76425,31.247,-202.82183])<.4
 warp=button('ws-land')
 assert warp==button('atlas')==button('L+1') and warp<yard['n']
 assert len(picked('ws-land'))==1
 assert all(r['high'] and r['screen']==[800,400] and r['hp']==100 and not r['unsafe'] for r in rows)
 # The first run stopped because the driver equated coach service availability
 # with the two physical buffers. Retain and check that exact failing frame.
 held=label=='closed' and p.get('hold')=='guard advance 6 7493'
 if held:
  assert status['exit']==1 and not p['complete'] and not p.get('restart')
  req=button('rail/call')
  q=rows[-1];before=by[req]
  assert req==7487 and enabled(before,'call','rail') and not before['call']
  assert q['n']==7493 and q['closed']==[False,True,True] and q['call'] and q['tide']['calling']
  assert q['tide']['live'] and q['tide']['body']==before['tide']['body'] and not q['tide']['fault']
  assert enabled(q,'stop-tide','rail') and not enabled(q,'call','rail') and not q['yard']
  assert q['coach']['same'] and not q['coach']['receiver'] and not q['coach']['donor'] and not q['coach']['shaft']
  assert not q['coach']['v'] and q['coach']['brake']=='brake' and q['ground'] and not q['busy']
  assert q['p']==before['p'] and q['car'][1:3]==before['car'][1:3]
 assert all(r['closed'] and all(r['closed']) for r in (rows[:-1] if held else rows))
 assert all(r['sealed'] and r['buffers']==[True,True] and
   r['guard']==[7784,5,2] and r['solver']==[r['n'],r['n'],0] for r in rows)
 assert all(r['car'][0]=='m02.ridge-tide' for r in rows)
 pairs=list(zip(rows,rows[1:]))
 assert all(a['at']<b['at'] and 0<b['n']-a['n']<=6 for a,b in pairs)
 jumps=[(a['n'],b['n'],math.dist(a['p'],b['p'])) for a,b in pairs if math.dist(a['p'],b['p'])>1.8]
 assert len(jumps)==1 and jumps[0][0]==warp and jumps[0][2]>300,jumps[:8]
 milestones=[e for e in ev if e['name']=='milestone']
 assert len(set(e['k']for e in milestones))==len(milestones)
 digest=hashlib.sha256();prior=0
 for e in milestones:
  n=e['frames'];assert prior<=n<=len(rows) and rows[n-1]['n']==e['n']
  digest.update(b''.join(data['rawFrames'][prior:n]))
  assert e['hash']==digest.hexdigest() and e['touches']<=len(touch)
  prior=n
 steps={e['k']:e['n']for e in milestones}
 if label!='closed':assert steps[label]==rows[-1]['n']
 else:assert status['exit'] is not None
 out=dict(source=p['source'],web=p['manifest'],host=p['launcher'],profile='new isolated, empty at spawn',quality='fixed high',viewport=p['viewport'],
    browser=p['browser'],documents=p['documents'],fresh=p['fresh'],frameSteps=[rows[0]['n'],rows[-1]['n']],frames=len(rows),touch=len(touch),clicks=len(keys),
    observedGameTimeS=(rows[-1]['n']-rows[0]['n'])/60,observerWallS=(rows[-1]['at']-rows[0]['at'])/1000,
    solverBypasses=0,dualBuffers=True,newTrackM=0,guards=rows[0]['guard'],warpButtonSteps=[warp],spawn=snap('meadow')['p'],afterWarp=yard['p'],
    firstGroundFollowingWarp=next(r['n']for r in rows if r['n']>warp and r['ground']),
    notGroundBeforeYard=[r['n']for r in rows if r['n']<yard['n']and not r['ground']],milestones=steps,driverPauses=[e for e in ev if e['name']=='pause'],
    obstacles=sorted(set(r['block']for r in rows if r['block'])),android='NOT RUN',windows='NOT RUN',hardwareFPS='NOT RUN')
 # Only the seated coach is controlled on this part. The shaft car remains parked below.
 if 'back-on-platform' in steps:
  stop=steps['back-on-platform']
  stock=[r for r in rows if r['n']<=stop and r['coach']]
  call=button('yard/passenger');first=stock[0]['coach']
  assert first['id']=='m02.ridge-tide.exchange.car.passenger' and len(set(first['handles']))==5
  gate=['passenger','deploy','sit','depart','return','stand','retract']
  assert [t['key']for t in keys if t['key'].startswith('yard/')]==['yard/'+k for k in gate]
  buttons={k:button('yard/'+k)for k in gate}
  for key,n in buttons.items():assert enabled(by[n],key),[key,n]
  assert stock==[r for r in rows if call<r['n']<=stop]
  assert phases(r['stage'] for r in stock)==['calling','docked','outbound','east','inbound','docked']
  assert phases(r['seat'] for r in stock)==['walk','sit','seated','stand','walk']
  assert phases(r['coach']['legs']for r in stock)==[0,1,2,3]
  for r in stock:
   c=r['coach']
   assert c['same'] and c['handles']==first['handles'] and c['id']==first['id']
   assert not c['blocked'] and not c['hold'] and not c['shaft'] and not c['donor'] and c['receiver']
   assert math.dist(list(first['mine'].values()),list(c['mine'].values()))<.02
   assert abs(r['car'][1]-1.8)<.0001 and not r['car'][2]
   if r['stage'] in ('docked','east'):
    assert not c['v'] and c['brake']=='brake'
   if r['seat']!='walk':
    assert r['busy'] and not r['cap'] and not r['stick'] and not c['pass']['capsule']
    assert r['ui']==['-','-','-','hit']
   if r['stage'] in ('outbound','east','inbound'):
    assert r['seat']=='seated' and c['pass']['revision']==1 and c['lock'] and not c['door'] and c['point']=='through'
    assert not any(enabled(r,t)for t in ('stand','retract','deploy','sit'))
    assert enabled(r,'return' if r['stage']=='east' else 'stop')
    assert not r['axis'] and not c['queued'] and not c['charge']
  parked=next(r for r in stock if r['stage']=='docked')
  east=next(r for r in stock if r['stage']=='east')
  west=next(r for r in stock if r['stage']=='docked' and r['coach']['legs']==3)
  empty=parked['coach']['total'];dist=east['coach']['total']-empty;inbound=west['coach']['total']-east['coach']['total']
  assert all(18.70<k<18.8 for k in (empty,dist,inbound))
  assert parked['coach']['berth']==west['coach']['berth']=='platform' and east['coach']['berth']=='surface'
  assert math.dist(list(parked['coach']['body'].values()),list(west['coach']['body'].values()))<.05
  assert west['coach']['door'] and not west['coach']['lock'] and west['coach']['fixed'] and enabled(west,'stand')
  assert by[buttons['sit']]['coach']['floor'] and not enabled(snap('bridge'),'sit')
  assert buttons['sit']<steps['seat']<=buttons['depart']<east['n']<=buttons['return']<west['n']<=steps['coach-roundtrip']<=buttons['stand']
  assert all(r['coach']['total']>=q['coach']['total'] for q,r in zip(stock,stock[1:]))
  ashore=snap('off-board')
  assert ashore['ground'] and ashore['coach']['door'] and ashore['coach']['deck'] and ashore['cap'] and not ashore['busy'] and ashore['stick']
  assert stick(buttons['deploy'],buttons['sit']) and stick(buttons['stand'],ashore['n'])
  last=by[stop]
  assert last['coach']['pass']['revision']==2 and last['ground'] and last['cap'] and last['stick'] and not last['busy']
  assert not last['coach']['door'] and last['coach']['deck'] and enabled(last,'deploy')
  pauses=[e for e in ev if e['name']=='pause'and e['why']=='step limit west']
  assert len(pauses)==1 and west['n']<pauses[0]['n']<steps['coach-roundtrip']
  wait=seg(west['n'],buttons['stand'])
  assert all(r['coach']['legs']==3 and r['coach']['same'] and r['coach']['door'] and r['coach']['fixed'] and not r['coach']['lock'] and enabled(r,'stand') and not r['coach']['v'] and r['coach']['brake']=='brake' and r['p']==west['p'] for r in wait)
  assert orders[1][:11]==orders[0][13:]
  out['coachWait']=dict(driverLimit=pauses[0]['n'],firstEnabled=west['n'],lastStill=buttons['stand'],stationarySamples=len(wait),resume='guarded three-leg check in same page, then original stand button')
  out['coach']=dict(buttons=buttons,id=first['id'],arrivalSteps=[parked['n'],east['n'],west['n']],legsIncludingEmpty=3,
      sameHandles=True,emptyM=empty,toEastM=dist,toStationM=inbound,loadedM=dist+inbound,stationaryAtStops=True,
      duringJourneyLocked=True,doorsOpenOnlyAtPlatform=True,disembarkedAt=ashore['n'],safeEnd=last['p'],stickRestored=True,
      phases=dict(collections.Counter(r['stage'] for r in stock)),zeroSteeringWhenSeated=True)
 if 'walked-to-mine' in steps:
  start=steps['back-on-platform'];stop=steps['walked-to-mine'];part=seg(start,stop)
  assert picked('wayNavigate') and any(e['name']=='tap' and '松岭南站' in e['text'] and start<=e['n']<=stop for e in ev)
  assert all(r['cap'] and r['stick'] and not r['rideCSS'] and not r['busy'] and r['phase']=='walk' and not r['call'] for r in part)
  assert all(abs(r['car'][1]-1.8)<.0001 and not r['car'][2] for r in part)
  assert len(stick(start,stop))>=10
  assert any('站' in r['guide'] or '绕行' in r['guide'] for r in part)
  seated=by[stop]
  assert enabled(seated,'call','rail') and seated['ground'] and seated['cap'] and not seated['axis'] and not seated['yard']
  assert math.dist(seated['p'],[-94.56,29.07,-194.12])<.55
  transient=[r['n'] for r in part if not r['ground']]
  out['walk']=dict(start=start,end=stop,endPosition=seated['p'],**lengths(part),steps=stop-start,frames=len(part),offGroundSamples=transient,
    guideCallDisabled=[r['n']for r in part if any(a=='call'and not b for a,b,*_ in r['rail'])],
    touchStrokes=len(stick(start,stop)),highCallAvailable=True,firstHint=snap('guide-active')['guide'])
 if 'empty-rise' in steps:
  from shaft import check
  out['tideCart']=check(rows,steps,touch,ev)
 if label=='closed':
  if held:
   out['callAttempt']=dict(requestStep=req,acceptedStep=q['n'],button=before['rail'],reply=q['rail'],hostCoachReceiver=q['coach']['receiver'],
      buffers=q['buffers'],sealed=q['sealed'],cartS=q['car'][1],cartV=q['car'][2],travelClaimed=False,appError=p['errors'],reason='HOLD: original observer required coach availability even while other dispatcher had priority')
  done=event('complete') if p.get('complete') else None
  if done: assert done['n']==rows[-1]['n'] and done['documents']==1
  out['runExit']=dict(exit=status['exit'],wallS=status.get('elapsedS'),hold=p.get('hold'),closedNormally=bool(done)and not p.get('hold') and status['exit']==0)
  if p.get('restart'):
   x=p['restart'];a=p['last'];b=x['stored'];first=event('progress')if len([e for e in ev if e['name']=='progress'])==1 else next(e for e in ev if e['name']=='progress')
   initial=first['slot'];r=x['read']
   assert a['slot'] and b['slot'] and a['hasLocation'] and b['hasLocation']
   assert x['existing'] and x['highEntry'] and x['errors']==0 and r['ground'] and r['cap'] and r['stick'] and not r['busy'] and r['high']
   assert r['guard']==[7784,5,2] and r['buffers']==[True,True] and r['solver']==[r['n'],r['n'],0]
   assert p['lastAt']==rows[-1]['p'] and r['n']<rows[-1]['n']
   delta=math.dist(p['lastAt'],r['position'])
   keys=[k for k in ('stars','visits','quests','unlocked','enabled','prefs') if a['hashes'][k]!=b['hashes'][k]]
   out['isolatedRestart']=dict(sameTestProfile=x['existing'],newProcessEntry=x['highEntry'],oldAndNewStep=[rows[-1]['n'],r['n']],
      foot=bool(r['ground']and r['cap']),stationLabelDiagnostic=r['armed'],last=p['lastAt'],restored=r['position'],separationM=delta,
      storedLocationByteEqual=a['hashes']['position']==b['hashes']['position'],otherHashedFieldsChanged=keys,
      entryHigh=r['high'],counts=[s['counts'] for s in (initial,a,b)],otherSaveSlots=[s['otherSlotCount']for s in(initial,a,b)],
      checkedKeys=['stars','visits','quests','unlocked','enabled','prefs'],sessionJournalPersistent='NOT CLAIMED',
      stableFieldsAndPositionWithin0p5m=delta<.5 and not keys)
  else:out['isolatedRestart']='NOT RUN'
 return out
if __name__=='__main__':
 if len(sys.argv)<2:raise SystemExit('python3 -B audit.py <phase> [--write]')
 label=sys.argv[1];q=qa(label);f=here/label/'summary.json'
 if sys.argv[2:]==['--write']:store_once(f,render(q))
 assert read(f)==q
 print('Checked',label,q['frameSteps'],q['frames'],'frames',q['clicks'],'trusted clicks')
