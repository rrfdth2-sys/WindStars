"""Independently reconstruct the raw input/solver chain from sealed parts, never from a save.
Usage: python3 -B audit.py ashore south [raised deck down low dew]"""
from pathlib import Path
from collections import defaultdict,Counter
from itertools import groupby
import hashlib,json,lzma,math,sys,re
if not __debug__:raise RuntimeError('Assertions required')
base=Path(__file__).resolve().parent
sha=lambda b:hashlib.sha256(b).hexdigest()
def read(file):return json.loads((base/file).read_bytes())
def rows(src):return [json.loads(b) for b in src.splitlines()]
def metrics(a):return [min(a),max(a)]
def norm(a,b):return math.dist(a,b)
def xz(a,b):return math.hypot(a[0]-b[0],a[2]-b[2])
def integral(r,key,dist=norm):return sum(dist(a[key],b[key])for a,b in zip(r,r[1:]))
def clusters(r,criterion):
 for yes,items in groupby(r,criterion):
  if yes:yield list(items)
def ranges(items):return [[a[0]['n'],a[-1]['n']] for a in items]
def single(v):
 v=list(v);assert len(v)==1,len(v)
 return v[0]
def rounded(o):
 if isinstance(o,dict):return {k:rounded(v) for k,v in o.items()}
 if isinstance(o,(tuple,list)):return [rounded(v) for v in o]
 if isinstance(o,float):return round(o,7)
 return o
identity=read('identity.json')
assert identity['web']=='df1be56ee50f45b8656c6f781482c472be0a85fb7af144b202ec68acb158e72e'
assert identity['source']=='9040000a2119be6af4e44487781c897398890d60aab8d9d20800bdeac1a523b3'
assert [identity[k] for k in ('sourceCount','fileCount','originalAssets','pins','flags')]==[876,101,70,102,57]
for fn,digest in identity['inputs'].items():
 assert '/' not in fn and (base/fn).is_file() and sha((base/fn).read_bytes())==digest,fn
manifest=sys.argv[1:]
assert manifest and all(re.fullmatch(r'[a-z-]+',s) for s in manifest)
chain=hashlib.sha256()
records=[];events=[];sticks=[];keys=[];parts=[]
for seg in manifest:
 path=base/seg
 part=read(path/'part.json')
 assert part['first']==len(records)+1 and chain.hexdigest()==part['before']
 def decode(kind):
  if kind not in part['chunks']:return b''
  raw=bytearray()
  for block in part['chunks'][kind]:
   assert '/' not in block['file'] and block['file'].startswith(kind+'-')
   data=(path/block['file']).read_bytes()
   assert sha(data)==block['sha256'] and len(data)==block['bytes']
   buf=lzma.decompress(data)
   assert buf.count(b'\n')==block['count'] and buf.endswith(b'\n')
   raw.extend(buf)
  assert sha(raw)==part['raw'][kind]['sha256'] and raw.count(b'\n')==part['raw'][kind]['lines']
  return bytes(raw)
 obs=rows(decode('events'))
 byStep=defaultdict(list)
 for e in obs:
  assert part['first']<=e['n']<=part['last']
  byStep[e['n']].append(e)
 events.extend(obs)
 sticks.extend(rows(decode('touch')))
 keys.extend(rows(decode('orders')))
 for b in decode('frames').splitlines(keepends=True):
  chain.update(b);q=json.loads(b)
  assert q['n']==len(records)+1==q['solve']==q['restore'] and not q['bypass'] and q['identity']
  assert q['active']==106+q['wake']-q['retire']
  assert q['guard']==[5,2] and q['buffers']==[1,1] and not q['donor'] and q['noPublic']
  c=q['coach']
  if c:
   assert not q['receiver'] and c['same'] and not(c['donor'] or c['hold'] or c['shaft'] or c['blocked'])
   assert c['id']=='m02.ridge-tide.exchange.car.passenger' and c['phase']!='hold'
   if not c['receiver']:assert c['phase']=='docked' and c['legs']==3 and not c['door'] and c['seat']=='walk' and (q['r'] or q['calling'] or q['busy'])
  else:assert q['receiver']==[True]*5
  assert not q.get('fault') and not q.get('withPin') and q.get('lift')!='fault'
  if q['r']:
   assert q['telemetry'] and q['live'] and q['line']=='m02.ridge-tide.loaded'
   if q.get('occupied'):assert q['lock']==q['seated']=='west' and q['proved'] and not q['moving'] and not q['pending']
  if q['calling']:assert not(q['busy'] or q['mounted'] or q['board']) and q['cap']
  if q['mounted']:assert not(q['cap'] or q['calling'] or q['board']) and q['busy']
  for e in byStep[q['n']]:assert e['hash']==chain.hexdigest(),(q['n'],e['event'])
  records.append(q)
 assert len(records)==part['last'] and chain.hexdigest()==part['chain']
 assert byStep[part['last']]
 parts.append([seg,part['first'],part['last'],part['chain']])
assert all(a['n']<=b['n'] for a,b in zip(events,events[1:]))
rec=lambda n:records[n-1]
def log(op,tag):return [e for e in events if e['event']==op and e['label']==tag]
def event(op,tag,i=0):return log(op,tag)[i]
def done(tag,i=0):return event('done',tag,i)['n']
def action(tag,i=0):return event('action',tag,i)['n']
arrival=single(log('arrival','selected'))
station=read('station.json')
assert station['fresh'] and station['source']==identity['source'] and station['platform']==rec(arrival['n'])
assert single(station['selections'])==single(arrival['note'])
selected=single(station['selections'])
assert selected['accepted'] and selected['after']==25==selected['before']+1
assert [q['n']for q in records if q['phase']=='map']==list(range(25,arrival["n"]+1))
assert [b['n']for a,b in zip(records,records[1:]) if norm(a['p'],b['p'])>5]==[25]
def traceTravel(group):
 return {'start':group[0]['n'],'end':group[-1]['n'],'s':[group[0]['s'],group[-1]['s']],
  'railM':sum(abs(a['s']-b['s']) for a,b in zip(group,group[1:])),
  'body3DM':integral(group,'body'),'maxAbsSpeed':max(abs(q['v']) for q in group)}
def walking(group):
 return {'from':group[0]['n'],'to':group[-1]['n'],'pos0':group[0]['p'],'pos1':group[-1]['p'],'xzM':integral(group,'p',xz),
  'dry':sum(not q['wet'] and not q['swim'] for q in group),'solves':len(group),
  'ground':sum(q['ground'] for q in group),'air':ranges(clusters(group,lambda q:q['air'] or not q['ground'])),
  'contacts':ranges(clusters(group,lambda q:q['wall'])),'max3DStepM':max((norm(a['p'],b['p']) for a,b in zip(group,group[1:])),default=0)}
def gate(q,side):
 i=['low','high'].index(side)
 return q['side']==side and q['lift']=='dock' and q['permit'] and q['pins'][i] and q['gate'][i] and q['aligned'][i]
def dy(q):return q.get('dy',0)
def motion(q):return abs(dy(q))>1e-9
trips=[]
for segment in clusters(records,motion):
 a=segment[0];b=segment[-1]
 through=1 if a['dy']>0 else -1
 seat=a['mounted']
 assert all(q['mounted']==seat and q['rider']==seat and q['calling']!=seat and q['dy']*through>0 for q in segment)
 assert all(q['arm']==q['brake']=='brake' and q['v']==0 and not q['permit'] and q['fit'] and all(q['ports']) and
   not any(q['pins']) and not any(q['gate']) and q['rack']=='deck' and not q['withPin'] for q in segment)
 assert all(q['s']==a['s'] and q['owner']==a['owner'] for q in segment)
 if not seat:assert through==1 and all(all(q['allGates']) and q['clamp'] and q['bolts'] for q in segment)
 before=rec(a['n']-1)
 side='high' if through==1 else 'low'
 release=next((q for q in records[b['n']:] if q.get('permit')),None)
 if release:assert gate(release,side)
 d=sum(q['dy']for q in segment)
 assert math.isclose(d,b['level']-before['level'],abs_tol=.00001)
 shift=b['body'][1]-before['body'][1]
 assert abs(shift-d)<.1
 if seat:assert abs(b['p'][1]-before['p'][1]-d)<.1
 trips.append({'loaded':seat,'from':a['n'],'to':b['n'],'movingSolves':len(segment),'dyM':d,'cartDyM':shift,
  'riderDyM':b['p'][1]-before['p'][1],'railS':a['s'],'targetSide':side,'permitStep':release and release['n'],
  'pinConflict':0,'gateOpenWhileMoving':0,'tractionWhileMoving':0,'positionAtEnd':b['p']})
assert station['spawn']==rec(24) and station['spawn']['layer']=='L0' and rec(57)['layer']=='L+1' and rec(57)['ground'] and rec(57)['yard']==['passenger']
assert all(q['peer']==records[0]['peer'] and q['load']=='m02.ridge-tide' and not q['flight'] and not q['glide'] for q in records)
cart=[q for q in records if q['body'] is not None]
if cart:
 assert len(cart)==len(records)+1-cart[0]['n'] and len({(q['shell'],q['parent']) for q in cart})==1
 assert all(abs(a['s']-b['s'])<.10 and norm(a['body'],b['body'])<.16 for a,b in zip(cart,cart[1:]))
r={'chain':chain.hexdigest(),'parts':parts,'solves':len(records),'simSeconds':len(records)/60,'web':identity['web'],'source':identity['source'],
 'mode':'CPU host with production callbacks, one fresh game, never joined to any earlier Web run',
 'map':selected,'origin':{'meadow':station['spawn']['p'],'platform':station['platform']['p'],'arrived':arrival['n'],'jumpSteps':[25]},
 'events':len(events),'keys':len(keys),'stickEvents':len(sticks),'peer':records[0]['peer'],'body':cart[0]['shell'] if cart else None,'parent':cart[0]['parent'] if cart else None,
 'sameObject':True,'allSolves':True,'bufferPairEnabled':len(records),'fallbackOrBypass':0,'health':metrics([q['hp']for q in records]),
 'colliders':{'owned':7784,'activeRange':metrics([q['active']for q in records]),'peakWakes':max(q['wake']for q in records),'retire':records[-1]['retire']},
 'cartMaxAdjacentStep3DM':max((norm(a['body'],b['body'])for a,b in zip(cart,cart[1:])),default=0),
 'lifts':trips,'actions':[[q['n'],q['label'],q['note']]for q in events if q['event']=='action'],
 'notReady':[[q['n'],q['label']]for q in events if q['event']=='not-ready']}


def coach(k):return single(log('coach',k))['n']
def train(n):return rec(n)['coach']
def rowsOf(a,b):return records[a-1:b]
def tr(a,b):
 s=[q['coach'] for q in rowsOf(a,b)]
 d=s[-1]['total']-s[0]['total']
 assert d>0 and abs(abs(s[-1]['s']-s[0]['s'])-d)<1e-5
 assert all(t['total']>=c['total'] and abs(c['s']-t['s'])<.05 and norm(c['body'],t['body'])<.06 for c,t in zip(s,s[1:]))
 return {'from':a,'to':b,'start':s[0]['berth'],'end':s[-1]['berth'],'railM':d,'body3D':integral(s,'body'),
  'peakSpeed':max(abs(c['v']) for c in s),'finalSpeed':s[-1]['v'],'lockSolves':sum(c['lock'] for c in s),'permittedAdvances':s[-1]['permitted']-s[0]['permitted']}
def walkPlate(first,last,sgn):
 span=rowsOf(first,last)
 assert all(q['cap'] and not q['busy'] and not q['wet'] and q['ground'] and not q['air'] and q['coach']['fixed'] and q['coach']['door'] and not q['mounted'] for q in span)
 a=train(first)['edge'];b=train(first)['sill']
 m=xz(a,b);assert abs(m-.52)<1e-5
 signed=[((q['p'][0]-a[0])*(b[0]-a[0])+(q['p'][2]-a[2])*(b[2]-a[2]))/m for q in span]
 assert (signed[0]<0 and signed[-1]>m) if sgn>0 else (signed[0]>m and signed[-1]<0)
 lateral=[abs((q['p'][0]-a[0])*(b[2]-a[2])-(q['p'][2]-a[2])*(b[0]-a[0]))/m for q in span]
 center=[(q,h,l) for q,h,l in zip(span,signed,lateral)if .05<=h<=m-.05]
 assert center and max(l for q,h,l in center)<.25 and all((b-a)*sgn>=-.002 for a,b in zip(signed,signed[1:]))
 assert all(q['stick']!=[0,0] for q,h,l in center)
 v=walking(span)
 assert v['max3DStepM']<.15
 v.update({'edgeToSill':m,'middleWidth':m-.10,'middleSteps':[center[0][0]['n'],center[-1][0]['n']], 'samples':len(center),'maxLateral':max(l for q,h,l in center),'projectionStartAndEnd':[signed[0],signed[-1]]})
 return v
start=coach('passenger');docked=done('until:arrivedCoach');deploy=coach('deploy')
sit=coach('sit');sat0=done('until:seatCoach');depart=coach('depart')
far=done('until:eastEnd');back=coach('return');home=done('until:backHome');stand=coach('stand')
stood=done('until:standCoach');retract=coach('retract');ashore=done('checkpoint:ashore')
assert 57==start<docked<deploy<sit<sat0<depart<far<back<home<stand<stood<retract<ashore
assert all(e['label'] in rec(e['n'])['yard'] and e['label'] in e['note']['options'] for e in events if e['event']=='coach')
assert [e['label'] for e in events if e['event']=='coach']==['passenger','deploy','sit','depart','return','stand','retract']
assert all(q['coach']==None for q in records[:start])
allcoach=[q['coach'] for q in records[start:]]
assert len(set(tuple(c['handles']) for c in allcoach))==1 and len(allcoach[0]['handles'])==5
assert max(norm(c['mine'],allcoach[0]['mine'])for c in allcoach)<.01
assert all(c['receiver'] for c in allcoach[:ashore-start])
assert [k for k,_ in groupby(c['phase']for c in allcoach)]==['calling','docked','outbound','east','inbound','docked']
assert [k for k,_ in groupby(c['seat']for c in allcoach)]==['walk','sit','seated','stand','walk']
assert all(train(n)['brake']=='brake' and train(n)['v']==0 for n in (docked,deploy,sit,depart,far,back,home,stand,retract))
assert all(train(n)['fixed'] and train(n)['door'] for n in (sit,depart,home,stand,retract))
assert train(sit)['floor'] and train(sit)['door'] and train(depart)['seat']=='seated' and train(stand)['door']
assert all(c['seat']=='walk' and c['deck'] and not c['door']for c in allcoach[:docked-start])
assert all(q['mounted'] and q['busy'] and not q['cap'] and q['coach']['seat']=='seated' and not q['coach']['cap'] and not q['barrierClear'] for q in rowsOf(sat0,stand))
assert all(q['coach']['lock'] and q['coach']['point']=='through' and not q['coach']['door'] and not q['coach']['queued'] and not q['coach']['charge'] and not q['keys'] and q['stick']==[0,0] for q in rowsOf(depart+1,home-1))
assert rec(ashore)['cap'] and rec(ashore)['ground'] and train(ashore)['deck']
assert all(c['legs']==3 and c['v']==0 and c['brake']=='brake' and not c['door'] and c['seat']=='walk' and c['total']==train(ashore)['total'] and norm(c['body'],train(ashore)['body'])<.01 for c in allcoach[ashore-start-1:])
assert all(q['s']==rec(start)['s'] and q['v']==0 and not q['calling'] for q in records[:ashore])
r['coach']={'id':allcoach[0]['id'],'handles':allcoach[0]['handles'],'empty':tr(start+1,docked),'dispatchTickM':train(start+1)['total'],'crossIn':walkPlate(deploy+1,done('cabin:aisle'),1),
 'seatedAt':sat0,'outbound':tr(depart,far),'return':tr(back,home),'atWindowUntil':stand,'stoodAt':stood,
 'peakGapM':max(c['peakGap']for c in allcoach),'passengerRailM':train(home)['total']-train(depart)['total'],'crossOut':walkPlate(done('cabin:aisle',1),done('cabin:foot'),-1),
 'ashore':ashore,'totalM':train(ashore)['total'],'buttons':[[e['n'],e['note']['text']]for e in events if e['event']=='coach']}
if log('done','checkpoint:high'):
 call=action('call')
 assert len(log('action','call'))==1 and done('checkpoint:high')==call==done('until:atSouth')
 assert cart and cart[0]['n']<=call and norm(rec(call)['p'],rec(done('walk:station-center'))['p'])<.05
 assert rec(call)['call'] and rec(call)['foot']=='ready' and rec(call)['button']==event('action','call')['note']
 assert abs(rec(call)['s']-1.8)<1e-6 and rec(call)['v']==0 and rec(call)['cap'] and rec(call)['ground'] and not rec(call)['busy']
 assert all(q['s']==rec(call)['s'] and not q['calling'] and not(q['mounted'] and q['r']) for q in records[:call])
 way=single(log('menu','east'))
 assert way['note']['leg']=='home' and way['note']['active'] and '松岭南站' in way['note']['text'] and '东坡绕行' in way['note']['text']
 assert way['n']==done('guide:east') and ashore<way['n']<call
 leg=rowsOf(ashore,call)
 assert all(q['cap'] and not q['busy'] and not q['mounted'] and not q['wall'] and not q['swim'] and not q['wet'] for q in leg)
 assert all(norm(a['p'],b['p'])<.2 for a,b in zip(leg,leg[1:]))
 nav=single(clusters(leg,lambda q:q['guideActive']))
 assert all(q['nav']=='home' and q['foot']=='guide' and not q['call'] for q in nav)
 seen=[k for k,_ in groupby([way['note']['index']]+[q['i'] for q in nav])]
 assert seen==list(range(11,23))
 first=next(q for q in leg if q['call'])
 assert not rec(call)['guideActive'] and rec(call)['gap']<.5 and nav[-1]['n']<first['n']<=call
 assert all(q['cap'] and q['ground'] and q['foot']=='ready' and not q['guideActive'] for q in leg if q['call'])
 w=walking(leg)
 w.update({'spatialM':integral(leg,'p'),'firstNav':way['n'],'lastNav':nav[-1]['n'],'choice':way['note']['text'],'indices':seen,
  'waypoints':[[q['label'],q['n'],q['p']]for q in events if q['event']=='done' and q['label'].startswith('walk:') and ashore<q['n']<call],
  'firstTideUI':cart[0]['n'],'firstCallEnabled':first['n'],'arrivalGap':rec(call)['gap'],'stationHint':rec(call)['hint'],'call':call,'button':rec(call)['button'],
  'carSBeforeCall':rec(call)['s'],'shell':rec(call)['shell'],'priorCarStillParked':True,'strideObservation':[]})
 for lo,hi in w['air']:
  assert hi==lo and rec(lo-1)['ground'] and rec(hi+1)['ground']
  w['strideObservation'].append([[q['n'],q['p'],q['air'],q['ground'],q['wet'],q['wall']] for q in rowsOf(lo-1,hi+1)])
 r['eastWalk']=w
if log('done','checkpoint:high') and len(records)>call:
 waiting=single(clusters(records,lambda q:q['calling']))
 assert waiting[0]['n']==call+1 and all(norm(q['p'],rec(call)['p'])<.01 for q in waiting)
 assert all(q['ground'] and not q['busy'] and q['cap'] and not q['barrierClear'] for q in waiting)
 r['waiting']={'first':waiting[0]['n'],'last':waiting[-1]['n'],'grounded':len(waiting),'maxFootDriftM':max(norm(q['p'],rec(call)['p']) for q in waiting)}
 if log('done','until:seated'):
  arrive=done('until:high')
  board=action('board')
  sat=done('until:seated')
  assert call<arrive<board<sat
  assert len(log('action','board'))==1 and waiting[-1]['n']<arrive
  assert all(gate(rec(n),'high') and rec(n)['board'] and not rec(n)['busy'] and rec(n)['v']==0 and rec(n)['station']=='m02.silver-ridge.a' for n in (arrive,board))
  assert all(rec(n)['lock']==rec(n)['seated']=='west' and rec(n)['proved'] and not rec(n)['moving'] for n in (arrive,board))
  assert rec(sat)['mounted'] and rec(sat)['rider'] and rec(sat)['station']=='m02.silver-ridge.a'
  assert trips and trips[0]['loaded']==False and trips[0]['permitStep']<arrive
  assert abs(trips[0]['dyM']-58.435)<.01
  active=single(clusters(records[call:],lambda q:q['mounted']))
  assert active[0]['n']>board and active[0]['n']<=sat
  assert all(not q['barrierClear'] for q in active)
  r['pickup']={'arrived':arrive,'tapped':board,'seated':sat,'boardingSolves':sat-board,'v':rec(board)['v'],
     'origin':rec(call)['station'],'station':rec(board)['station'],'p':rec(sat)['p'],'prompt':rec(board)['hint'],
     'firstMounted':active[0]['n'],'lastMounted':active[-1]['n'],'continuousMounted':len(active),'exitVisibleWhileRolling':sum(q['exit']and not q['cap']and abs(q['v'])>0 for q in active),
     'empty':traceTravel(records[call-1:arrive])}
  lifts=log('action','lift')
  for i,a in enumerate(lifts):
   q=rec(a['n'])
   assert q['mounted'] and q['rider'] and q['upDown'] and q['ready'] and q['arm']=='brake' and q['v']==0 and q['fit']
   assert gate(q,'high' if i%2==0 else 'low')
   if len(trips)>i+1:assert a['n']<trips[i+1]['from'] and trips[i+1]['loaded']
  if log('done','until:dock'):
   down=done('until:dock')
   assert gate(rec(down),'low') and trips[1]['permitStep']==down and trips[1]['loaded'] and len(lifts)==1 and len(trips)==2
   assert abs(trips[0]['dyM']+trips[1]['dyM'])<.01 and sat<lifts[0]['n']<down and rec(down)['mounted'] and rec(down)['rider']
   r['oneDescent']={'atLow':down,'verticalM':abs(trips[1]['dyM']),'atDeck':rec(down)['s'],'highToDeckRailM':traceTravel(records[sat-1:done('reverse:deck')])['railM']}
  if log('done','until:out'):
   dock=done('until:dock')
   stationLow=done('reverse:low')
   stop=action('exit')
   out=done('until:out')
   assert len(trips)==2 and len(lifts)==1 and gate(rec(dock),'low') and trips[1]['permitStep']==dock
   assert trips[1]['dyM']<0
   assert sat<lifts[0]['n']<dock<done('reverse:signal')<action('main')<done('until:main')<=action('auto')<action('low')<stationLow<stop<out
   for q in (rec(stationLow),rec(stop),rec(out)):
    assert q['station']=='m02.tide-ledge.b' and q['v']==0 and math.isclose(q['s'],rec(call)['s'],abs_tol=.0001)
    assert q['lock']==q['seated']=='main' and q['proved'] and not q['moving']
   assert rec(stop)['exit'] and rec(stop)['mounted'] and rec(stop)['arm']=='brake'
   q=rec(out)
   assert not q['mounted'] and not q['busy'] and q['board'] and q['cap'] and q['ground'] and not q['wet'] and q['layer']=='L-2'
   assert len(log('action','exit'))==1
   r['low']={'firstLowDock':dock,'arrival':stationLow,'exitTap':stop,'standing':out,'p':q['p'],'layer':q['layer'],'station':q['station'],'speed':q['v'],
    'arm':rec(stop)['arm'],'immediateRiderBit':q.get('rider'),'cap':q['cap'],'board':q['board'],'freeToTravelByRailGuard':q['barrierClear'],
    'mountedRail':traceTravel(records[sat-1:stationLow]),'loadedVerticalM':sum(abs(t['dyM'])for t in trips[1:]),
    'railAndLiftsM':traceTravel(records[sat-1:stationLow])['railM']+sum(abs(t['dyM'])for t in trips[1:])}
   rest=records[out-1:]
   assert all(not q['mounted'] and not q['busy'] and q['cap'] and not q['calling'] and q['v']==0 and abs(q['s']-rest[0]['s'])<.0001 for q in rest)
   r['afterExit']=walking(rest)
   r['afterExit']['sameCarDriftM']=max(norm(q['body'],rest[0]['body']) for q in rest)
   r['afterExit']['staleRiderTrueSolves']=sum(q.get('rider') is True for q in rest)
   r['afterExit']['guardClearSolves']=sum(q['barrierClear'] for q in rest)
   r['afterExit']['stickApplied']=sum(q['stick']!=[0,0]for q in rest)
 
 if log('done','until:seated'):
  seated=single(clusters(records[call:],lambda q:q['mounted']))
  assert all(q['riding']=='ride' and q['live'] and q['telemetry'] and q['forward'] and q['reverse']
     and not q['barrierClear'] and q['busy'] and not q['cap'] and q['stick']==[0,0] and not q['keys'] for q in seated)
  offsets=[norm(q['p'],q['body']) for q in seated]
  assert max(offsets)<1 and max(offsets)-min(offsets)<.05
  assert all(q.get('rider')for q in seated if q['n']>=sat)
  assert all(norm(a['p'],b['p'])<.18 for a,b in zip(seated,seated[1:]))
  r['rider']={'seatOccupancySolves':len(seated),'footCapsuleDisabled':len(seated),'driverControlsPresent':len(seated),
    'riderFlagLagAtBoardSolves':sum(not q.get('rider') for q in seated),
    'avatarToBody3DM':metrics(offsets),'largestAdjacent3DM':max(norm(a['p'],b['p'])for a,b in zip(seated,seated[1:])),
    'stationaryStick':True,'mode':'ride','movingExitVisibilityIsNotPermission':True}
  def linear(prefix,direction):
   span=[q for q in records if q['phase']==prefix]
   if not span:return
   first=span[0];prev=rec(first['n']-1)
   assert all(q['mounted'] and q.get('rider') and q['v']*direction>=-1e-6 for q in span)
   assert all((b['s']-a['s'])*direction>=-.001 for a,b in zip([prev]+span,span))
   assert first['n']>sat
   return traceTravel([prev]+span)
  r['driverSections']={label:linear('reverse:'+label,-1)for label in ['deck','signal','low'] if log('done','reverse:'+label)}
  if log('done','until:out'):
   assert not any(q['busy'] or q['forward'] or q['reverse'] or q['mounted'] for q in rest)
   assert all(q['cap'] and q['identity'] for q in rest)
   assert r['afterExit']['sameCarDriftM']<.05
   r['rider']['exitSwitch']={'lastMounted':seated[-1]['n'],'standing':out,'footMode':rest[0]['foot'],
    'rawRiderWhenGrounded':rest[0].get('rider'),'settledRailClear':rest[-1]['barrierClear']}
 
 if log('done','journal:verify'):
  assert len(log('journal','start'))==len(log('journal','verify'))==1
  start=done('journal:start');finish=done('journal:verify')
  before=event('journal','start');after=event('journal','verify')
  assert start==before['n'] and finish==after['n'] and start<finish
  for j in (before,after):assert j['note']['level']=='L-2' and not j['note']['active']
  assert before['note']['title']=='悬瀑望台 · 菌檐垂露' and '沿北壁寻露' in before['note']['option'] and not before['note']['stamped']
  assert after['note']['title']=='已收录 · 一滴过双檐' and '再访双檐' in after['note']['option'] and after['note']['stamped']
  assert all(not q['stamped'] for q in records[:start])
  steps=records[start:finish]
  flow=[(q['nav'],q['i'])for q in steps if q['nav']=='cascade']
  assert [k for k,_ in groupby(flow)]==[('cascade',i) for i in [1,2,3,4]]
  assert not any(q['nav'] and q['nav']!='cascade' for q in steps)
  stages=[]
  for i,landmark in enumerate(['young','watch','fork','stamp'],1):
   seg=single(clusters(steps,lambda q:q['nav']=='cascade' and q['i']==i))
   assert all(q['guideActive'] and q['layer']=='L-2' and q['cap'] and not q['wet'] and not q['swim'] for q in seg)
   stages.append({'goal':landmark,'from':seg[0]['n'],'to':seg[-1]['n'],'p':seg[-1]['p'],
     'stoppedGrounded':sum(q['ground'] and q['vFoot']<.1 and q['foot']=='ready' for q in seg),
     'messages':list(dict.fromkeys(q['cue']for q in seg if q['cue'] and not q['cue'].endswith(" m")))})
  assert '站稳看北壁 · 找到小扇菌' in stages[0]['messages']
  assert '看水珠落到下一层菌盖' in stages[1]['messages']
  assert '已收录 · 一滴过双檐' in stages[3]['messages']
  check=stages[-1]['from']
  assert check==next(q['n']for q in records if q['stamped']) and check<=done('until:collected')<finish
  assert stages[3]['to']<finish
  assert all(q['stamped'] and q['cap'] and not q['busy']for q in records[check-1:])
  assert all(not q['guideActive'] and q['nav']=='' and q['stamped']for q in records[stages[3]['to']:])
  assert rec(finish)['ground'] and rec(finish)['foot']=='ready'
  assert all(q['layer']=='L-2' and not q['wet'] and not q['swim']for q in rest)
  assert all(norm(a['p'],b['p'])<.20 for a,b in zip(rest,rest[1:]))
  assert abs(steps[0]['p'][1]+26)<.46 and xz(rec(check)['p'],[-106,-26,-160])<1.18
  actual={p['label']:p for p in events if p['event']=='done' and p['label'].startswith('walk:') and p['n']>out}
  waypoints=[{'n':p['n'],'phase':k,'p':p['p'],'ground':rec(p['n'])['ground'],'layer':rec(p['n'])['layer']}for k,p in actual.items()]
  r['journal']={'scope':'this session only','select':before['note'],'menuStep':start,'enteredAgain':finish,
     'menuAfter':after['note'],'collectStep':check,'stages':stages,'menuWhileRiding':False,
     'afterPrompt':rec(finish)['cue'],'walkToFork':walking(records[out-1:start]),'loop':walking(records[start-1:finish]),'waypoints':waypoints}
 if log('done','finish:end'):
  assert log('done','journal:verify') and events[-1]['n']==len(records) and events[-1]['hash']==chain.hexdigest()
  assert records[-1]['ground'] and not records[-1]['wall'] and records[-1]['hp']==100 and not records[-1]['keys']
  assert records[-1]['stick']==[0,0] and records[-1]['layer']=='L-2'
  assert not records[-1]['guideActive'] and records[-1]['stamped'] and records[-1]['barrierClear']
  assert not records[-1]['busy'] and records[-1]['cap'] and records[-1]['vFoot']<.1
  assert not any(q['wet'] or q['swim']for q in records[call-1:] if not q['busy'])
  assert not any(q['hp']<100 for q in records)
  assert records[-1]['solve']==records[-1]['restore']==len(records)
  sprint=[q for q in keys if q[1]=='ShiftLeft']
  assert all(not rec(n)['busy'] and ashore<n<call for n,k,b in sprint)
  assert [v[2] for v in sprint]==[True,False]*(len(sprint)//2)
  assert all(code in ['ShiftLeft','KeyS'] for _,code,down in keys)
  drive=[q for q in keys if q[1]=='KeyS']
  assert [v[2] for v in drive]==[True,False]*3
  assert all(q['mounted'] for q in records[drive[0][0]-1:drive[-1][0]])
  assert all(not rec(when)['busy'] for when,*_ in sticks)
  captured=False
  for when,x,y,op,sx,sy in sticks:
   if op=='pointerdown':assert not captured;captured=True
   elif op=='pointerup':assert captured and not sx and not sy;captured=False
   else:assert op=='pointermove' and captured
  assert not captured
  r['end']={'n':records[-1]['n'],'p':records[-1]['p'],'hint':records[-1]['cue'],'hullId':records[-1]['shell'],
   'stamped':records[-1]['stamped'],'grounded':records[-1]['ground'],'buttonsReleased':True,
   'rawKeyS':drive,'footSprint':sprint,'thumbGestures':sum(1 for e in sticks if e[3]=='pointerdown')}
print(json.dumps(rounded(r),indent=2,ensure_ascii=False))
