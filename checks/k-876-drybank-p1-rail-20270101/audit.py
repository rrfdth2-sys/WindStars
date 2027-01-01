"""Replay checks for the captured P1 short mine trip and the subsequent walk. No runtime dependency."""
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
assert lease['driver']==sha(read('rail.mjs')) and lease['identity']==sha(read('identity.json'))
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
assert all(r['trusted']and r['pointer']=='touch'and not r['off']and r['under']==r['key']for r in touch)
assert all(k['trusted']and not k['repeat']for k in keyboard)
assert all(q['enabled']for q in tags('tap'))
assert event('layer')['layers']==5 and event('layer')['all']and event('layer')['blank']
assert len(event('layer')['controls'])==6 and all(not p[1] for p in event('layer')['controls'])
assert event('pick')['preview']=='传送至 L-2 · X -90.2 / Z -198.3'
meadow,low,stable=map(frame,['meadow','platform','stable'])
assert rest(meadow) and 'L0' in meadow['level']and dist(xz(meadow),[0,115])<.14
assert platform(low) and platform(stable)and xzgap(low,stable)<.10 and abs(stable['p'][1]+25.574)<.12
assert low['n']+12<=stable['n'] and all('L-2'in r['level']for r in frames if r['n']>=low['n'])
jumps=[(a['n'],b['n'])for a,b in pairwise(frames)if xzgap(a,b)>1]
assert len(jumps)==1
picked,=[e for e in touch if e['key']=='ws-land'and e['kind']=='click']
assert jumps[0][0]<=picked['n']<jumps[0][1]<=low['n']
result=dict(rawSha256=sha(raw),observations=len(frames),rows=len(rows),wallS=lease['elapsedS'],browser=source['browser'],backend='Linux SwiftShader, touch emulation, keyboard W',offlineWeb=source['app']['web'],source=source['desktop'],fresh=opened['fresh'],mainFrameChanges=len(tags('navigation')),high=True,adaptive=False,renderSize=ready['res'][2:],filesSeen=closed['files'],closed=closed,firstStep=frames[0]['n'],lastStep=frames[-1]['n'],stepSpan=frames[-1]['n']-frames[0]['n'],maxObservedStepGap=max(steps),observedGuard=frames[0]['guard'],sealedPort=frames[0]['port'],buffers=frames[0]['buffers'],fallbackOrBypass=0,atlas=dict(spawn=summary(meadow),click=brief(picked),preview=event('pick')['preview'],arrival=summary(low),stable=summary(stable),mapJump=jumps[0]),otherTrains=frames[0]['peers'])

# Audit UI ownership independently of the driver's progress markers.
boardHits=[t for t in touch if t['key']=='board'and t['kind']=='click']
assert len(boardHits)==1 and boardHits[0]['phase']=='walk'and not boardHits[0]['busy']and boardHits[0]['cap']
assert boardHits[0]['station']==berth and boardHits[0]['car'][2]==0 and isclose(boardHits[0]['car'][1],home)
assert boardHits[0]['label']=='上车'
sit=frame('sit-steady')
assert seat(sit)and docked(sit)and sit['rider']and sit['side']=='low'and sit['turn']=='main'
onBoard=segment(stable,sit)
assert states(onBoard,'phase')==['walk','board','ride']
assert all(docked(v) for v in onBoard)
assert all(v['busy']and not v['cap']for v in onBoard if v['phase']!='walk')
assert all(not v['axis']for v in onBoard)
assert max(dist(a['p'],b['p'])for a,b in pairwise(onBoard))<.75
assert dist(stable['p'],sit['p'])>1.5
cart=sit['tide'][:2]
assert cart[0]=='m02.ridge-tide.loaded'
tide=[r for r in frames if r['tide']]
assert all(v['tide'][:3]==cart+[True]and not any(v['tide'][6:])and v['turn']=='main' for v in tide)
assert all(v['service']==line for v in frames if v['busy'])
assert all(v['side']=='low'and v['permit']and v['gate']==v['pins']==[True,False]and v['lift']=='dock'for v in frames if v.get('lift'))
assert all(q['phase']=='ride'for q in keyboard)
assert [(q['kind'],q['code'])for q in keyboard]==[('keydown','KeyW'),('keyup','KeyW')]
down,up=keyboard
assert sit['n']<=down['n']<up['n']
exitHits=[t for t in touch if t['kind']=='click'and t['key']=='exit']
first=exitHits[0];brake=frame('braked')
assert first['label']=='下车'and first['phase']=='ride'and not first['cap']and first['busy']
assert down['n']<=first['n']<=up['n']<brake['n'] and down['ms']<=first['ms']<=up['ms']
assert first['car'][2]>.025 and first['car'][1]>home+.04 and first['station']==''
assert not brake['station']and brake['car'][2]==0 and brake['car'][1]>home+.04 and brake['tide'][4:]==['brake','BRAKE',False,'']
refused=segment(sit,brake)
assert all(seat(q)and q['rev']==sit['rev']and not q['release'] and q['rider']for q in refused)
noted=[v for v in refused if v['n']>=first['n']and '请先在任一站台停稳再下车'in v['out']]
assert noted
assert all(q['car'][1]<=r['car'][1]+1e-8 for q,r in pairwise(refused))
assert all(v['tide'][3]==1 for v in refused)
result['departure']=dict(board=brief(boardHits[0]),berth=summary(stable),seat=summary(sit),tide=cart,command=keyboard,exit=brief(first),notice=summary(noted[0]),rest=summary(brake),peakMps=max(v['car'][2]for v in refused),railM=brake['car'][1]-sit['car'][1],stopBeyondClickM=brake['car'][1]-first['car'][1],heldSeat=True)

target=frame('target');stop=frame('stop');out=frame('out');stand=frame('stand')
lastExit=exitHits[1]
assert len(exitHits)==2 and lastExit['station']==berth and lastExit['car'][2]==0 and abs(lastExit['car'][1]-home)<=.04
assert lastExit['label']=='下车' and lastExit['phase']=='ride'and not lastExit['cap']and lastExit['busy']
assert target['keys']['auto']['text']=='取消手动停靠'and seat(target)
back=[t for t in touch if t['key']=='back']
assert back[0]['kind']=='pointerdown'and back[0]['label']=='后退'and back[0]['n']>=target['n']
upBack,=[t for t in back if t['kind']=='pointerup']
assert upBack['n']<=stop['n']-12 and upBack['car'][2]==0 and abs(upBack['car'][1]-home)<=.04
assert stop['n']<=lastExit['n']<out['n']<stand['n']and docked(stop)and seat(stop)and stop['tide'][3]==-1
returnRows=segment(target,stop)
assert min(v['car'][2]for v in returnRows)<0
assert all(a['car'][1]>=b['car'][1]-1e-8 for a,b in pairwise(returnRows))
assert all(v['car'][1]>=home-1e-7 for v in returnRows)
assert all(v['rider']and v['rev']==sit['rev']and not v['release']for v in segment(sit,stop))
assert all(v['driving']and v['busy']and not(v['cap']or v['stick']or v['attack']or v['axis']or v['board'])for v in segment(sit,stop))
assert states(frames,'phase')==['walk','board','ride','exit','walk']
assert platform(out)and platform(stand)and stand['rev']==sit['rev']+1 and stand['n']>=out['n']+18
assert stand['release']==[berth,True]and abs(stand['p'][1]+25.574)<.12 and dist(xz(stand),[-90.02,-198.24])<.12
assert all(docked(x)for x in segment(stop,stand))
assert all(q['cap']and not q['busy']for q in frames if q['n']>=out['n'])
assert all(v['car']==stand['car']for v in frames if v['n']>=stop['n'])
moving=segment(sit,stop)
travel=sum(abs(b['car'][1]-a['car'][1])for a,b in pairwise(moving))
# Production rail-cart increments travelM with signed delta, including reverse.
assert all(abs((q['travel']-sit['travel'])-(q['car'][1]-sit['car'][1]))<.0001 for q in moving)
assert abs(sum(abs(v['travel']-u['travel'])for u,v in pairwise(moving))-travel)<.0001
assert stop['tide'][3:]==[-1,'brake','BERTH',False,''] and abs(stop['travel']-sit['travel'])<.0001
assert abs(travel-(2*brake['car'][1]-sit['car'][1]-stop['car'][1]))<.0001
assert all(v['tide'][:2]==cart and v['permit']and v['pins']==v['gate']==[True,False]for v in moving)
returnD=[dist(v['p'],v['body'])for v in moving]
assert max(returnD)-min(returnD)<.02
settled=[r for r in returnRows if docked(r)]
assert settled and settled[0]['n']<=upBack['n']
result['returnAndRelease']=dict(chooser=summary(target),start=brief(back[0]),released=brief(upBack),reversePeakMps=-min(v['car'][2]for v in returnRows),returnRailM=brake['car'][1]-stop['car'][1],totalRailM=travel,signedTravelNetM=stop['travel']-sit['travel'],firstRest=summary(settled[0]),verifiedRest=summary(stop),berthErrorM=abs(stop['car'][1]-home),pins=stop['pins'],gate=stop['gate'],permit=stop['permit'],lift=stop['lift'],turn=stop['turn'],vehicle=cart,bodyToAvatarOriginM=[min(returnD),max(returnD)],exit=brief(lastExit),canReboard=summary(out),settled=summary(stand),releasedFoot=stand['release'],walkHit=[stand['stick'],stand['attack']],disembarkedBodyReferenceXZ=dist(xz(stand),stand['body'][::2]),oldRiderSnapshotSamples=sum(bool(v.get('rider'))for v in frames if v['n']>=out['n']))

# Real browser inputs are checked in dispatch order, including release and capture.
presses=[]
for pid,events in groupby(touch,key=lambda q:q['id']):
 seq=list(events);key=seq[0]['key']
 assert all(q['key']==key for q in seq)
 assert seq[0]['kind']=='pointerdown'and seq[0]['primary']
 expected=['pointerdown','gotpointercapture','pointerup','lostpointercapture']
 if key=='stick':
  expected.insert(2,'pointermove');assert seq[2]['captured']
  assert seq[2]['x']!=seq[0]['x']or seq[2]['y']!=seq[0]['y']
 else:expected.append('click')
 assert [q['kind']for q in seq]==expected,(key,[q['kind']for q in seq])
 if key=='stick':
  assert all(v['phase']=='walk' and not v['busy'] and v['cap']for v in seq)
 if key in ('exit','back','auto',berth):
  assert all(v['phase']=='ride' and v['busy']and not v['cap']for v in seq)
 presses.append(dict(key=key,id=pid,start=seq[0]['n'],end=seq[-1]['n'],hit=seq[0]['under'],role=seq[0]['phase']))
assert len({q['id']for q in presses})==len(presses)
actual=[q['key'] for q in presses]
prefix=['map','L-2','chartIn','chartIn','atlas','ws-land','board','exit','auto',berth,'back','exit']
assert actual[:len(prefix)]==prefix
assert actual.count('atlas')==actual.count('ws-land')==1
clickDelays=[q['received']-q['at']for q in touch if q['kind']=='pointerdown']
assert min(clickDelays)>-1
result['controls']=dict(trustedTouchEvents=len(touch),trustedKeys=len(keyboard),trustedClicks=sum(1 for q in touch if q['kind']=='click'),stickGestures=actual.count('stick'),gestures=presses,pointerDownToListenerMs=dict(median=median(clickDelays),maximum=max(clickDelays)))

# Ground status is recorded independently of achieving each control transition.
walk=segment(stand,frames[-1])
assert all(v['phase']=='walk' and v['cap'] and not v['busy'] and not v['driving'] and not v['block']for v in walk)
assert all(not {'forward','back','exit'}&v['keys'].keys()for v in walk)
arrivals=tags('arrive')
legs=[]
for key,arrs in groupby(arrivals,lambda q:q['name']):
 parts=list(arrs)
 requests=[e for e in tags('walk') if e['name']==key]
 assert len(requests)>=len(parts)
 for i,e in enumerate(parts):
  x=bystep[e['n']];a=bystep[requests[i]['n']]
  assert rest(x) and x['p']==e['p'] and 'L-2'in x['level']and requests[i]['n']<e['n'] and requests[i]['j']==e['j']==i
  assert isclose(dist(xz(x),requests[i]['dest'][::2]),e['gap'],abs_tol=1e-5)
  assert any(q['axis'] and q['anim'] in ('walk','run') for q in segment(a,x))
 x=bystep[parts[-1]['n']]
 legs.append(dict(key=key,steps=[requests[0]['n'],x['n']],xzM=length(segment(bystep[requests[0]['n']],x)),p=x['p'],ground=x['ground'],board=x['board'],sticks=len(parts),targetErrorM=parts[-1]['gap'],hint=x['hint']))
depart=[v for v in walk if not v['board']]
assert depart and depart[0]['service']=='' and 'board' not in depart[0]['keys']
assert all(not v['board']and 'board'not in v['keys']and v['service']=='' for v in walk if v['n']>=depart[0]['n'])
assert dist(depart[0]['p'],stand['p'])>1.36
assert all(dist(v['body'],stand['body'])<1e-4 for v in walk if v.get('body'))
assert all(not v['dialog'] for v in walk if v['axis'])
assert max(xzgap(u,v)for u,v in pairwise(walk))<.65
air=[q for q in walk if not q['ground']]
airGroups=[]
for grounded,g in groupby(walk,key=lambda q:q['ground']):
 seq=list(g)
 if grounded:continue
 k=walk.index(seq[-1])+1
 after=walk[k]if k<len(walk)else None
 airGroups.append(dict(samples=len(seq),first=summary(seq[0]),last=summary(seq[-1]),nextObservation=summary(after) if after else None))
assert all(v['anim']not in ('swim','climb','fly','dive','glide')for v in walk)
result['ground']=dict(allObservedGrounded=all(v['ground']for v in frames),allMisses=[v['n']for v in frames if not v['ground']],afterExitGrounded=len(walk)-len(air),walkSamples=len(walk),afterExitAir=airGroups,allPhysicsStepsGrounded='NOT RUN / display samples only',minHealth='100%')
result['walk']=dict(start=summary(stand),boardReleased=summary(depart[0]),controlReleaseRadiusFromDropXZ=xzgap(depart[0],stand),observedStates=states(walk,'anim'),maxObservedXZChange=max(xzgap(u,v)for u,v in pairwise(walk)),startEndGapXZ=xzgap(stand,walk[-1]),observedPolylineXZ=length(walk),legs=legs,end=summary(walk[-1]))

# Ensure a genuine return using the same car and both input releases.
assert '已到站'in stop['out'] and '矿车已停稳'in stand['out']
assert stop['n']-settled[0]['n']>=12
assert all(q['car'][2]==0 and q['car'][1]==stand['car'][1]for q in segment(settled[0],stand))
assert first['n']in bystep and bystep[first['n']]['car']==first['car']
assert bystep[first['n']]['tide'][4:6]==['power','RUN']
assert all(v['tide'][4:6]==['brake','BRAKE']for v in noted)
assert all(u['car'][2]>=v['car'][2]>=0 for u,v in pairwise(segment(bystep[first['n']],brake)))
assert abs(up['car'][1]-first['car'][1])<1e-6
assert [(t['key'],t['label'])for t in touch if t['kind']=='click'and t['key']in('auto',berth)]==[('auto','手动停靠'),(berth,'潮汐廊站')]
assert target['out'].endswith('潮汐廊站') and '手动停靠'in target['out']
assert not any(v['block']or v['car'][2] for v in segment(out,frames[-1]))
assert all(v['hp']=='100%' for v in frames)
board3D=max(dist(a['p'],b['p'])for a,b in pairwise(onBoard))
exit3D=max(dist(a['p'],b['p'])for a,b in pairwise(segment(stop,stand)))
assert 0<board3D<.75 and 0<exit3D<.75
assert all(v['ground'] for v in segment(low,stand))
assert all(v['rev']==1 and v['busy']and not v['cap'] for v in onBoard if v['phase']=='board')
assert all(v['rev']==2 and v['busy']and not v['cap'] for v in segment(stop,stand) if v['phase']=='exit')
assert all(not (v['axis'] or v['charge'])for v in segment(low,stand))
assert all(not v['charge']and v['act'] in ('idle','start','walk','brake','run')for v in walk)
assert all(s['label']!='上车'for s in touch if s['n']>lastExit['n'])
assert all(v['anim']not in ('swim','climb','fly','glide','dive')and v['ground']for v in walk)
rideSamples=segment(sit,stop)
result['transferBoundary']=dict(rideSamples=len(rideSamples),transferMaxAdjacent3DM=dict(board=board3D,exit=exit3D),preClickMaxSpeedMps=max(q['car'][2]for q in refused),brakingSamples=[dict(n=r['n'],s=r['car'][1],v=r['car'][2],arm=r['tide'][4],cause=r['tide'][5])for r in segment(bystep[first['n']],brake)],stationRestBeforeExitSteps=lastExit['n']-settled[0]['n'],exitToWalkStepSpan=out['n']-lastExit['n'],roleReleaseRadiusM=dist(depart[0]['p'],stand['p']),walkOutsideServiceSamples=len(depart),edgeAirborneSeen=len(air),dynamicClearance='NOT RUN / reference points only',pathMeaning='observed XZ polyline, including corrections')
notices=[v for v in walk if '已点亮 · 潮汐祭场' in v.get('toast','')]
assert notices and notices[0]['n']>depart[0]['n']and notices[0]['ground']and foot(notices[0])
result['landmarkToast']=dict(firstStep=notices[0]['n'],notice=notices[0]['toast'],p=notices[0]['p'],evidence='display only; persistence not tested')

# Reaching the fork alone is insufficient for the journal. Require the actual
# navigation menu, both focus cues in order, the stamp, and the revisit button.
assert lease['exit']==0 and len(tags('complete'))==1 and not tags('hold')
assert [s['key']for s in legs]==['edge','turn','bend','west','north-ramp','fork','young','watch','round']
for r,tol in zip(legs,[.41,.49,.49,.39,.45,.42,.45,.42,.53]):assert r['targetErrorM']<=tol
assert all(r['ground']and not r['board']for r in legs)
assert sum(v['sticks']for v in legs)==actual.count('stick')==len(tags('walk'))
firstNav=actual.index('map',len(prefix))
assert firstNav>len(prefix) and set(actual[len(prefix):firstNav])=={'stick'}
assert actual[firstNav:firstNav+3]==['map','wayNavigate','dew'] and actual[-3:]==['map','wayNavigate','close']
assert set(actual[firstNav+3:-3])=={'stick'}
offer=event('guide');revisit=event('revisit')
assert offer['open']and offer['enabled']and '沿北壁寻露'in offer['button']and '再访'not in offer['button']
assert revisit['open']and revisit['enabled']and '再访双檐'in revisit['button']and '已收录 · 一滴过双檐'in revisit['title']
fork=bystep[legs[5]['steps'][1]];young=bystep[legs[6]['steps'][1]];watch=bystep[legs[7]['steps'][1]];back=bystep[legs[8]['steps'][1]]
assert all(rest(v)and abs(v['p'][1]+26)<.46 for v in (fork,young,watch,back))
assert all(dist(xz(p),xy)<limit for p,xy,limit in [(fork,[-106,-160],.42),(young,[-100.2,-160],.45),(watch,[-96.8,-160],.42),(back,[-106,-160],.53)])
guide=segment(fork,walk[-1])
phrases=['沿干路找幼菌','站稳看北壁 · 找到小扇菌','顺着菌群找双檐','站稳看北壁 · 等菌檐凝露','看水珠落到下一层菌盖','沿干路回岔口','已收录 · 一滴过双檐']
seen=[]
for i,phrase in enumerate(phrases):
 # A prompt that flashes as we cross the focus radius is insufficient.
 # Require a stationary, grounded, released-stick witness at the actual stop.
 samples=[q for q in guide if phrase in q['hint'] and rest(q)]
 assert samples,phrase
 v=samples[0]
 if i in (1,2):assert dist(xz(v),[-100.2,-160])<.84
 if i in (3,4,5):assert dist(xz(v),[-96.8,-160])<.84
 if i==6:assert dist(xz(v),[-106,-160])<1.18
 seen.append(dict(phrase=phrase,first=v['n'],last=samples[-1]['n'],p=v['p'],atRest=True))
assert len([q for q in guide if '看水珠落到下一层菌盖'in q['hint']and rest(q)])>=2
assert all(a['last']<b['first']for a,b in pairwise(seen))
assert all(abs(q['p'][2]+160)<2.35 and abs(q['p'][1]+26)<.46 for q in guide)
assert fork['n']<=offer['n']<seen[0]['first']<seen[-1]['first']<=revisit['n']<frame('back-on-foot')['n']
assert rest(frame('back-on-foot'))and rest(walk[-1])
assert not any(phrases[-1]in u['hint']for u in segment(stand,fork))
assert states(guide,'phase')==['walk']
result['exploration']=dict(sessionOnly=True,arrivedFork=summary(fork),guide=offer,observations=seen,revisit=revisit,stationToForkXZ=length(segment(stand,fork)),localReturnXZ=length(segment(fork,back)),returnGapXZ=xzgap(back,fork),afterMenu=summary(frame('back-on-foot')))
result['verified']='P1 Chromium / low-station short reversal, moving exit refused, foot transfer, two observations and journal return'
stampFrames=[r for r in guide if phrases[-1] in r['hint']]
assert stampFrames and frame('stamp')['n']in [v['n']for v in stampFrames]and rest(frame('stamp'))
assert stampFrames[0]['n']<=back['n']<=stampFrames[-1]['n']<revisit['n']
assert '已收录'in back['hint']and not any(q['axis']for q in segment(back,frames[-1]))
assert any(q['hint']=='在岔口停步收录' for q in guide if q['n']<stampFrames[0]['n'])
assert all(len([q for q in guide if prompt in q['hint']and rest(q)])>=2 for prompt in [phrases[1],phrases[3],phrases[4]])
assert [q['key']for q in touch if q['kind']=='click'and q['n']>=fork['n']]==['map','wayNavigate','dew','map','wayNavigate','close']
assert all(v['station']!=berth or not v['service']for v in guide)
result['exploration'].update(firstStampSample=stampFrames[0]['n'],lastStampSample=stampFrames[-1]['n'],confirmedAtRest=frame('stamp')['n'],observedStampCount=len(stampFrames))

post=get('postflight.json')
assert post['manifest']==source['app']['verify']and post['archives']==[source['app']['archive'],source['p1']]
assert post['unchangedStock']==120 and post['unchangedAdd']==4
result['unchangedFiles']=[post['unchangedStock'],post['unchangedAdd']]
result['observedSimSpanAt60HzS']=result['stepSpan']/60
result['notRun']=['P1 high-station recall and shaft','entire passenger coach to mine route through Web','journal persistence across cold start','Android and Windows hardware','hardware FPS','all-step ground contact and whole-line geometric clearance']
assert len(tags('runtime'))==0 and rows[-1]['tag']=='closed'
print(json.dumps(result,indent=2,ensure_ascii=False))
