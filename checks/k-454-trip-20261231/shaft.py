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
 distance=abs(end['lift']['y']-start['lift']['y'])
 assert abs(distance-rows[0]['limit'][3])<.01
 return dict(kind=kind,direction='up'if up else 'down',verticalM=distance,deckS=deck,observedMovingFrames=len(travel),
     interlockSteps=dict(lastRoutePermission=start['n'],withdrawn=withdraw,closed=shut,pinsOut=unpin,
                         firstMovement=first['n'],lastMovement=last['n'],pinsIn=latched,open=opened,release=end['n']),
     coalescedObservedEdges=withdraw==shut or shut==unpin or latched==opened or opened==end['n'],
     shaftOwner=line,noUnpinnedTraction=True)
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
 return result
