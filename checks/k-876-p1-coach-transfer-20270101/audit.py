"""Offline inspection of a single high-station session. No simulation replay."""
from pathlib import Path
from itertools import groupby,pairwise
from math import dist,hypot,isclose
from statistics import median
import json,hashlib,lzma,re,sys
if not __debug__:raise SystemExit('enable assertions')
here=Path(__file__).resolve().parent
def sha(b):return hashlib.sha256(b).hexdigest()
def read(n):return (here/n).read_bytes()
def get(n):return json.loads(read(n))
def stream():
 m=get('stream.json');buffers=[]
 for i,item in enumerate(m['chunks'],1):
  assert item['file']=='stream-%03d.jsonl.xz'%i
  z=read(item['file'])
  assert sha(z)==item['compressedSHA256']and len(z)==item['compressedBytes']
  b=lzma.decompress(z)
  assert sha(b)==item['sha256']and len(b)==item['length']and b.count(b'\n')==item['rows']
  buffers.append(b)
 r=b''.join(buffers)
 assert sha(r)==m['sha256']and len(r)==m['bytes']and r.count(b'\n')==m['rows']
 return r
def xz(v):return v['p'][::2]
def xzgap(a,b):return dist(xz(a),xz(b))
def hit(q):return q and q['hit']and not q['disabled']and q['w']>=30 and q['h']>=32
def foot(v):
 return v['phase']=='walk'and v['cap']and not (v['dialog']or v['busy']or v['driving'])and hit(v['stick'])and hit(v['attack'])and not {'forward','back','exit'}&set(v['keys'])
def rest(v):return foot(v)and v['ground']and v['anim']=='idle'and not v['axis']
def summary(v):return {k:v[k]for k in ('n','p','ground','phase','rev','car','out','hint')}
def brief(v):return {k:v[k]for k in ('ms','n','id','key','kind','car','phase','trusted')}
def states(a,k):return [x for x,_ in groupby(a,key=lambda q:q.get(k))]
def length(rows):return sum(xzgap(a,b)for a,b in pairwise(rows))
raw=stream()
assert not re.search(rb'(/(?:workspace|home|Users|tmp)/|libfile_|file://|https?://|-----BEGIN|"payload":|\.save\.2|Profile/)',raw)
rows=list(map(json.loads,raw.splitlines()))
def tags(k):return [r for r in rows if r['tag']==k]
def event(k):
 v,=tags(k);return v
def frame(k):return bystep[event(k)['n']]
def segment(a,b):return [r for r in frames if a['n']<=r['n']<=b['n']]
frames=tags('frame');bystep={r['n']:r for r in frames}
touch=tags('touch');keyboard=tags('key')
assert len(bystep)==len(frames) and not tags('runtime')and not tags('navigation')
assert [r['ms']for r in rows]==sorted(r['ms']for r in rows)

line='m02.ridge-tide'
source=get('identity.json');lease=get('lease.json')
assert sha(read('identity.json'))==lease['build']=='2220cf8ee009ac99b198b12fe46dfa2e6dbca95319256762ddcf0cdca6a6ac0d'
assert sha(read('high.mjs'))==lease['driver']=='0d90f8018645fecd56af866e82c132d97f3006e76c95319b0deadfe40089adf0'
assert lease['started']and lease['attempts']==1 and lease['exclusive']
assert source['web']==lease['candidate']==event('start')['web']
assert source['count']==101 and source['art']==70
assert source['qaSource']==event('start')['source']and source['launcher']==event('start')['launcher']
assert event('start')['fresh']and event('start')['high']
opened,ready=map(event,['opened','ready'])
assert opened['fresh']and opened['entry']and opened['css']and opened['profileOnly']and opened['browser']=='158.0.8127.0'
assert ready['ready']=='1'and ready['webgl2']and ready['q']==2 and not ready['adaptive']
assert ready['coarse']and ready['multi']>=1 and ready['res']==[800,400,800,400]
origin,signal,reverseSignal,seam,rise,stops,center,nearPort,farPort=ready['track']
assert abs(origin-1.8)<1e-5 and abs(signal-2.55)<1e-5 and abs(reverseSignal-14.25)<1e-5
assert abs(seam-36.083307586)<1e-6 and abs(rise-58.435194823)<1e-6 and nearPort<seam<farPort
assert len(stops)==5 and stops[0]==['m02.tide-ledge.b',origin]and stops[1][0]=='m02.silver-ridge.a'
steps=[b['n']-a['n']for a,b in pairwise(frames)]
assert min(steps)>0 and max(steps)<=6
for v in frames:
 assert v['high']and v['screen']==[800,400]and not v['unsafe']and not v['block']and v['hp']=='100%'
 assert v['guardCount']==0 and v['fallback']=='' and v['guardReason']==''
 assert v['buffers']==[True]*2 and v['closed']==[True]*6 and v['guard']==[7784,5,2]
 assert v['solver']==[v['n'],v['n'],0]and v['peers']==frames[0]['peers']and v['car'][0]==line
 assert v['port']==[True,'m02.ridge-link.run.end','m02.ridge-link.saddle.limit']
assert all(r['trusted']and r['pointer']=='touch'for r in touch)and not keyboard
downs=[r for r in touch if r['kind']=='pointerdown']
clicks=[r for r in touch if r['kind']=='click']
assert all(r['under']==r['key']and not r['off'] for r in downs+clicks)
assert not [r for r in touch if r['kind']=='pointercancel']
assert all(q['enabled']for q in tags('tap'))
assert [r['key']for r in downs[:8]]==['map','atlas']+['chartIn']*4+['atlas','ws-land']
assert [r['key']for r in clicks[:7]]==['map']+['chartIn']*4+['atlas','ws-land']
assert event('layer')['layers']==5 and event('layer')['base']=='true'and event('layer')['blank']
assert event('pick')['preview']=='传送至 L0 · X -88.5 / Z -187.0'
meadow,approach,resting=map(frame,['meadow','at-approach','rest-at-approach'])
assert rest(meadow)and dist(xz(meadow),[0,115])<.14 and meadow['level'].startswith('L0')
jump,=[(a,b)for a,b in pairwise(frames)if xzgap(a,b)>1]
pick,=[c for c in clicks if c['key']=='ws-land']
assert jump[0]['n']<=pick['n']<jump[1]['n']<=approach['n']
assert approach['ground']and not jump[1]['ground']and rest(resting)
assert xzgap(approach,resting)<.1 and resting['n']>=approach['n']+18
assert all(q['level'].startswith('L0')and q['cap']and not q['busy']for q in segment(approach,frames[-1]))
assert dist(xz(approach),[-88.50,-187.02])<.35 and abs(approach['p'][1]-29.4)<.30
assert [r for r in frames if r['n']<=approach['n']and not r['ground']]==[jump[1]]
assert abs(jump[1]['p'][1]-approach['p'][1]-.073)<.003
assert all(v['phase']=='walk'and v['cap']and not v['driving']for v in frames)
def limits(k):return [min(r[k]for r in frames),max(r[k]for r in frames)]
def millis(rows):return round((rows[-1]['ms']-rows[0]['ms'])/1000,3)
def concise(v):
 return dict(n=v['n'],ms=v['ms'],p=v['p'],s=v['car'][1],speed=v['car'][2],caption=v['out'],stage=v.get('stage'),age=v.get('age'),ground=v['ground'])
res=dict(status='HOLD for dual transfer and upper-station pickup',rows=len(rows),samples=len(frames),
 streamSHA256=sha(raw),driverSHA256=lease['driver'],baseline=source['qaSource'],web=source['web'],artSHA=source['artSHA'],
 host='Chromium 158.0.8127.0, Linux, SwiftShader, real touch events via browser automation',
 freshTemporaryProfile=opened['fresh'],high=True,adaptive=False,webgl2=True,screen=ready['res'],first=frames[0]['n'],last=frames[-1]['n'],
 maxStepGap=max(steps),stepSpan=sum(steps),sampledSimulationSec=sum(steps)/60,lastSolver=frames[-1]['solver'],
 registered=limits('registered'),active=limits('active'),protected=frames[-1]['guard'],fallback=0,bypass=0,
 buffers=frames[-1]['buffers'],receiverClosed=frames[-1]['closed'],port=frames[-1]['port'],otherRailRowsUnchanged=frames[0]['peers'],
 controls=dict(pointerDowns=[brief(v)for v in downs],trustedEvents=len(touch),keyboard=0,cancelled=0),
 initialMap=dict(spawn=concise(meadow),preview=event('pick')['preview'],confirm=brief(pick),onlyJump=[v['n']for v in jump],
 first=concise(jump[1]),firstGrounded=concise(approach),rest=concise(resting),heightChangeM=jump[1]['p'][1]-approach['p'][1],
 strictGrounded='FAIL on first landing sample. Historical 7.3 cm FAIL also retained.',repeatMap=False))
def at(v,s):return abs(v['car'][1]-s)<1.e-5 and v['car'][2]==0
def stopped(v,s):return at(v,s)and v['tide'][4]=='brake'
def locked(v,route):
 q=v['sw'];real=q['real']
 return q['selected']==route and not q['pending']and q['authorized']and not q['denied']and not real['moving'] and real['locked']==real['seated']==v['turn']==route and real['proved']
def endpermit(q,side):
 l=q['lift'];mask=[side=='low',side=='high']
 return (l['phase']=='dock'and l['side']==side and l['permit'] and l['align']==l['gate']==l['pins']==mask
  and abs(l['y']-(rise if side=='high' else 0.))<1e-5 and l['v']==0)
def clicked(key):return [e for e in touch if e['kind']=='click'and e['key']==key]
def gesture(down):
 events=[r for r in touch if r['id']==down['id']]
 assert events[0]==down and events[0]['kind']=='pointerdown'
 assert sum(r['kind']=='pointerdown'for r in events)==1
 ups=[r for r in events if r['kind']=='pointerup']
 clicks=[r for r in events if r['kind']=='click']
 assert len(ups)==1 and len(clicks)<=1
 return dict(id=down['id'],key=down['key'],text=down['label'],press=down['n'],up=ups[0]['n'],pressedAt=[down['x'],down['y']],releasedAt=[ups[0]['x'],ups[0]['y']],upTarget=ups[0]['key'],underRelease=ups[0]['under'],clicked=clicks[0]['key']if clicks else None,events=[r['kind']for r in events])
downs=[e for e in touch if e['kind']=='pointerdown']


available,called=map(frame,['available','called'])
walk=segment(resting,available)
assert rest(available)and hit(available['keys']['call'])and available['keys']['call']['text']=='召唤潮汐矿车'
assert dist(xz(available),[-94.56,-194.12])<1.15 and abs(available['p'][1]-29.06)<.12
assert hit(event('tap-call'))and event('tap-call')['text']=='召唤潮汐矿车'
assert all(foot(q)and not q['board']and q['car'][1:3]==[origin,0]for q in walk)
assert len(tags('walking'))==len(tags('release'))==len(tags('feet-rest'))
assert all(q['ground']for q in walk)and any(q['axis']for q in walk)
assert len([e for e in downs if e['key']=='stick'])==len(tags('walking'))>0
assert all(rest(bystep[e['n']])for e in tags('feet-rest'))
assert 'call'not in resting['keys']and available['n']>resting['n']
assert 8.4<length(walk)<10.6 and xzgap(resting,available)>8.4
def pathdist(p,a,b):
 d=[v-u for u,v in zip(a,b)];ab=[v-u for u,v in zip(a,p)]
 t=max(0,min(1,sum(x*y for x,y in zip(d,ab))/sum(x*x for x in d)))
 return dist(p,[x+t*y for x,y in zip(a,d)])
guide=get('route.json')['readOnlyPlan']['guideFrom11to22'][-3:]
off=max(min(pathdist(xz(q),a,b)for a,b in pairwise(guide))for q in walk)
assert off<.4
path3=sum(dist(a['p'],b['p'])for a,b in pairwise(walk))
res['approach']=dict(groundedSamples=sum(v['ground']for v in walk),samples=len(walk),
 xzM=length(walk),spatialM=path3,netXZ=xzgap(resting,available),first=concise(walk[0]),last=concise(walk[-1]),
 worstSampleDeltaM=max(dist(a['p'],b['p'])for a,b in pairwise(walk)),maxLateralFromGuideM=off,
 stickPresses=len(tags('walking')),seconds=millis(walk),buttonRangeM=dist(available['p'],[-94.56,29.06,-194.12]),
 firstGate=[dict(n=v['n'],label=v['keys']['call']['text'],disabled=v['keys']['call']['disabled'],
   stick=v['axis'],anim=v['anim'])for v in walk if 'call' in v['keys']])
assert len(clicked('map'))==len(clicked('ws-land'))==len(clicked('call'))==1
call,=clicked('call')
assert call['label']=='召唤潮汐矿车'and not call['busy']and call['cap']and call['car'][1:3]==[origin,0]
assert available['n']<=call['n']<called['n']
assert all(v['car'][1:3]==[origin,0]for v in frames if v['n']<=call['n'])
unit,shell,live,sign,arm,reason,busy,fault=available['tide']
assert unit==line+'.loaded'and shell>0 and live and sign==1 and arm=='brake'and not busy and not fault
assert called['car'][2]>0 and called['car'][1]>origin and called['tide'][6]and not called['tide'][7]
assert called['keys']['call']['text']=='召车中'and called['keys']['call']['disabled']and hit(called['keys']['stop-tide'])
trip=segment(available,frames[-1])
for v in trip:
 assert rest(v)and not v['board']and 'board'not in v['keys']and not v['busy']
 assert v['tide'][:4]==[unit,shell,True,1]and v['car'][0]==line and v['car'][2]>=0
 assert dist(v['p'],available['p'])<.1
 assert not v['sw']['denied']
 if v['n']<=call['n']:
  assert v['lift']is None and not v['tide'][6] and v['tide'][4]=='brake'
  assert v['sw']['real']['locked']=='main'and not v['sw']['real']['moving']
  continue
 assert v['lift']and v['lift']['movingWithPin']==0 and v['lift']['rider']is False and v['rider']is False
 assert v['lift']['phase']not in ('fault','emergencyBrake')
 assert v['lift']['ports']==v['ends']==[True,True] and v['lift']['id']==unit
 assert v['tide'][5]not in ('OBSTACLE','QUERY_FAULT')
 assert abs(v['lift']['seam']-seam)<1e-6 and v['lift']['joint']==[nearPort,farPort]
 if v['tide'][6]:
  assert v['keys']['call']['disabled']and 'stop-tide'in v['keys']
  if not v['tide'][7]:assert hit(v['keys']['stop-tide'])and v['keys']['call']['text']=='召车中'
assert all(a['car'][1]<=b['car'][1]+1.e-8 for a,b in pairwise(trip))
firstMoving=next(q for q in trip if q['car'][2]>0)
assert firstMoving==called
assert all(v['age']==v['n']-call['n']for v in trip if v['tide'][6]and not v['tide'][7])
res['originalCart']=dict(line=line,unit=unit,colliderHandle=shell,sameObservedHandle=True,homeS=origin,
 highPlatform=stops[1],click=brief(call),firstMotion=concise(firstMoving),observations=len(trip),
 stoppedBeforeCall=True,peakSpeedMS=max(v['car'][2]for v in trip),
 observedWaitingDisplacementM=max(dist(v['p'],available['p'])for v in trip),
 emptyDistanceM=trip[-1]['car'][1]-origin,last=concise(trip[-1]),
 verticalMovementM=trip[-1]['lift']['y']-called['lift']['y'],
 beforePickupOnly=True,passengerMetres=0,noBoardOffered=True,phases=states(trip,'stage'))

gates=res['approach']['firstGate']
assert any(g['stick']and g['disabled']and g['label']=='等候站稳'for g in gates)
assert any(not g['stick']and g['disabled']and g['label']=='等候站稳'for g in gates)
assert all(g['disabled']for g in gates if g['stick'])
firstEnabled=next(g for g in gates if not g['disabled'])
assert firstEnabled['label']=='召唤潮汐矿车'and firstEnabled['n']<=call['n']and not firstEnabled['stick']
assert all(q['p']==available['p']for q in segment(available,called))
assert called['tide'][3]==1 and abs(trip[-1]['travel']-available['travel']-res['originalCart']['emptyDistanceM'])<1.e-5
def span(v):
 return None if not v else dict(first=v[0]['n'],last=v[-1]['n'],observations=len(v),elapsedS=millis(v))
move=[q for q in trip if q['n']>call['n']]
assert all(v['lift']and v['lift']['empty']and v['lift']['emptyGrant']for v in move if v['tide'][6]and not v['tide'][7])
assert all((q['tide'][6]and not q['tide'][7]) or q['tide'][7]=='user-stop'for q in move)
assert all(abs((q['travel']-available['travel'])-(q['car'][1]-origin))<1.e-5 for q in move)
assert states(move,'stage')==['signal','points','lower','lift','upper'][:len(states(move,'stage'))]
signalRun=[v for v in move if v['stage']=='signal']
turning=[v for v in move if v['stage']=='points']
lower=[v for v in move if v['stage']=='lower']
assert signalRun and turning and lower
assert all(locked(v,'main') and endpermit(v,'low') for v in signalRun)
assert all(stopped(v,signal) and endpermit(v,'low') and not v['sw']['real']['occupied']for v in turning)
moving=[q for q in turning if q['sw']['real']['moving']]
assert moving and all(q['sw']['pending']=='west'and not q['sw']['authorized'] and q['sw']['real']['locked']is None and not q['sw']['real']['proved'] for q in moving)
assert all(locked(q,'west')and endpermit(q,'low')and q['lift']['custody']=='rail'for q in lower)
assert max(q['car'][1]for q in turning)==signal and lower[0]['n']>turning[-1]['n']and lower[0]['car'][1]>=signal
occupied=[q for q in move if q['sw']['real']['occupied']]
assert all(locked(q,'west') and q['stage']=='lower' and not q['sw']['real']['moving'] for q in occupied)
assert all(q['car'][2]<=1.150001 for q in move)
assert all(a['car'][1]<=b['car'][1]+1.e-8 and b['car'][1]-a['car'][1]<=1.150001*(b['n']-a['n'])/60+1.e-5 for a,b in pairwise(move))
res['signalAndPoints']=dict(approach=span(signalRun),observedTurn=span(turning),inMotion=span(moving),
 atRestM=signal,allBraked=True,withTravelPermitDuringTurn=0,firstWestAuthorized=concise(lower[0]),
 lowerRail=span(lower),lowerM=lower[-1]['car'][1]-signal,lastLower=concise(lower[-1]),
 westOccupied=span(occupied),inMotionWhileOccupied=0,
 clearedAfterOccupation=bool(occupied and any(v['n']>occupied[-1]['n']and not v['sw']['real']['occupied']for v in move)))

assert occupied and lower[-1]['n']>occupied[-1]['n']
assert states([q['sw']['real']for q in lower],'occupied')==[False,True,False]
assert all(locked(q,'west')and q['lift']['emptyGrant']and not q['lift']['rider']for q in occupied)
assert [q['n']for q in turning]==[q['n']for q in moving]
assert all(not q['sw']['real']['occupied']for q in signalRun+turning)
cleared=next(q for q in lower if q['n']>occupied[-1]['n'])
res['signalAndPoints'].update(occupiedObservedS=[q['car'][1]for q in [occupied[0],occupied[-1]]],
 firstClear=concise(cleared),signalStepBeforeTurn=concise(signalRun[-1]),firstObservedStop=concise(turning[0]),lastObservedTurn=concise(turning[-1]))
assert all(v['lift']['emptyGrant'] for v in move if not v['tide'][7])
assert all(v['station']=='m02.tide-ledge.b' or not v['station']for v in move)
assert all(v['tide'][3]==1 and v['tide'][2]for v in trip)
for a,b in pairwise(move):
 assert 0<=b['lift']['movingSteps']-a['lift']['movingSteps']<=b['n']-a['n']
 assert b['lift']['y']-a['lift']['y']>=-1.e-7
 assert dist(a['body'],b['body'])<=.025*(b['n']-a['n'])+.01
assert all(not v['lift']['ready']and not v['lift']['rider']and not v['rider']for v in move)
res['originalCart'].update(earliestBody=trip[0]['body'],lastBody=trip[-1]['body'],
 firstEmptyAuthoritySample=concise(move[0]),maxObservedBodyStepGapM=max(dist(a['body'],b['body'])for a,b in pairwise(move)),
 observedMinActorBody3DM=min(dist(q['p'],q['body'])for q in trip),
 remainingRailM=stops[1][1]-trip[-1]['car'][1],remainingVerticalM=rise-trip[-1]['lift']['y'],
 emergencyButtonEnabledSamples=sum(bool(hit(v['keys'].get('stop-tide')))for v in move),
 bodyCheck='Read-only collider center samples, not a swept clearance certificate')
assert all(not q['tide'][7]for q in move)
assert all(q['tide'][6]for q in move)
assert all(not q['keys']['stop-tide']['disabled']and hit(q['keys']['stop-tide'])for q in move)
assert len(tags('walking'))==1 and call['n']>firstEnabled['n']
gs=[gesture(q)for q in downs]
assert [q['key']for q in gs]==['map','atlas']+['chartIn']*4+['atlas','ws-land','stick','call']
assert len(gs)==len(set(q['id']for q in touch))
assert all(g['clicked']==g['key']and g['key']==g['upTarget']==g['underRelease'] for i,g in enumerate(gs)if i!=1)
assert gs[1]['clicked']is None and gs[1]['key']==gs[1]['upTarget']=='atlas'
assert gs[8]['press']>=resting['n'] and gs[8]['up']<firstEnabled['n'] and gs[9]['press']>=available['n']
assert not [q for q in touch if q['n']>call['n']]
res['controls'].update(gestures=gs,lateTouches=0,callAvailableAt=firstEnabled['n'])
res['stepsBySegment']=[]
for k,sel in [('walk',walk),('to signal',signalRun),('turn west',turning),('to deck',lower),('deck',[q for q in move if q['stage']=='lift']),('upper',[q for q in move if q['stage']=='upper'])]:
 if not sel:continue
 deltas=[b['ms']-a['ms']for a,b in pairwise(sel)]
 res['stepsBySegment'].append(dict(name=k,**span(sel),deltaSteps=sel[-1]['n']-sel[0]['n'],medianSampleMs=median(deltas)if deltas else None,
  maxSampleMs=max(deltas)if deltas else None,activeMin=min(q['active']for q in sel),activeMax=max(q['active']for q in sel)))

deck=[v for v in move if v['stage']=='lift']
uprail=[v for v in move if v['stage']=='upper']
def mechanics(q):
 a=q['lift']
 return [a['phase'],a['side'],a['permit'],a['pins'],a['gate'],a['closed'],a['boltsClear'],a['clamped'],a['free'],a['custody'],a['owner']]
def checkpoint(q):
 m=q['lift']
 return {k:m[k]for k in ['phase','side','y','v','dy','owner','permit','align','gate','closed','pins','boltsClear','clamped','free','movingSteps','rider','movingWithPin','emptyGrant','brake','custody','ready','deckFit']}|dict(n=q['n'],s=q['car'][1],speed=q['car'][2],collider=q['body'])
if deck:
 a=deck[0];b=deck[-1]
 assert all(v['lift']['movingSteps']==0 for v in lower)
 assert a['lift']['y']==0 and a['lift']['movingSteps']==0
 assert all(stopped(v,seam)and locked(v,'west')and abs(v['travel']-a['travel'])<1.e-6 for v in deck)
 assert all(v['lift']['deckFit']and v['lift']['brake']=='brake'and v['lift']['owner']in(None,unit) for v in deck)
 assert all(abs(v['lift']['station']-seam)<1.e-5 for v in deck)
 assert all(v['lift']['phase'] in ('dock','securing','transfer','landing') for v in deck)
 held=[v for v in deck if v['lift']['phase']!='dock']
 assert all(q['lift']['owner']==unit and not q['lift']['permit']and q['lift']['custody']=='deck'and not q['lift']['ready']for q in held)
 rolling=[v for v in deck if abs(v['lift']['dy'])>1.e-9]
 for v in rolling:
  m=v['lift']
  assert m['phase'] in ('transfer','landing')and m['dy']>0 and m['v']>=0
  assert not any(m['gate'])and not any(m['pins'])and not m['permit']and not m['movingWithPin']
  assert all(m['closed'])and m['boltsClear']and m['clamped']and not m['free']
  assert abs(m['delta'])<.03 and m['owner']==unit
 d=dict(at=checkpoint(a),last=checkpoint(b),transportM=b['lift']['y']-a['lift']['y'],
       observedMotion=span(rolling),observedMovingSteps=b['lift']['movingSteps'],possibleFullTravelM=rise,
       transitions=[checkpoint(next(g))for _,g in groupby(deck,key=mechanics)],
       maxAbsVelocityMps=max(abs(v['lift']['v'])for v in deck),
       maxRailSpeedMps=max(abs(v['car'][2])for v in deck),
       maxHorizontalDriftM=max(dist(v['body'][::2],a['body'][::2])for v in deck),
       maxVerticalErrorM=max(abs((v['body'][1]-a['body'][1])-(v['lift']['y']-a['lift']['y']))for v in deck),
       emptyBodyVerticalM=b['body'][1]-a['body'][1],movingWithPins=b['lift']['movingWithPin'],
       anyMovingGatesOpen=sum(any(v['lift']['gate'])for v in rolling),
       anyMovingPermits=sum(v['lift']['permit']for v in rolling))
 assert d['maxHorizontalDriftM']<.025 and d['maxVerticalErrorM']<.001
 assert d['maxAbsVelocityMps']<=1.20001 and d['maxRailSpeedMps']==0
 activeRows=[q for q in rolling if q['lift']['phase']=='transfer']
 if activeRows:
  offsets={q['n']-q['lift']['movingSteps']for q in activeRows}
  assert len(offsets)==1
  start,=offsets
  assert start>=a['n']
  d['counterStepsInclusive']=[start+1,start+b['lift']['movingSteps']]
  assert d['counterStepsInclusive'][1]<=b['n']
 if uprail:
  assert abs(d['transportM']-rise)<1.e-5 and d['observedMovingSteps']==3019
  assert all(endpermit(v,'high')and locked(v,'west')for v in uprail)
  d['upperAuthority']=checkpoint(uprail[0])
  d['status']='PASS empty lift only, no passenger'
 else:
  d['status']='HOLD until upper release, no passenger'
 res['emptyLift']=d
else:res['emptyLift']=dict(status='NOT RUN')

gateEnter=next(v for v in lower if v['car'][1]>=nearPort)
assert gateEnter['car'][2]>0 and endpermit(gateEnter,'low')
assert gateEnter['lift']['align']==gateEnter['lift']['pins']==gateEnter['lift']['gate']==[True,False]
assert gateEnter['lift']['closed']==[False,True]and not gateEnter['lift']['deckFit']
assert gateEnter['lift']['owner']is None and gateEnter['lift']['custody']=='rail'
approachRail=segment(gateEnter,lower[-1])
assert all(endpermit(q,'low')and locked(q,'west')and not q['sw']['real']['occupied']for q in approachRail)
res['onApproachToLift']=dict(thresholdM=nearPort,firstObservedInside=checkpoint(gateEnter),
 firstObservedSlower=next((concise(q)for q in approachRail if q['car'][2]<gateEnter['car'][2]-.01),None),
 lastRail=checkpoint(approachRail[-1]))

assert deck and held and rolling and not uprail
assert res['onApproachToLift']['firstObservedSlower']['n']<a['n']
assert all(stopped(v,seam)and not v['lift']['permit']and v['lift']['owner']==unit for v in deck)
assert a['lift']['phase']=='securing'and a['lift']['pins']==[True,False] and not any(a['lift']['gate'])
assert not a['lift']['boltsClear']and not a['lift']['clamped']and not a['lift']['free']
clamp=next(q for q in deck if q['lift']['clamped'])
shut=next(q for q in deck if all(q['lift']['closed']))
bolts=next(q for q in deck if q['lift']['boltsClear'])
assert a['n']<=clamp['n']<=shut['n']<=bolts['n']<=rolling[0]['n']
assert all(q['lift']['clamped']and all(q['lift']['closed'])and not any(q['lift']['pins'])for q in segment(shut,b))
assert all(not any(q['lift']['gate'])and not q['lift']['free']for q in deck)
assert all(q['lift']['movingSteps']==0 and q['lift']['y']==0 for q in deck if q['n']<rolling[0]['n'])
assert d['counterStepsInclusive'][0]==2417 and d['counterStepsInclusive'][1]==b['n']
assert d['observedMovingSteps']<3019 and d['transportM']<rise
assert b['lift']['phase']=='transfer' and b['lift']['v']>0 and b['lift']['dy']>0
d['observedSequence']=dict(railBrakeAndDeckCustody=a['n'],chocksLocked=clamp['n'],bothDoorsClosed=shut['n'],
 boltsAllClear=bolts['n'],motionFirstSample=rolling[0]['n'],controlStepInferred=d['counterStepsInclusive'][0])
d['bodyRemainsEmpty']=all(q['lift']['empty']and q['lift']['emptyGrant']and q['lift']['rider']is False for q in deck)
assert d['bodyRemainsEmpty']

assert lease['exit']==2 and lease['result']=='HOLD / inspect high.jsonl'
assert event('hold')['reason']=='time limit before pickup'
assert event('hold')['n']==event('call-checkpoint')['n']
q=frame('call-checkpoint');assert q['ms']>=1250000
assert call['n']<q['n']and q['n']<=frames[-1]['n']and q['phase']=='walk'
closed=event('closed')
assert closed['closed']and closed['disconnected']and closed['expectedOnly']
assert not any(closed[k]for k in ['exportsMade','errors','navigations','filesChosen','downloads'])
assert rows[-1]==closed and rows[0]==event('start')
assert int(lease['elapsedS']*1000)>=closed['ms']
assert res['signalAndPoints']['clearedAfterOccupation']and res['originalCart']['observedWaitingDisplacementM']<.10
assert not clicked('board')and not clicked('stop-tide')and not clicked('passenger')
assert len(occupied)==67 and len(turning)==8
assert [v['n']for v in frames if not v['ground']]==[98]
assert abs(length(walk)-9.2528054)<.00001
assert lease['elapsedS']<1440
assert get('route.json')['release']['web']==source['web']
assert get('route.json')['release']['entryHash']==source['entryHash']
assert get('route.json')['source']==source['drySource']
assert sha(read('route.json'))=='54daf01142d14e17ff4a7706d942a455d3df7b6e050ac8e72c525defa187ac16'
assert sha(read('reference.json'))=='726536866d6a46752b2a9d7553dc7ff9a1c7e28ae2c6b0644802bef13c2a7e76'
res.update(wallS=lease['elapsedS'],softwareOnly=True,endedAt=event('hold'),
 observedFinal=checkpoint(frames[-1]),closed=closed,
 verified=dict(localL0andApproach='PASS, one initial map selection with landing transient',strictGrounded='FAIL',
     signalAndWestLock='PASS',emptyRecall='PASS to recorded checkpoint only',
     upperPickup='HOLD',coach='NOT RUN',coachToMinecartOnFoot='NOT RUN',bothVehiclesSamePage='HOLD',
     passengerBoard='NOT RUN',passengerLiftRoundTrip='NOT RUN',lowerExit='NOT RUN',walkingCollection='NOT RUN',
     dynamicClearance='NOT RUN',android='NOT RUN',windows='NOT RUN',hardwareFPS='NOT RUN'))
print(json.dumps(res,indent=1,ensure_ascii=False,allow_nan=False))
