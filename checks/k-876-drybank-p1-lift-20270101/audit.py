"""Replay checks for the captured P1 ride from the mine towards the loaded lift. No runtime dependency."""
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
def seat(v):
 return v['phase']=='ride'and v['busy']and v['driving']and not(v['cap']or v['axis']or v['attack']or v['stick']or v['board']or v['dialog'])and all(hit(v['keys'][k])for k in ['forward','back','exit'])
def docked(v):
 return v['service']==line and v['station']==berth and v['car'][2]==0 and abs(v['car'][1]-home)<=.04 and v['tide'][3:] in ([1,'brake','BRAKE',False,''],[-1,'brake','BERTH',False,''])and not v['block']
def platform(v):return docked(v)and rest(v)and v['board']and hit(v['keys']['board'])
def summary(v):return {k:v[k]for k in ('n','p','ground','phase','rev','car','out','hint')}
def brief(v):return {k:v[k]for k in ('ms','n','id','key','kind','car','phase','trusted')}
def states(a,k):return [x for x,_ in groupby(a,key=lambda q:q.get(k))]
def length(rows):return sum(xzgap(a,b)for a,b in pairwise(rows))
line='m02.ridge-tide';berth='m02.tide-ledge.b';home=1.8
source=get('identity.json')
assert source['desktop']=='c8a619c21827407fa3c4d51792795da5fc941d608651bffab60b87bb9d20f83b'
assert source['app']['web']=='bc7f199266391203cc86571ac11913f7cdd2c73a2b9fce0e4076f295886365a9'
assert source['app']['artCount']==70 and source['app']['appFiles']==120 and len(source['app']['add'])==4
assert source['stockChanges']==['src/perf-travel.ts']and source['p1Changes']==['src/core/manage.ts']
lease=get('lease.json')
assert lease['driver']==sha(read('transfer.mjs')) and lease['identity']==sha(read('identity.json'))
assert lease['started'] and lease['exclusive'] and lease['attempts']==1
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
assert event('launch')['web']==source['app']['web'] and event('launch')['source']==source['desktop'] and event('launch')['high']
opened=event('opened');ready=event('ready');closed=event('closed')
assert opened['fresh'] and opened['entry'] and opened['p1']and not opened['prior']and not opened['errorCount']
assert ready['ready']=='1' and ready['webgl2']and ready['q']==2 and not ready['adaptive']
assert ready['coarse']and ready['multi']>=1 and ready['res']==[800,400,800,400]
assert closed['closed']and closed['disconnected']and not closed['errors']
assert 'Chromium '+opened['version']==source['browser']
steps=[b['n']-a['n']for a,b in pairwise(frames)]
assert min(steps)>0 and max(steps)<=6
for r in frames:
 assert r['high'] and r['screen']==[800,400]and not r['unsafe'] and not r['block'] and r['hp']=='100%'
 assert r['buffers']==[True]*2 and r['closed']==[True]*6 and r['guard']==[7784,5,2]
 assert r['solver']==[r['n'],r['n'],0]and r['peers']==frames[0]['peers'] and r['car'][0]==line
 assert r['port']==[True,'m02.ridge-link.run.end','m02.ridge-link.saddle.limit']
assert all(r['trusted']and r['pointer']=='touch'and not r['off']for r in touch)
assert all(r['key']==r['under'] for r in touch if r['kind']in('pointerdown','click'))
assert not [r for r in touch if r['kind']=='pointercancel']
assert not keyboard
assert all(q['enabled']for q in tags('tap'))
assert event('layer')['layers']==5 and event('layer')['all']and event('layer')['blank']
assert len(event('layer')['controls'])==6 and all(not p[1] for p in event('layer')['controls'])
assert event('pick')['preview']=='传送至 L-2 · X -90.2 / Z -198.3'
meadow,low,stable=map(frame,['meadow','platform','stable'])
assert rest(meadow) and 'L0' in meadow['level']and dist(xz(meadow),[0,115])<.14
assert platform(low) and platform(stable)and xzgap(low,stable)<.10 and abs(stable['p'][1]+25.574)<.12
assert low['n']+12<=stable['n'] and all('L-2'in r['level']for r in segment(low,stable))
jumps=[(a['n'],b['n'])for a,b in pairwise(frames)if xzgap(a,b)>1]
assert len(jumps)==1
picked,=[e for e in touch if e['key']=='ws-land'and e['kind']=='click']
assert jumps[0][0]<=picked['n']<jumps[0][1]<=low['n']
result=dict(rawSha256=sha(raw),observations=len(frames),rows=len(rows),wallS=lease['elapsedS'],browser=source['browser'],backend='Linux SwiftShader, browser-native touch input only',offlineWeb=source['app']['web'],source=source['desktop'],fresh=opened['fresh'],mainFrameChanges=len(tags('navigation')),high=True,adaptive=False,renderSize=ready['res'][2:],filesSeen=closed['files'],closed=closed,firstStep=frames[0]['n'],lastStep=frames[-1]['n'],stepSpan=frames[-1]['n']-frames[0]['n'],maxObservedStepGap=max(steps),observedGuard=frames[0]['guard'],sealedPort=frames[0]['port'],buffers=frames[0]['buffers'],fallbackOrBypass=0,atlas=dict(spawn=summary(meadow),click=brief(picked),preview=event('pick')['preview'],arrival=summary(low),stable=summary(stable),mapJump=jumps[0]),otherTrains=frames[0]['peers'])


layout=ready['track']
origin,signal,reverseSignal,seam,rise,stops,center,nearPort,farPort=layout
assert abs(origin-home)<1e-5 and abs(signal-2.55)<1e-5 and abs(reverseSignal-14.25)<1e-5
assert abs(seam-36.083307586)<1e-6 and abs(rise-58.435194823)<1e-6 and nearPort<seam<farPort
assert stops[0][0]==berth and stops[0][1]==origin and len(stops)==5
assert source['stock']==get('source.json')['source'] and source['desktop']==get('source.json')['candidate']
assert get('source.json')['items']==876 and get('source.json')['sameShipmentFiles']==124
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
gestures=[gesture(e)for e in downs]
assert [e['key']for e in downs[:7]]==['map','L-2','chartIn','chartIn','atlas','ws-land','board']
assert [e['key']for e in touch if e['kind']=='click'][:7]==[e['key']for e in downs[:7]]
assert len([e for e in downs if e['key']=='map'])==len(clicked('map'))==1
assert len(gestures)==len(set(e['id']for e in touch))
assert len(clicked('board'))==1
bd=clicked('board')[0]
assert bd['phase']=='walk' and bd['cap'] and not bd['busy']and bd['station']==berth and at(bd,home)
assert hit(event('tap-board')) and event('tap-board')['text']=='上车'
sit,steady=map(frame,['sit','sit-steady'])
assert steady['n']>=sit['n']+12 and all(seat(v)and docked(v) and endpermit(v,'low') and locked(v,'main') for v in (sit,steady))
assert states(segment(low,sit),'phase')==['walk','board','ride']
assert all(at(q,home) for q in segment(low,steady))
assert all(not q['cap']and q['busy'] for q in segment(low,sit)if q['phase']=='board')
bodyId=steady['tide'][1];cartId='m02.ridge-tide.loaded'
on=[q for q in frames if q['phase']=='ride']
assert on and len(on)==len(segment(on[0],on[-1]))
for v in on:
 l=v['lift']
 assert v['tide'][:3]==[cartId,bodyId,True]and not v['tide'][6]and not v['tide'][7]
 assert v['service']==line and v['busy']and v['driving']and not v['cap']and v['rider']
 assert not v['board'] and not v['stick'] and not v['attack'] and not v['dialog']
 assert l['id']==cartId and l['ports']==[True,True]and v['ends']==[True,True]and l['movingWithPin']==0
 assert l['phase']not in ('fault','emergencyBrake')and not v['sw']['denied']
 assert abs(l['seam']-seam)<1e-6 and l['joint']==[nearPort,farPort]
 assert v['tide'][5]not in ('OBSTACLE','QUERY_FAULT','EMERGENCY')
 assert v['hp']=='100%' and not v['axis']
result.update(track=dict(home=origin,signal=signal,reverseSignal=reverseSignal,seam=seam,limits=[nearPort,farPort],riseM=rise,center=center,nextUpperStation=stops[1]),touch=dict(trusted=len(touch),gestures=gestures,unexpectedClicks=[g for g in gestures if g['clicked']and g['clicked']!=g['key']],keyboardEvents=len(keyboard)),boarding=dict(press=brief(bd),seated=summary(sit),settled=summary(steady),phases=states(segment(low,steady),'phase'),avatarCapsuleAfter=steady['cap'],stickAfter=steady['stick'],keys=list(steady['keys'])),occupancy=dict(line=line,unit=cartId,collider=bodyId,seatedSamples=len(on),fromStep=on[0]['n'],lastSeatedStep=on[-1]['n'],seatUngrounded=[r['n']for r in on if not r['ground']],otherClaims=0,blockers=0,deniedSwitchRequests=0))


def span(v):
 return dict(first=v[0]['n'],last=v[-1]['n'],observations=len(v),elapsedS=(v[-1]['ms']-v[0]['ms'])/1000.)
def direction(name,target,expectedKey,branch):
 a=frame('drive-'+name);b=frame('stop-'+name);c=frame('steady-'+name)
 g,=[g for g in gestures if g['key']==expectedKey and a['n']<=g['press']<=b['n']]
 assert g['key']==g['upTarget']==g['underRelease'] and g['clicked']in(None,expectedKey)
 assert b['n']<=g['up']<c['n'] and a['car'][2]==0 and at(b,target) and stopped(c,target) and seat(c)
 assert all(at(q,target)for q in segment(b,c))
 if tags('follow-'+name):
  record=event('follow-'+name)
  assert record['key']==g['key'] and 'pointermove'in g['events']
  assert g['pressedAt']==[record['from'][k]for k in('x','y')] and g['releasedAt']==[record['to'][k]for k in('x','y')]
 seg=segment(a,c)
 sign=1 if expectedKey=='forward'else -1
 assert all(locked(v,branch)and v['car'][2]*sign>=-1.e-7 for v in seg)
 assert all((y['car'][1]-x['car'][1])*sign>=-1.e-7 for x,y in pairwise(seg))
 assert all(endpermit(v,'low')for v in seg)
 assert all(not v['choices']for v in seg)
 moving=[v for v in seg if abs(v['car'][2])>0]
 assert moving and all(v['tide'][3]==sign for v in moving)
 rail=abs(c['car'][1]-a['car'][1])
 assert abs(rail-abs(c['travel']-a['travel']))<1.e-5
 reflow=[(v['n'],v['keys'][expectedKey]['x']) for v in seg]
 return dict(**span(seg),pressed=g['press'],up=g['up'],startS=a['car'][1],endS=c['car'][1],metres=rail,
   peakAbsMps=max(abs(v['car'][2])for v in seg),firstAtZero=b['n'],armAtZero=b['tide'][4],armSettled=c['tide'][4],
   speedSettled=c['car'][2],firstMoving=moving[0]['n'],lastMoving=moving[-1]['n'],minMaxKeyX=[min(x for _,x in reflow),max(x for _,x in reflow)],
   centreFollowed=bool(tags('follow-'+name)),end=summary(c))
def points(route):
 tap=event('tap-'+route);down,=clicked(route)
 assert hit(tap)and down['label']==tap['text'] and stopped(bystep[down['n']],signal)
 a=frame('tap-'+route);b=frame('selected-'+route);c=frame('lock-'+route)
 seg=segment(a,c)
 assert locked(b,route)and locked(c,route)and c['n']>=b['n']+12
 assert all(stopped(v,signal)and not v['sw']['real']['occupied']and not v['choices'] for v in seg)
 inMotion=[v for v in seg if v['sw']['real']['moving']]
 assert inMotion and all(not v['sw']['authorized'] and v['sw']['real']['locked'] is None and not v['sw']['real']['proved'] for v in inMotion)
 return dict(**span(seg),touch=brief(down),label=down['label'],pendingMovement=span(inMotion),atRestThroughout=True,firstProved=b['n'],final=c['sw'])
result['homeToSignal']=direction('signal-out',signal,'forward','main')
result['turnToLift']=points('west')
assert not [g for g in gestures if g['press']<=frame('lock-west')['n']and g['clicked']=='auto']
assert all(not v['choices']for v in segment(sit,frame('lock-west')))


# Compare touch geometry only. The isolated probe contributes no route steps.
def reflow(sourceRows):
 t=[q for q in sourceRows if q['tag']=='touch']
 f=[r for r in sourceRows if r['tag']=='frame']
 press=next(q for q in t if q['key']=='forward'and q['kind']=='pointerdown')
 gestures=[q for q in t if q['id']==press['id']]
 up,=[q for q in gestures if q['kind']=='pointerup']
 before=next(q for q in f if q['n']==press['n'])
 after=next(q for q in f if q['n']==up['n'])
 change=next(q for q in f if press['n']<q['n']<=up['n']and 'west'in q['keys'])
 assert at(after,signal)and press['key']==up['key']=='forward'and up['captured']
 rect=before['keys']['forward'];current=after['keys']['forward'];auto=after['keys']['auto']
 assert all(hit(q) for q in [rect,current,auto])
 assert (press['x'],press['y'])==(rect['x'],rect['y'])==(304,359)
 assert abs(press['x']-current['x'])>current['w']/2
 assert abs(press['x']-auto['x'])<auto['w']/2 and abs(press['y']-auto['y'])<auto['h']/2
 return dict(id=press['id'],held=press['n'],atReflow=change['n'],railAtReflow=change['car'][1],released=up['n'],initialX=rect['x'],finalButtonX=current['x'],manualStopX=auto['x'],releaseX=up['x'],releaseUnder=up['under'],clicked=[q['key']for q in gestures if q['kind']=='click'])
probeRaw=lzma.decompress(read('probe.jsonl.xz'))
assert sha(probeRaw)==get('probe.json')['sha256']=='98bbaf006824600baa09cf19f5547a25597078b5c2dc061dba7cbcf560fde3e7'
fixed=reflow(list(map(json.loads,probeRaw.splitlines())))
follow=reflow(rows)
assert fixed['releaseUnder']=='auto'and fixed['clicked']==['auto']and fixed['releaseX']==304
assert follow['releaseUnder']=='forward'and not follow['clicked']and follow['releaseX']==184
assert fixed['initialX']==follow['initialX'] and fixed['manualStopX']==follow['manualStopX']
result['separateInputObservation']=dict(fixedFingerProbeOnly=fixed,followButtonCurrentRun=follow,productChanged=False,menuVisibleAfterFirstRelease='NOT RUN',otherViewports='NOT RUN')


def inspectRail(first,last,route,drive):
 seg=segment(first,last)
 heading=1 if drive=='forward' else -1
 assert all(locked(q,route)and q['car'][2]*heading>=-1e-8 for q in seg)
 assert all((b['car'][1]-a['car'][1])*heading>=-1e-8 for a,b in pairwise(seg))
 assert all(endpermit(q,'low') for q in seg)
 assert all(not q['choices'] for q in seg)
 assert all(q['lift']['custody']=='rail' for q in seg)
 traversing=[q for q in seg if q['sw']['real']['occupied']]
 assert not [q for q in traversing if q['sw']['real']['moving']]
 return dict(**span(seg),arcM=abs(last['car'][1]-first['car'][1]),lastS=last['car'][1],lastSpeed=last['car'][2],
  occupied=span(traversing)if traversing else None,peakAbsMps=max(abs(q['car'][2])for q in seg),
  largestSampleStepM=max([abs(b['car'][1]-a['car'][1])for a,b in pairwise(seg)]or[0]),
  noSwitchMotionWhileOccupied=True,position=last['p'],phase=last['phase'],text=last['out'],lastControl=last['tide'][4])
def landed(v,side):
 l=v['lift']
 return (seat(v)and locked(v,'west')and stopped(v,seam)and endpermit(v,side)and l['brake']=='brake'
   and l['deckFit']and l['rider']and l['ready']and l['custody']=='rail'and hit(v['keys'].get('lift'))and v['keys']['lift']['text']=='启动升降机')
def dock(v):
 l=v['lift']
 return dict(n=v['n'],player=v['p'],collider=v['body'],level=v['level'],ground=v['ground'],railS=v['car'][1],railSpeed=v['car'][2],
    brake=v['tide'][4],hud=v['out'],button=v['keys'].get('lift'),**{k:l[k] for k in ['y','v','side','phase','align','gate','pins','permit','deckFit','rider','ready','custody','owner','movingSteps','movingWithPin']})
def segmentEnd(expected):
 return frame(expected) if tags(expected)else on[-1]
def deckReport():
 start=frame('drive-deck')
 end=segmentEnd('steady-deck')
 result['toDeck']=inspectRail(start,end,'west','forward')
 if not tags('steady-deck'):return
 result['signalToDeck']=direction('deck',seam,'forward','west')
 assert result['toDeck']['occupied']
 assert not any(v['lift']['ready'] for v in segment(start,end) if v['car'][1]<seam-1.e-5 or v['car'][2]!=0)
 if not tags('ready-low'):return
 onLow=frame('ready-low')
 assert landed(onLow,'low') and onLow['lift']['movingSteps']==0 and abs(onLow['lift']['station']-seam)<1e-5
 assert not any(q['lift']['permit']==False for q in segment(steady,onLow))
 assert abs(onLow['travel']-(seam-home))<1.e-5
 result['readyAtLow']=dock(onLow)
 result['totalRailToDeckM']=seam-home
deckReport()


def liftLeg(goal):
 label='request-'+goal
 if not tags(label):return dict(status='NOT RUN')
 heading=1 if goal=='high'else -1
 index=0 if heading>0 else 1
 a=frame(label);sourceSide='low'if heading>0 else 'high'
 assert landed(a,sourceSide)
 first=a['lift']['movingSteps']
 endpoint=segmentEnd('proved-'+goal)
 seg=segment(a,endpoint)
 d=dict(**span(seg),status='HOLD',fromDock=dock(a))
 buttons=clicked('lift')
 if len(buttons)<=index:return d
 press=buttons[index]
 assert a['n']<=press['n']<=endpoint['n']and landed(bystep[press['n']],sourceSide)and press['trusted'] and press['label']=='启动升降机'
 d['press']=brief(press)
 assert all(stopped(r,seam) and locked(r,'west') and abs(r['travel']-a['travel'])<1.e-6 for r in seg)
 assert all(r['lift']['deckFit'] and r['lift']['brake']=='brake'and r['lift']['rider']and r['lift']['owner']in (None,cartId) for r in seg)
 assert all(abs(r['lift']['station']-seam)<1.e-5 for r in seg)
 for x,y in pairwise(seg):
  lx,ly=x['lift'],y['lift']
  assert 0<=ly['movingSteps']-lx['movingSteps']<=y['n']-x['n']
  assert heading*(ly['y']-lx['y'])>=-1.e-7 and abs(ly['y']-lx['y'])<0.2
 lifted=[r for r in seg if r['lift']['phase']!='dock']
 active=[r for r in seg if r['lift']['phase']=='transfer' and abs(r['lift']['dy'])>1.e-9]
 movement=[r for r in seg if abs(r['lift']['dy'])>1.e-9]
 changes=[(r['n'],r['lift']['phase'],r['lift']['side'])for j,r in enumerate(seg)if not j or r['lift']['phase']!=seg[j-1]['lift']['phase']]
 d.update(phases=changes,endpoint=dock(endpoint),movingSamples=len(movement),verticalTravelM=endpoint['lift']['y']-a['lift']['y'],bodyDyM=endpoint['body'][1]-a['body'][1],riderDyM=endpoint['p'][1]-a['p'][1],movingSolves=endpoint['lift']['movingSteps']-first,peakAbsVerticalMps=max(abs(r['lift']['v'])for r in seg),maxRailSpeed=max(abs(r['car'][2])for r in seg))
 assert all(q['lift']['owner']==cartId and not q['lift']['permit']and not q['lift']['ready']and q['lift']['custody']=='deck'and 'lift'not in q['keys']for q in lifted)
 for q in movement:
  l=q['lift']
  assert l['phase'] in ('transfer','landing')and l['dy']*heading>0 and l['v']*heading>=0
  assert not any(l['gate'])and not any(l['pins'])and not l['permit'] and not l['movingWithPin']
  assert q['tide'][4]=='brake'and abs(l['delta'])<.03
 d.update(pinConflictCounter=endpoint['lift']['movingWithPin'],gateOpenSamplesInMotion=sum(any(r['lift']['gate'])for r in movement),inMotionRailPermits=sum(r['lift']['permit']for r in movement),maxRiderHorizontalDriftM=max(xzgap(a,r)for r in seg),maxBodyHorizontalDriftM=max(dist(r['body'][::2],a['body'][::2])for r in seg))
 assert d['maxBodyHorizontalDriftM']<.025 and d['maxRiderHorizontalDriftM']<.055
 d['maxBodyTrackingErrorM']=max(abs((r['body'][1]-a['body'][1])-(r['lift']['y']-a['lift']['y'])) for r in seg)
 d['maxPlayerTrackingErrorM']=max(abs((r['p'][1]-a['p'][1])-(r['lift']['y']-a['lift']['y'])) for r in seg)
 assert d['maxBodyTrackingErrorM']<.001 and d['maxPlayerTrackingErrorM']<.001
 d['groundFlagsMissing']=[q['n']for q in seg if not q['ground']]
 d['interlockTransitions']=[]
 stateBefore=None
 for q in seg:
  l=q['lift']
  state=[l['phase'],l['side'],l['permit'],l['pins'],l['gate'],l['custody'],l['owner']]
  if state!=stateBefore:
   d['interlockTransitions'].append(dict(n=q['n'],phase=l['phase'],side=l['side'],permit=l['permit'],pins=l['pins'],gateOpen=l['gate'],custody=l['custody'],owner=l['owner']))
   stateBefore=state
 if active:
  offsets={q['n']-(q['lift']['movingSteps']-first)for q in active}
  assert len(offsets)==1
  before,=offsets
  assert before>=press['n']
  d.update(motionSpanFromCounter=[before+1,before+d['movingSolves']],observedMotion=span(movement),
     firstMotionPosition=movement[0]['p'],lastMotionPosition=movement[-1]['p'],levels=states(seg,'level'))
 if not tags('verified-'+goal):return d
 assert tags('motion-'+goal)and tags('secure-'+goal)and tags('arrival-'+goal)
 assert [q[1]for q in changes]==['dock','securing','transfer','landing','dock']and active
 assert frame('secure-'+goal)['lift']['phase']=='securing'and frame('motion-'+goal)['lift']['phase']=='transfer'
 arrived=frame('arrival-'+goal)
 assert landed(arrived,goal)and all(landed(q,goal)for q in segment(arrived,endpoint))
 assert endpoint['n']-arrived['n']>=12 and event('verified-'+goal)['n']==endpoint['n']
 assert d['movingSolves']==event('verified-'+goal)['motionSteps']==3019
 assert all(abs(d[k]-heading*rise)<.001 for k in ('verticalTravelM','bodyDyM','riderDyM'))
 assert abs(d['verticalTravelM']-heading*rise)<1.e-5
 assert abs(d['verticalTravelM']-d['bodyDyM'])<.001 and abs(d['verticalTravelM']-d['riderDyM'])<.001
 assert d['motionSpanFromCounter'][1]<arrived['n']
 d.update(status='PASS',firstObservedPermit=arrived['n'],permitAfterLastMovingStep=arrived['n']-d['motionSpanFromCounter'][1])
 return d
result['ascent']=liftLeg('high')
result['descent']=liftLeg('low')


def checkBack():
 if not tags('drive-signal-back'):return
 assert result['ascent']['status']==result['descent']['status']=='PASS'
 start=frame('drive-signal-back')
 assert landed(start,'low')and start['lift']['movingSteps']==6038
 end=segmentEnd('steady-signal-back')
 result['offDeck']=inspectRail(start,end,'west','back')
 if not tags('steady-signal-back'):return
 result['deckToSignal']=direction('signal-back',signal,'back','west')
 proof=[q for q in segment(start,end)if q['reverse']]
 assert proof and not start['reverse']
 f=proof[0];z=f['reverse']
 assert abs(z['s']-reverseSignal)<1e-5 and z['v']==0 and z['brake']=='brake' and z['observations']==1
 assert all(q['reverse']==z for q in proof)
 assert locked(f,'west') and not f['sw']['real']['occupied']
 result['reverseApproval']=dict(observedAt=f['n'],exactPointObserved=any(at(q,reverseSignal) for q in segment(start,end)),controllerRecord=z,atFirstObservation=summary(f))
 if not tags('lock-main'):return
 result['turnToMain']=points('main')
 if not tags('target'):return
 target=frame('target')
 auto,=clicked('auto');choice,=clicked(berth)
 assert auto['n']<choice['n']<=target['n'] and choice['label']=='潮汐廊站'
 assert berth in bystep[choice['n']]['choices']and not target['choices']and target['keys']['auto']['text']=='取消手动停靠'
 assert locked(target,'main') and stopped(target,signal)
 result['target']=dict(open=brief(auto),destination=brief(choice),selection=summary(target))
 if not tags('steady-berth'):return
 result['headingHome']=direction('berth',home,'back','main')
 stop=frame('steady-berth')
 assert seat(stop)and docked(stop)and locked(stop,'main') and stopped(stop,home) and endpermit(stop,'low')
 assert stop['tide'][3]==-1 and abs(stop['travel']-steady['travel'])<1.e-5
 assert all(r['car']==stop['car']for r in frames if r['n']>=stop['n'])
 railM=sum(result[k]['metres']for k in('homeToSignal','signalToDeck','deckToSignal','headingHome'))
 assert abs(railM-2*(seam-home))<1.e-5
 result['railOutBackM']=railM
 result['berth']=dict(stop=summary(stop),lift=dock(stop),signedTravelNetM=stop['travel']-steady['travel'],berthErrorM=abs(stop['car'][1]-home))
 if not tags('stand'):return
 exitClick,=clicked('exit');out=frame('out');stand=frame('stand')
 assert stop['n']<=exitClick['n']<out['n']<stand['n']and at(exitClick,home)and exitClick['station']==berth
 assert exitClick['trusted']and exitClick['busy']and not exitClick['cap']and exitClick['phase']=='ride'
 assert states(segment(stop,stand),'phase')==['ride','exit','walk']
 assert platform(out)and platform(stand)and stand['rev']==sit['rev']+1 and stand['n']>=out['n']+18
 assert stand['release']==[berth,True]and abs(stand['p'][1]+25.574)<.12 and dist(xz(stand),[-90.02,-198.24])<.12
 assert all(v['tide'][1]==bodyId and v['tide'][2]and not v['tide'][6]and not v['tide'][7]for v in segment(out,stand))
 result['off']=dict(exit=brief(exitClick),stationaryRelease=summary(out),stable=summary(stand),canReboard=stand['board'],capsule=stand['release'],stick=stand['stick'],attack=stand['attack'],cachedLiftRider=stand['rider'],active=stand['busy'])
 if not tags('walk-done'):return
 done=frame('walk-done');walk=segment(stand,done)
 stick,=[g for g in gestures if g['key']=='stick']
 assert stand['n']<=stick['press']<=stick['up']<done['n']and 'pointermove'in stick['events']
 assert all(foot(r)and 'L-2'in r['level']for r in walk)
 assert any(v['axis'] for v in walk) and rest(done)and not done['board']and not done['service']
 assert stand['p'][0]-done['p'][0]>1.45 and all(q['car'][2]==0 for q in walk)
 result['walk']=dict(**span(walk),stick=stick,grounded=sum(bool(q['ground']) for q in walk),ungroundedSteps=[r['n']for r in walk if not r['ground']],samplePathXZ=length(walk),netXZ=xzgap(stand,done),end=summary(done),railControl=done['service'],capsule=done['cap'],stickAtRest=done['stick'],canReboard=done['board'])
checkBack()


assert lease['exit'] in (0,2) and (lease['exit']==0)==bool(tags('complete')) and bool(tags('complete'))!=bool(tags('hold'))
assert closed and closed['ms']>=frames[-1]['ms']
assert not result['touch']['unexpectedClicks']
assert all(g['upTarget']==g['key']for g in gestures)
assert all(g['key']==g['underRelease']for g in gestures if g['key'] in('forward','back','west','main','lift','exit','board'))
assert all(a['n']<=b['n'] for a,b in pairwise(touch))
assert all(r['rev']==sit['rev']and not r['release'] for r in on)
both=all(result[k]['status']=='PASS' for k in ('ascent','descent'))
if both:
 assert len(clicked('lift'))==2
 result['loadedReturn']=dict(absoluteRiseFallM=sum(abs(result[k]['verticalTravelM'])for k in ('ascent','descent')),netY=sum(result[k]['verticalTravelM']for k in ('ascent','descent')),movingSteps=sum(result[k]['movingSolves'] for k in ('ascent','descent')))
 assert result['loadedReturn']['movingSteps']==6038 and abs(result['loadedReturn']['netY'])<1e-6
if tags('complete'):
 assert event('complete')['clicks']==1 and 'walk'in result and both
 assert lease['exit']==0 and not tags('hold')
 assert [g['key']for g in gestures]==['map','L-2','chartIn','chartIn','atlas','ws-land','board','forward','west','forward','lift','lift','back','main','auto',berth,'back','exit','stick']
 assert len([e for e in touch if e['kind']=='click'and e['key']=='exit'])==1
 assert states(frames,'phase')==['walk','board','ride','exit','walk']
else:
 assert tags('hold') and lease['exit']==2
 result['hold']=event('hold')
if tags('budget'):
 b=event('budget')
 result['timeBudget']=dict(upRequestToStableMs=b['upMs'],remainingMs=b['remaining'],lowRailToDockMs=b['driveMs'],minimumMsToTryDescent=max(90000,.86*b['upMs']),softWindowMs=1570000)
 assert b['remaining']==1570000-b['ms'] and abs(event('verified-high')['elapsed']-b['upMs'])<=10
 if result['descent']['status']=='NOT RUN':
  assert len(clicked('lift'))==1 and b['remaining']<max(90000,.86*b['upMs'])
  assert result['ascent']['status']=='PASS' and landed(frames[-1],'high') and not clicked('exit')
  assert not tags('request-low')and not tags('complete') and not tags('drive-signal-back')
position=frames[-1]
result['end']=summary(position)
result['observedSimSecondsAt60Hz']=result['stepSpan']/60
result['ground']=dict(totalSamples=len(frames),ungrounded=[r['n']for r in frames if not r['ground']],postMapSamples=len(segment(low,position)),strictGroundEverySolve='NOT RUN. Display observations do not resolve each solver tick')
result['quality']=dict(webGL2=ready['webgl2'],index=ready['q'],adaptive=ready['adaptive'],framebuffer=ready['res'][2:],healthAll='100%')
files=get('postflight.json')
assert files['unchangedStock']==120 and files['unchangedAdd']==4 and files['manifest']==source['app']['verify']
assert files['archives']==[source['app']['archive'],source['p1']]
result['sourceAndRuntime']=files
result['verified']=dict(lowBoarding='PASS',stoppedAtSignal='PASS',switch='PASS',readyAtLow='PASS'if 'readyAtLow'in result else 'HOLD',loadedUp=result['ascent']['status'],loadedDown=result['descent']['status'],loadedRoundTrip='PASS'if both else 'HOLD',backToStation='PASS'if 'berth'in result else ('HOLD'if tags('drive-signal-back')else 'NOT RUN'),safeExit='PASS'if 'off'in result else ('HOLD'if tags('tap-exit')else 'NOT RUN'),footControl='PASS'if 'walk'in result else ('HOLD'if tags('foot-control')else 'NOT RUN'))
result['milestones']=[dict(tag=r['tag'],n=r['n'],ms=r['ms'])for r in rows if 'n'in r and r['tag']not in('frame','touch','checkpoint')]
result['coverageLimits']=['No samples are imported from the separate probe or the CPU reference.',
 'Display samples are separated by up to six solver ticks. movingSteps and movingWithPin are controller counters.',
 'Gate-open and berth-lock feedback are logged. No independent closed-sensor, chock or full-volume clearance trace.',
 'No upper passenger station arrival or summons, through itinerary, journal, Windows hardware, Android or device FPS test.']
print(json.dumps(result,ensure_ascii=False,indent=1))
