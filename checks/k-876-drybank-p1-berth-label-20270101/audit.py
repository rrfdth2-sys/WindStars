"""Replay the captured berth changes and edge holds only. No runtime dependency.
The original strict grounding failure remains in the sibling evidence. The global sample gap is reported separately.
"""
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
assert lease['driver']==sha(read('signal.mjs')) and lease['identity']==sha(read('identity.json'))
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
build=get('build.json'); expected=get('source.json')
assert build['before']==source['app']['web']and build['priorSource']==source['desktop']and build['identity']==sha(read('identity.json'))
assert build['after']==event('launch')['web']==lease['candidate'] and build['candidateSource']==event('launch')['source']==expected['after']
assert expected['before']==source['desktop']==event('launch')['p1']and event('launch')['high']
assert expected['onlyChanged']=='src/style.css'and expected['unchanged']==875 and expected['reverse']
assert sha(read('p1-driving.patch'))==expected['patch']and sha(read('p1-driving.css'))==expected['append']
assert build['changed']=='assets/index-7VF0IE2q.css' and build['jsChanges']==0 and build['unchanged']==100 and build['artCount']==70
assert build['art']==source['app']['art']
opened=event('opened');ready=event('ready');closed=event('closed')
assert opened['labelServed']and opened['fresh'] and opened['entry'] and opened['p1']and not opened['prior']and not opened['errorCount']
assert ready['ready']=='1' and ready['webgl2']and ready['q']==2 and not ready['adaptive']
assert ready['coarse']and ready['multi']>=1 and ready['res']==[800,400,800,400]
assert closed['closed']and closed['disconnected']and not closed['errors']
assert 'Chromium '+opened['version']==source['browser']
steps=[b['n']-a['n']for a,b in pairwise(frames)]
assert min(steps)>0
gaps=[[a['n'],b['n']]for a,b in pairwise(frames) if b['n']-a['n']>6]
if '--strict-sampling' in sys.argv:
 assert max(steps)<=6,'more than six steps between displayed samples: '+str(gaps)
older=get('previous.json')
assert older['web']==build['row'] and older['source']==expected['row'] and older['strictEveryDisplaySample']=='FAIL'
assert older['sha256']=='f544e03224e32838de7d75c0bbefa121674f44b3dcfcf38201b2897e7fc84dd3'
assert expected['bothPaths']and sha(read('berth-label.patch'))==expected['increment']and sha(read('berth-label.css'))==expected['label']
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
assert all(gap==list(jumps[0])for gap in gaps)
assert max(b['n']-a['n']for a,b in pairwise(segment(low,frames[-1])))<=6
result=dict(rawSha256=sha(raw),observations=len(frames),rows=len(rows),wallS=lease['elapsedS'],browser=source['browser'],backend='Linux SwiftShader, browser-native touch input only',offlineWeb=build['after'],source=build['candidateSource'],p1=build['before'],fresh=opened['fresh'],mainFrameChanges=len(tags('navigation')),high=True,adaptive=False,renderSize=ready['res'][2:],filesSeen=closed['files'],closed=closed,firstStep=frames[0]['n'],lastStep=frames[-1]['n'],stepSpan=frames[-1]['n']-frames[0]['n'],maxObservedStepGap=max(steps),observedGuard=frames[0]['guard'],sealedPort=frames[0]['port'],buffers=frames[0]['buffers'],fallbackOrBypass=0,atlas=dict(spawn=summary(meadow),click=brief(picked),preview=event('pick')['preview'],arrival=summary(low),stable=summary(stable),mapJump=jumps[0]),otherTrains=frames[0]['peers'])


layout=ready['track']
origin,signal,reverseSignal,seam,rise,stops,center,nearPort,farPort=layout
assert abs(origin-home)<1e-5 and abs(signal-2.55)<1e-5 and abs(reverseSignal-14.25)<1e-5
assert abs(seam-36.083307586)<1e-6 and abs(rise-58.435194823)<1e-6 and nearPort<seam<farPort
assert stops[0][0]==berth and stops[0][1]==origin and len(stops)==5
assert expected['sourceFiles']==876 and expected['stock']+expected['p1Add']==124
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
 assert endpermit(v,'low')and l['movingSteps']==0 and not l['owner']and not l['ready'] and not v['sw']['real']['occupied']
 assert home-.0001<=v['car'][1]<=signal+.0001 and v['rev']==sit['rev']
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
 assert g['pressedAt']==g['releasedAt'] and 'pointermove' not in g['events']
 assert 'pointercancel'not in g['events']and g['events'].count('pointerup')==1
 assert all(r['trusted']and r['under']==expectedKey and r['key']==expectedKey for r in touch if r['id']==g['id'])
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
   fixedFinger=g['pressedAt'],end=summary(c))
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


def xy(k):return [k['x'],k['y']]
def pointsAt(f):return {k:xy(v) for k,v in f['keys'].items()}
def nearKeys(f):
 keys=f['keys']
 assert all(hit(keys[k])for k in ('forward','back','auto','exit'))and hit(f['gear'])
 assert all(0<=key['x']<=800 and 0<=key['y']<=400 for key in keys.values())
 assert all(f['gear']['y']+f['gear']['h']/2<k['y']-k['h']/2 for k in keys.values())
 if 'west'in keys:
  assert 'main'in keys
  assert all(keys[k]['hit']for k in ('west','main'))
  assert max(keys[k]['y']+keys[k]['h']/2 for k in ('west','main'))<min(keys[k]['y']-keys[k]['h']/2 for k in ('forward','back','auto','exit'))
  assert all(keys[k]['disabled']==(f['car'][2]!=0 or abs(f['car'][1]-signal)>.05)for k in ('west','main'))
def forwardCheck():
 old=older
 assert old['backCenterMovePx']==15 and old['clicked']=='back'
 a=frame('drive-signal-out');b=frame('unmoved-finger')
 path=segment(a,b);sw=next(v for v in path if 'west'in v['keys'])
 coordinates=pointsAt(a)
 assert coordinates=={k:xy(sit['keys'][k]) for k in ('forward','back','auto','exit')}
 assert abs(sw['car'][1]-signal)<=.36 and sw['car'][1]<signal and sw['car'][2]>0
 for v in path:
  assert v['phase']=='ride' and v['ground']and not v['pickerOpen'] and not v['choices']
  assert all(pointsAt(v)[k]==p for k,p in coordinates.items())
  nearKeys(v)
 assert all(sw['keys'][k]['disabled']and hit(b['keys'][k]) for k in('main','west'))
 held,=[g for g in gestures if g['key']=='forward']
 assert held['pressedAt']==held['releasedAt']==[a['keys']['forward']['R'],coordinates['forward'][1]]
 assert held['press']<sw['n']<held['up']<b['n']
 assert held['clicked']=='forward' and held['underRelease']=='forward'
 assert not [e for e in touch if held['press']<=e['n']<=held['up']and e['key']!='forward']
 confirmed=[q for q in path if held['up']<q['n']<=b['n']]
 assert len(confirmed)>=4 and all(stopped(q,signal)for q in confirmed)
 assert all(not q['pickerOpen'] and q['choices']==[] for q in confirmed)
 result['earlierWeb']=old
 result['homeToSignal']=direction('signal-out',signal,'forward','main')
 result['fixedContact']=dict(before=coordinates,after=pointsAt(b),firstBranchStep=sw['n'],firstBranchS=sw['car'][1],changeWhileDisabled=pointsAt(sw),finger=held,noSelectorOpenAfterUp=span(confirmed),gear=b['gear'],peakButtonOffsetPx=0,expectedBranchKeysEnabled=True)
if tags('unmoved-finger'):forwardCheck()


def manualCheck():
 if not tags('picker-cancel'):return
 before=frame('unmoved-finger');openedFrame=frame('picker-open');dismissed=frame('picker-cancel')
 first,second=clicked('auto')[:2]
 assert first['id']!=second['id']and first['n']>before['n']and openedFrame['n']<=second['n']<dismissed['n']
 unrequested=[v for v in on if result['fixedContact']['finger']['up']<v['n']<=first['n']]
 assert all(not v['pickerOpen']and not v['choices']and stopped(v,signal)for v in unrequested)
 assert all(hit(q['keys']['auto'])and stopped(q,signal)and locked(q,'main')and q['ground']for q in segment(before,dismissed))
 assert all(q['pickerOpen']and berth in q['choices']for q in segment(openedFrame,bystep[second['n']]))
 assert not dismissed['pickerOpen']and not dismissed['choices']
 result['manual']=dict(noMenuBeforeFirstFreshClick=span(unrequested),first=brief(first),picker=openedFrame['n'],visible=openedFrame['choices'],cancel=brief(second),dismissed=dismissed['n'])
manualCheck()
for branch in ('west','main'):
 if tags('lock-'+branch):result['route-'+branch]=points(branch)
if tags('settings-back'):
 gearClick,=clicked('settings');closeClick,=clicked('close')
 gear=event('settings-open');after=frame('settings-back')
 assert gearClick['ms']<=gear['ms']<=closeClick['ms']<=after['ms']
 assert gear['open']and gear['quality']==2 and not gear['adaptive']and not after['dialog']
 assert hit(bystep[gearClick['n']]['gear'])and hit(after['gear'])
 assert all(stopped(v,signal) and locked(v,'main') and not v['pickerOpen'] for v in segment(frame('lock-main'),after))
 result['settings']=dict(click=brief(gearClick),open=gear,dismiss=brief(closeClick),resumed=after['n'],geometry=after['gear'])
if tags('target'):
 third=clicked('auto')[2];choice,again=clicked(berth)
 target=frame('target');r=frame('picker-reopen')
 assert r['pickerOpen'] and berth in r['choices']and third['n']<=r['n']<=choice['n']<target['n']
 assert choice['label']=='潮汐廊站' and not target['pickerOpen']and not target['choices']
 assert target['keys']['auto']['text']=='取消手动停靠' and locked(target,'main')and stopped(target,signal)
 cancel,fresh=clicked('auto')[3:]
 abort=frame('active-cancel');second=frame('confirm-again');reconfirmed=frame('reconfirmed')
 assert target['n']<=cancel['n']<abort['n']<=fresh['n']<second['n']<=again['n']<reconfirmed['n']
 assert cancel['label']=='取消手动停靠' and fresh['label']=='手动停靠'and again['label']=='潮汐廊站'
 assert not abort['pickerOpen'] and not abort['choices'] and abort['keys']['auto']['text']=='手动停靠'
 assert second['pickerOpen'] and berth in second['choices'] and reconfirmed['keys']['auto']['text']=='取消手动停靠'
 assert not reconfirmed['pickerOpen']and not reconfirmed['choices']
 assert all(locked(q,'main')and stopped(q,signal) for q in segment(r,reconfirmed))
 result['returnTarget']=dict(reopen=brief(third),choose=brief(choice),confirmed=summary(target),cancel=brief(cancel),cancelledAt=summary(abort),
    fresh=brief(fresh),reselected=brief(again),reconfirmed=summary(reconfirmed))


if tags('steady-berth'):
 stop=frame('steady-berth');begin=frame('drive-berth');walkback=segment(begin,stop)
 assert stopped(stop,home) and docked(stop) and locked(stop,'main')and endpermit(stop,'low')
 assert stop['tide'][3]==-1 and abs(stop['travel']-steady['travel'])<1e-5
 assert all(r['car']==stop['car'] for r in frames if r['n']>=stop['n'])
 result['back']=direction('berth',home,'back','main')
 assert abs(result['back']['metres']-.75)<1e-5
 for q in walkback:nearKeys(q)
 hide=next(q for q in walkback if 'west'not in q['keys'])
 before=walkback[walkback.index(hide)-1]
 assert 'west'in before['keys'] and 'main'in before['keys']
 assert all(xy(before['keys'][k])==xy(hide['keys'][k]) for k in ('forward','back','exit','auto'))
 assert result['back']['pressed']<hide['n']<result['back']['up']
 assert not stop['pickerOpen']and not stop['choices']and abs(stop['car'][1]-home)<.04 and '已到站' in stop['out']
 result['returnHide']=dict(lastVisible=before['n'],lastS=before['car'][1],firstHidden=hide['n'],hiddenS=hide['car'][1],priorPoints=pointsAt(before),nextPoints=pointsAt(hide),atBerth=pointsAt(stop))
if tags('stand'):
 exitClick,=clicked('exit');out=frame('out');stand=frame('stand')
 assert stop['n']<=exitClick['n']<out['n']<stand['n'] and at(exitClick,home)and exitClick['station']==berth and exitClick['busy']and not exitClick['cap']
 assert states(segment(stop,stand),'phase')==['ride','exit','walk']
 assert platform(out) and platform(stand) and stand['rev']==sit['rev']+1 and stand['n']>=out['n']+18
 assert stand['release']==[berth,True] and abs(stand['p'][1]+25.574)<.12 and dist(xz(stand),[-90.02,-198.24])<.12
 assert all(v['tide'][1]==bodyId and v['tide'][2]and not v['tide'][6]and not v['tide'][7]for v in segment(out,stand))
 result['exit']=dict(click=brief(exitClick),released=summary(out),stable=summary(stand),canReboard=stand['board'],capsuleEnabled=stand['cap'],stick=stand['stick'],attack=stand['attack'])


assert lease['exit']in (0,2) and not tags('navigation') and not tags('runtime')
assert all(g['pressedAt']==g['releasedAt'] and g['upTarget']==g['underRelease']==g['key']for g in gestures)
assert all(t['under']==t['key']and t['kind']not in('pointermove','pointercancel')for t in touch)
assert all(not g['clicked']or g['clicked']==g['key'] for g in gestures)
assert not result['touch']['unexpectedClicks'] and not tags('key')
assert all(q['ground']for q in segment(low,frames[-1]))
assert len(tags('hold'))+len(tags('complete'))==1 and (lease['exit']==0)==bool(tags('complete'))
if tags('complete'):
 expectedKeys=['map','L-2','chartIn','chartIn','atlas','ws-land','board','forward','auto','auto','west','main','settings','close','auto',berth,'auto','auto',berth,'back','exit']
 assert [g['key']for g in gestures]==expectedKeys==[t['key']for t in touch if t['kind']=='click']
 assert all(k in result for k in ('fixedContact','manual','route-west','route-main','settings','returnTarget','back','returnHide','exit'))
 assert event('complete')['clicks']==1 and stand['n']==event('complete')['n']
 assert states(frames,'phase')==['walk','board','ride','exit','walk']
 assert all(stopped(q,signal)for q in segment(frame('unmoved-finger'),frame('drive-berth')))
 assert all(g['events']==['pointerdown','gotpointercapture','pointerup','lostpointercapture','click'] for g in gestures)
 # The label can change while the user's finger is still down. Keep all four controls stable.
 assert result['manual']['noMenuBeforeFirstFreshClick']['observations']>=4
 assert xy(hide['keys']['back'])==xy(before['keys']['back'])==xy(stop['keys']['back'])
 assert hide['keys']['auto']['text']=='取消手动停靠' and stop['keys']['auto']['text']=='手动停靠'
 assert result['back']['fixedFinger']==[begin['keys']['back']['L'],begin['keys']['back']['y']]
 assert pointsAt(sit)==pointsAt(stop)
 def principal(q):
  return {k:xy(q['keys'][k])+[q['keys'][k]['w'],q['keys'][k]['h']] for k in ('forward','back','auto','exit')}
 def sizes(q):
  return {k:[q['keys'][k][part]for part in ('left','top','w','h')]for k in ('forward','back','auto','exit')}
 def metric(q):
  a=q['keys']['auto']
  return dict(n=q['n'],s=q['car'][1],speed=q['car'][2],label=a['text'],w=a['w'],font=a['font'],glyph=a['textBox'],boxes=sizes(q))
 def edge(key,side,e):
  k=bystep[e['n']]['keys'][key]
  assert e['x']==k[side] and e['y']==k['y'] and e['key']==e['under']==key
  inside=(e['x']-k['left']) if side=='L'else k['left']+k['w']-e['x']
  assert 2<=inside<3
  return dict(n=e['n'],id=e['id'],kind=e['kind'],key=key,side=side,x=e['x'],y=e['y'],insetPx=inside)
 assert all(principal(q)==principal(sit) for q in on)
 for q in on:
  nearKeys(q)
  for k in ('forward','back','auto','exit'):
   b=q['keys'][k]
   assert b['w']>=46 and b['h']>=44 and all(b['edges'])
   assert b['left']>=0 and b['top']>=0 and b['left']+b['w']<=800 and b['top']+b['h']<=400
  a=q['keys']['auto'];x,y,w,h=a['textBox']
  assert a['w']==112 and a['h']==44 and a['font']=='15px' and a['vis']=='visible' and a['opacity']=='1'
  assert a['lineCount']==1 and a['scroll']==a['client'] and x>0 and y>0 and x+w<a['w'] and y+h<a['h']
  assert q['keys']['forward']['left']+q['keys']['forward']['w']<q['keys']['back']['left']
  assert q['keys']['back']['left']+q['keys']['back']['w']<a['left']<a['left']+a['w']<q['keys']['exit']['left']
 assert [s for s,_ in groupby(q['keys']['auto']['text'] for q in on)]==['手动停靠','取消手动停靠','手动停靠','取消手动停靠','手动停靠']
 transitions=[]
 for q,v in pairwise(on):
  if q['keys']['auto']['text']!=v['keys']['auto']['text']:
   assert sizes(q)==sizes(v)
   transitions.append(dict(before=metric(q),after=metric(v)))
 assert len(transitions)==4
 final=transitions[-1]
 g,=[g for g in gestures if g['key']=='back']
 assert g['press']<hide['n']<=final['before']['n']<final['after']['n']<=g['up']
 assert g['clicked']=='back'and g['underRelease']=='back'
 assert final['before']['speed']<0 and final['after']['speed']==0 and abs(final['after']['s']-home)<1.e-5
 assert all(stopped(v,home)and not v['choices'] and not v['pickerOpen']for v in segment(bystep[final['after']['n']],bystep[exitClick['n']]))
 edges=[]
 for key,side in [('forward','R'),('back','L')]:
  active=[e for e in touch if e['key']==key]
  assert [e['kind'] for e in active]==['pointerdown','gotpointercapture','pointerup','lostpointercapture','click']
  for e in active:
   if e['kind']in('pointerdown','pointerup','click'):edges.append(edge(key,side,e))
 selectors=clicked('auto')
 assert len(selectors)==5
 edges+=[edge('auto',side,e)for side,e in zip('LRLRL',selectors)]
 result['edges']=dict(samples=len(on),driver=edges,centres=principal(sit),labelChanges=transitions,peakCenterMovePx=0,
  afterReleaseSamples=len([q for q in on if g['up']<q['n']<exitClick['n']]),noWrongClicks=True,underRelease=g['underRelease'])
 # Display observations can miss the brief initial map drop. A previous real counterexample is retained.
 misses=[q for q in frames if not q['ground']]
 assert all(picked['n']<q['n']<low['n'] for q in misses)
 assert older['landing'][0]['ground']==False and older['landing'][1]['ground']==True
 oldHeight=older['landing'][0]['p'][1]-older['landing'][1]['p'][1]
 assert abs(oldHeight-.07317352294921875)<1.e-8 and dist(older['landing'][1]['p'],stable['p'])<.0001
 result['landingBoundary']=dict(previousStrict='FAIL',previousHeightM=oldHeight,previous=older['landing'],initialTouch=picked['n'],
  mapInterval=list(jumps[0]),unseenSteps=list(range(jumps[0][0]+1,jumps[0][1])),
  strictEverySolverTick='NOT RUN',resolved='HOLD',currentOffGroundSamples=[summary(q)for q in misses],
  postMap=summary(low),allFromStationToEnd=all(q['ground']for q in segment(low,frames[-1])),stationSamples=len(segment(low,frames[-1])),
  maxStepGapStationToEnd=max(b['n']-a['n']for a,b in pairwise(segment(low,frames[-1]))),globalSixStepSampling='FAIL' if gaps else 'PASS',globalSamplingExceptions=gaps)
 if '--require-all-grounded'in sys.argv:
  assert all(q['ground'] for q in older['landing'])and all(q['ground']for q in frames),'previous 7617ec1 off-ground observation at step 98 remains unresolved'
 assert abs(result['back']['metres']+result['homeToSignal']['metres']-1.5)<1.e-5
 result['totalRailM']=result['back']['metres']+result['homeToSignal']['metres']
 result['status']='PASS for berth-label and edge contact only'
else:
 assert lease['exit']==2
 result['status']='HOLD';result['hold']=event('hold')
result['panels']=dict(trustedEvents=len(touch),contacts=len(gestures),holdMovementEvents=0,unexpectedClicks=0,gestureIds=[g['id']for g in gestures])
result['guard']=dict(groundMisses=[r['n']for r in frames if not r['ground']],health='100%',guard=frames[-1]['guard'],railMin=min(r['car'][1]for r in frames),railMax=max(r['car'][1]for r in frames),buffers=frames[-1]['buffers'],port=frames[-1]['port'],inactiveReceiver=all(all(q['closed'])for q in frames))
result['end']=summary(frames[-1])
result['milestones']=[dict(n=t['n'],ms=t['ms'],tag=t['tag'])for t in rows if 'n'in t and t['tag']not in('frame','touch','checkpoint')]
result['notRun']=['Actual game at other resolutions','Concurrent two-finger or pointercancel in running game','Lift or rail beyond low signal','Controller physics at every substep','Android, Windows, hardware performance']
print(json.dumps(result,ensure_ascii=False,indent=1))
