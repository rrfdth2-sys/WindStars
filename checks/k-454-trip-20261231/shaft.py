"""Audit actual cab and lift observations, distinguishing empty service from occupied travel."""
import math,itertools,collections
line='m02.ridge-tide.loaded'
hi='m02.silver-ridge.a'
lo='m02.tide-ledge.b'
def ride(r):return r['phase']=='ride' and r['busy'] and not r['cap'] and not r['stick'] and r['rideCSS']
def foot(r):return r['phase']=='walk' and not r['busy'] and r['cap'] and r['stick'] and not r['rideCSS']
def locked(r,way):
 t=r['turnout']
 return t and t['real']['locked']==way and t['selected']==way and not t['pending'] and not t['real']['moving'] and t['real']['proved']
def brake(r):return r['tide']['arm']=='brake' and r['car'][2]==0
def enabled(r,key):return any(a==key and b for a,b,*_ in r['rail'])
def liftTrip(rows,section,kind):
 # Compare captured states at rendered frames. Separate step ordering inside
 # the same frame is unknown, even if two readouts change together.
 travel=section
 first,last=travel[0],travel[-1]
 a=first['lift'];up=a['dy']>0;i=0 if up else 1;j=1-i
 assert len(travel)>100 and kind in ('occupied','empty')
 assert all((r['lift']['dy']>0)==up for r in travel)
 def aligned(r,idx):
  l=r['lift']
  return l is not None and l['pins'][idx] and l['align'][idx] and l['gate'][idx] and l['permit'] and not l['dy']
 start=next(r for r in reversed(rows)if r['n']<first['n'] and aligned(r,i))
 end=next(r for r in rows if r['n']>last['n'] and aligned(r,j))
 before=[r for r in rows if start['n']<=r['n']<=first['n']]
 after=[r for r in rows if last['n']<=r['n']<=end['n']]
 withdraw=next(r['n']for r in before if not r['lift']['permit'])
 shut=next(r['n']for r in before if not any(r['lift']['gate']))
 unpin=next(r['n']for r in before if not any(r['lift']['pins']))
 latched=next(r['n']for r in after if r['lift']['pins'][j])
 opened=next(r['n']for r in after if r['lift']['gate'][j])
 assert start['n']<withdraw<=shut<=unpin<first['n']<last['n']<latched<=opened<=end['n']
 deck=rows[0]['limit'][1]
 for r in rows:
  n=r['n']
  if n<start['n'] or n>end['n']:continue
  l=r['lift']
  if withdraw<=n<end['n']:assert not l['permit'] and brake(r) and abs(r['car'][1]-deck)<.001
  if shut<=n<opened:assert not any(l['gate'])
  if unpin<=n<latched:assert not any(l['pins'])
  if latched<=n:assert l['align'][j] and l['pins'][j]
 for r in travel:
  l=r['lift']
  assert l['owner']==line and l['custody']=='deck' and l['deckFit'] and not l['permit']
  assert l['gate']==l['pins']==[False,False] and l['ports']==[True,True] and not l['movingWithPin']
  assert abs(r['car'][1]-deck)<.001 and brake(r) and l['brake']=='brake'
  if kind=='occupied':assert ride(r) and l['rider'] and not r['call']
  else:assert foot(r) and r['call'] and not l['rider'] and l['emptyGrant'] and l['empty']
 remote={}
 if kind=='empty':
  # Empty-service diagnostics expose the additional direct end switches.
  # No inferred transition order for edges first observed together.
  clamped=next(r['n'] for r in before if r['lift']['clamped'])
  shutProof=next(r['n'] for r in before if all(r['lift']['closed']))
  clear=next(r['n'] for r in before if r['lift']['boltsClear'])
  assert shut<=shutProof<=clear<=first['n'] and withdraw<=clamped<=first['n']
  assert all(all(r['lift']['closed']) and r['lift']['boltsClear'] and r['lift']['clamped'] and not r['lift']['free'] for r in travel)
  remote=dict(firstBothGatesProvenClosed=shutProof,firstBoltsProvenClear=clear,firstClampProven=clamped,
         simultaneousSample=clear==first['n'],allMotionSamplesSecured=True)
 # movingSteps is a separate cumulative fixed-step readback; do not equate
 # the number of observed rendered frames to the number of physical steps.
 assert end['lift']['movingWithPin']==start['lift']['movingWithPin']==0
 stepCount=end['lift']['movingSteps']-start['lift']['movingSteps']
 assert stepCount>=len(travel)
 assert all(abs(r['lift']['delta'])<.025 for r in travel)
 distance=abs(end['lift']['y']-start['lift']['y'])
 assert abs(distance-rows[0]['limit'][3])<.01
 return dict(kind=kind,direction='up'if up else 'down',verticalM=distance,deckS=deck,observedMovingFrames=len(travel),
     interlockSteps=dict(lastRoutePermission=start['n'],withdrawn=withdraw,closed=shut,pinsOut=unpin,
                         firstMovement=first['n'],lastMovement=last['n'],pinsIn=latched,open=opened,release=end['n']),
     coalescedObservedEdges=withdraw==shut or shut==unpin or latched==opened or opened==end['n'],
     shaftOwner=line,noUnpinnedTraction=True,observedAdditionalEmptyChecks=remote,reportedMotionSteps=stepCount,reportedMotionWithPin=0)
def check(rows,steps,touch,events):
 by={r['n']:r for r in rows}
 def segment(a,b):return [r for r in rows if a<=r['n']<=b]
 def button(k,start,end):
  v=[e for e in touch if start<=e['n']<=end and e['kind']=='click' and e['key']==k]
  assert len(v)==1,(k,len(v))
  return v[0]['n']
 start=steps['station-start'] if 'station-start' in steps else steps['walked-to-mine'];end=rows[-1]['n']
 signal,deck,home,height,stops=by[start]['limit']
 assert abs(height-58.435)<.005 and abs(home-1.8)<.005 and abs(signal-2.55)<.01
 high=dict(stops)[hi]
 assert abs(high-131.1)<.01
 first=by[start]['tide']
 assert first['live'] and first['id']==line
 def same(r):return r['tide']['id']==line and r['tide']['live'] and first['body']==r['tide']['body']
 active=[r for r in segment(start,end) if r['tide']]
 assert all(same(r) and not r['tide']['fault'] and r['tide']['reason'] not in ('QUERY_FAULT','OBSTACLE') and not r['block'] for r in active)
 for a,b in zip(active,active[1:]):
  assert abs(a['car'][2])<=1.15001 and abs(b['car'][1]-a['car'][1])<=(b['n']-a['n'])*1.15/60+.0001
  if a['turnout'] and a['turnout']['real']['occupied']:assert locked(a,'west')
 result=dict(cartId=line,body=first['body'],sameLiveBodyAtAllPublishedSamples=True,activeSamples=len(active),home=home,upper=high,deck=deck)
 if 'empty-arrival'in steps:
  called=button('rail/call',start,steps['empty-arrival'])
  assert enabled(by[called],'call') and foot(by[called])
  waiting=segment(called,steps['empty-arrival']);empty=[r for r in waiting if r['call']]
  assert empty and all(foot(r) and not r['board'] and enabled(r,'stop-tide') and not enabled(r,'board') for r in empty)
  assert all(abs(r['car'][1]-home)<.01 for r in rows if r['n']<=called)
  assert all(math.dist(r['p'],by[called]['p'])<.07 for r in waiting)
  arrived=next(r for r in waiting if r['station']==hi and r['board'] and not r['call'] and brake(r))
  assert abs(arrived['car'][1]-high)<.025 and enabled(arrived,'board')
  assert all(b['car'][1]>=a['car'][1]-.0001 for a,b in zip(waiting,waiting[1:]))
  result['call']=dict(button=called,cartMoving=next(r['n']for r in empty if r['car'][2]>0),emptyCallM=arrived['car'][1]-home,
     firstStoppedBoarding=arrived['n'],lastStep=waiting[-1]['n'],brake=arrived['tide']['arm'],
     emptyPhases=[k for k,_ in itertools.groupby(r['tide']['block'] for r in empty)],
     maxWaitDriftM=max(math.dist(r['p'],by[called]['p'])for r in waiting))
 if 'passenger-in-mine'in steps:
  boarded=button('rail/board',steps['empty-arrival'],steps['passenger-in-mine'])
  seated=next(r for r in rows if r['n']>=boarded and ride(r))
  assert enabled(by[boarded],'board') and enabled(seated,'back') and enabled(seated,'forward') and brake(seated)
  result['highSeat']=dict(button=boarded,station=seated['station'],accepted=seated['n'],mode=seated['phase'])
 allTrips=[]
 for trigger,things in itertools.groupby(active,key=lambda r:r['lift'] is not None and abs(r['lift']['dy'])>1e-9):
  if not trigger:continue
  part=list(things);kind='occupied' if ride(part[0]) else 'empty'
  allTrips.append(liftTrip(active,part,kind))
 result['lifts']=allTrips
 startRows=segment(start,end)
 assert active==startRows and all(r['closed']==[True]*6 for r in startRows)
 assert all(r['tide']['live'] and r['guard']==[7784,5,2] for r in startRows)
 assert all(r['buffers']==[True,True]and r['sealed']and not r['unsafe'] for r in startRows)
 callStep=button('rail/call',start,steps['high-call'])
 approach=segment(callStep,steps['empty-rise'])
 assert all(foot(r) and r['ground'] and not r['axis'] and not r['busy'] and not r['yard']for r in approach)
 assert all(math.dist(r['p'],by[callStep]['p'])<.07 for r in approach)
 assert all(r['call'] and enabled(r,'stop-tide') and not enabled(r,'board') for r in approach[1:])
 assert [k for k,_ in itertools.groupby(r['tide']['block'] for r in approach)] in (['signal','points','lower','lift'],['signal','points','lower','lift','upper'])
 assert locked(approach[0],'main') and locked(approach[-1],'west')
 changes=[r for r in approach if r['turnout']['real']['moving']]
 assert changes and all(brake(r) and abs(r['car'][1]-signal)<.005 and not r['turnout']['real']['occupied'] for r in changes)
 clear=next(r for r in approach if r['n']>changes[-1]['n'] and locked(r,'west'))
 through=[r for r in approach if r['turnout']['real']['occupied']]
 assert through and all(locked(r,'west') and r['n']>=clear['n'] for r in through)
 assert all(a['car'][1]<=b['car'][1]+.0001 for a,b in zip(approach,approach[1:]))
 assert all(r['car'][1]<=signal+.001 for r in approach if r['n']<clear['n'])
 onDeck=next(r for r in approach if brake(r) and abs(r['car'][1]-deck)<.001 and r['lift']['deckFit'])
 assert onDeck['n']>through[-1]['n']
 result['emptyApproach']=dict(signalS=signal,fromCall=callStep,firstObservedBrakeAtSignal=changes[0]['n'],lastMovingSwitch=changes[-1]['n'],provedWest=clear['n'],
   observedTurnoutOccupation=[through[0]['n'],through[-1]['n']],observedAtRestOnDeck=onDeck['n'],firstRailM=deck-home,
   maxWaitDriftM=max(math.dist(r['p'],by[callStep]['p'])for r in approach))
 result['maxSampledSpeedMps']=max(abs(r['car'][2]) for r in active)
 result['sixDirectChecksEverySample']=True
 result['bodySamples']=len({r['tide']['body'] for r in active})
 result['maxObservedPhysicsStepDelta']=max(b['n']-a['n'] for a,b in zip(active,active[1:]))
 if 'high-deck'in steps:
  start=steps['passenger-in-mine'];docked=steps['high-deck']
  ride1=segment(start,docked)
  assert ride1 and all(ride(r) and same(r) and not r['call'] for r in ride1)
  assert all(b['car'][1]<=a['car'][1]+.00001 for a,b in zip(ride1,ride1[1:]))
  assert abs(ride1[0]['car'][1]-high)<.02 and abs(ride1[-1]['car'][1]-deck)<.001
  assert enabled(ride1[-1],'lift') and ride1[-1]['lift']['ready'] and brake(ride1[-1])
  result['upperBack']=dict(start=start,end=docked,railM=ride1[0]['car'][1]-ride1[-1]['car'][1],brake=ride1[-1]['tide']['arm'],readyForLift=True)
 if 'loaded-descent'in steps:
  down=steps['loaded-descent'];command=button('rail/lift',steps['high-deck'],down)
  assert enabled(by[command],'lift') and brake(by[command]) and by[command]['lift']['ready'] and by[command]['lift']['side']=='high'
  assert all(ride(r) and brake(r) for r in segment(steps['high-deck'],down))
  assert by[down]['lift']['side']=='low' and by[down]['lift']['permit'] and by[down]['lift']['pins'][0] and by[down]['lift']['gate'][0]
  assert len(allTrips)>=2 and allTrips[0]['kind']=='empty' and allTrips[0]['direction']=='up'
  assert allTrips[1]['kind']=='occupied' and allTrips[1]['direction']=='down'
  result['downButton']=command
 if 'loaded-rise' in steps:
  for i,(a0,b0,fromSide,toSide) in enumerate([('loaded-descent','loaded-rise','low','high'),('loaded-rise','loaded-return','high','low')],start=2):
   if b0 not in steps:continue
   beg=steps[a0];fin=steps[b0];cmd=button('rail/lift',beg,fin);q=by[cmd];dest=by[fin]
   assert all(ride(r) and same(r) and not r['call'] and brake(r) and abs(r['car'][1]-deck)<.001 for r in segment(beg,fin))
   assert q['lift']['side']==fromSide and enabled(q,'lift') and q['lift']['ready'] and q['lift']['permit']
   j=0 if toSide=='low' else 1
   assert dest['lift']['side']==toSide and dest['lift']['permit'] and dest['lift']['pins'][j] and dest['lift']['gate'][j]
   assert len(allTrips)>i and allTrips[i]['kind']=='occupied' and allTrips[i]['direction']==('up'if j else 'down')
   result[b0]=dict(pressed=cmd,firstBoundary=beg,verified=fin,fromSide=fromSide,toSide=toSide,scope='Occupied deck only, no second upper-platform visit')
  assert all(ride(r) for r in segment(steps['passenger-in-mine'],steps.get('loaded-return',steps['loaded-rise'])))
 if 'low-signal' in steps:
  lowstep=steps['low-signal'];a=by[lowstep]
  assert ride(a) and brake(a) and abs(a['car'][1]-signal)<.05 and enabled(a,'main')
  assert all(ride(r) and same(r) for r in segment(steps['passenger-in-mine'],lowstep))
  result['lowSignal']=dict(step=lowstep,side=a['turnout']['selected'],s=a['car'][1],locked=locked(a,'west'))
 if 'low-stop'in steps:
  endstep=steps['low-stop']
  main=button('switch/main',lowstep,endstep)
  manual=button('rail/auto',main,endstep)
  choice=button('station/'+lo,manual,endstep)
  assert enabled(by[main],'main') and locked(by[manual],'main') and brake(by[manual])
  assert enabled(by[choice],lo) and main<manual<choice
  parked=by[endstep]
  assert locked(parked,'main') and brake(parked) and parked['station']==lo and abs(parked['car'][1]-home)<.03 and ride(parked)
  assert any(r.get('target')==lo and r.get('stopMode')=='MANUAL' for r in segment(choice,endstep))
  held=segment(steps['passenger-in-mine'],endstep)
  assert all(ride(r) and same(r) and not r['call'] and not r['board'] for r in held)
  assert all(abs(a['car'][1]-b['car'][1])<=.116 for a,b in zip(held,held[1:]))
  result['lowBerth']=dict(points=main,manual=manual,destination=choice,at=endstep,s=parked['car'][1],station=lo,
   body=parked['tide']['body'],direction=parked['tide']['direction'],brake=parked['tide']['arm'],loadedNetRailM=held[0]['car'][1]-held[-1]['car'][1],
   sampledRailM=sum(abs(a['car'][1]-b['car'][1])for a,b in zip(held,held[1:])))
 if 'safe-dismount'in steps:
  done=steps['safe-dismount'];departure=button('rail/exit',endstep,done);q=by[done]
  assert brake(by[departure]) and ride(by[departure]) and enabled(by[departure],'exit')
  assert brake(q) and q['ground'] and foot(q) and q['board'] and enabled(q,'board') and q['station']==lo
  assert q['dismount']==[lo,True] and same(q)
  exitStep=next(r['n']for r in segment(departure,done) if foot(r) and r['ground'])
  assert all(brake(r) and same(r) and abs(r['car'][1]-home)<.03 for r in segment(departure,done))
  result['safeExit']=dict(exitButton=departure,firstObservedFoot=exitStep,settled=done,foot=q['p'],station=lo,stick=q['stick'],
     capsule=q['cap'],readyToBoard=q['board'],diagnosticRiderAfterExit=q['lift']['rider'])
 return result
