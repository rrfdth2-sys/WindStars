"""Offline acceptance for a single unspliced 878 session. All values come from the submitted trace."""
from pathlib import Path
import json,hashlib,sys,lzma,math
from itertools import pairwise,groupby
if not __debug__:raise SystemExit('Python assertions must be enabled')
here=Path(__file__).resolve().parent
def sha(b):return hashlib.sha256(b).hexdigest()
def read(name):return (here/name).read_bytes()
def get(name):return json.loads(read(name))
def span(xs):return [min(xs),max(xs)]
def rows(blob):return list(map(json.loads,blob.splitlines()))
def stream(kind):
 v=get('streams.json')[kind]
 parts=[]
 for c in v['chunks']:
  x=read(c['file'])
  assert len(x)==c['bytes']and sha(x)==c['sha']
  b=lzma.decompress(x)
  assert sha(b)==c['rawSHA'] and len(b)==c['size'] and len(b.splitlines())==c['rows']
  fi=b.splitlines()
  assert json.loads(fi[0])['n']==c['lo'] and json.loads(fi[-1])['n']==c['hi']
  parts.append(b)
 b=b''.join(parts)
 assert len(b)==v['bytes']and sha(b)==v['sha']and len(b.splitlines())==v['rows']
 return b
def rangeSteps(rr,start,end):return [r for r in rr if start<=r['n']<=end]
def transitions(seq,func):
 return [[next(g)['n'],k]for k,g in groupby(seq,func)]
def pose(q):return {k:q[k]for k in ('n','p','phase','ground','cap','busy','station','car','keys','out')}
def body(f):
 q=f['t']['position'];return [q[k]for k in 'xyz']
def planar(a,b):return math.dist(a[::2],b[::2])
def trail(seq):
 return dict(first=seq[0]['n'],last=seq[-1]['n'],xz=sum(planar(a['p'],b['p'])for a,b in pairwise(seq)),xyz=sum(math.dist(a['p'],b['p'])for a,b in pairwise(seq)),worstStep=max(math.dist(a['p'],b['p'])for a,b in pairwise(seq)),air=[a['n']for a in seq if not a['ground']])
def checkwalk(seq):
 assert all(q['cap']and not q['busy']and not q['riding']and not q['wet']and not q['calling']and q['ground'] for q in seq)
 r=trail(seq);assert r['worstStep']<.48
 return r
# This report describes exactly one interrupted process. A successful audit
# checks the partial record. It can never certify a full return to Tide.
stop=get('stop.json')
assert stop['exitCode']==137 and stop['normalClose']is False and not stop['terminalOutput']
if len(sys.argv)==1:
 both={k:stream(k)for k in ['trip','physics','frames']}
else:
 assert len(sys.argv)==3 and sys.argv[1]=='--raw'
 both={k:(Path(sys.argv[2])/(k+'.jsonl')).read_bytes()for k in ['trip','physics','frames']}
assert {k:sha(v)for k,v in both.items()}==stop['rawSHA']
assert all(b.endswith(b'\n')for b in both.values())
events,steps,frames=[rows(both[k])for k in ['trip','physics','frames']]
end=len(steps)
assert end==stop['ended']==19073 and frames[-1]['n']==stop['lastFrame']==19069==6*len(frames)+1
assert [v['n'] for v in steps[19069:]]==stop['tailSteps']==list(range(19070,19074))
assert events[-1]=={'event':'keydown','n':15685,'code':'KeyS','trusted':False}
assert not any(e['event']=='closed'for e in events)
start=events[0]
assert start['event']=='new'and start['before']=={'keys':[]}and start['n']==0
original=get('identity.json')
assert original['source']=='60324d9f6141d3f3eec49150504e12092735899e57c7536342d22e2b51e68041'
assert original['verifiedWeb']=='4599d12e3a3eeb3afeca38e49fab5e29e6da3d33bab5d6d58dc8f2110919608f'
assert original['player']=='9f78efdfd1883367e07d41b8003871ede28438dc034e4817d6bee4854d60ec1f'
assert sha(read('identity.json'))=='fe6eac953131d786a04dc883528e18cd2e43f20a0053b69deaffcfbed4e9ab6e'
assert original['sourceFiles']==878 and original['allFileBytesMatchZIP']==123
assert original['web']==101 and original['runtime']==17 and original['skinJoints']==[65]and len(original['animations'])==28
for k,v in [('source','source'),('web','verifiedWeb'),('launcher','launcher'),('indexSHA','entrySHA')]:
 assert start['pin'][k]==original[v]
assert 'web/'+start['pin']['index']==original['module']
assert start['pin']['env']=='304ee553e39b6feb175edadd704b31c33a0444ad9e42dec308055158f496ee7e'
assert start['pin']['lists']=='29f5ab38ec311f4edf8fab5fa978fd708e449c86d91b62ab7d849224379722bb'
assert start['pin']['three']=='7058d79a1e5b06173401fbe79d331c4af4c73198c74add964771b5bd7f1afd1b'
assert start['pin']['commands']==sha(read('route.txt'))=='8ccd31cf047fe45e9249b1e55ad11e0e84528777448d4946f14a82cdf2e4780e'
assert start['pin']['driver']==sha(read('trip.mjs'))=='18bbbf8b0f574a3ec23b7059e0c3445360c575896817467e2daef0c4c6b6c952'
assert len([e for e in events if e['event']=='new'])==1
assert not [e for e in events if e['event']=='failure']
assert all(a['n']<=b['n']for a,b in pairwise(events))
def of(what):return [e for e in events if e['event']==what]
def clicks(k):return [e for e in of('press')if e['key']==k]
def markers(k):return [e for e in of('marker')if e['tag']==k]
def marked(k):q=markers(k);assert len(q)==1;return q[0]['n']
def pressed(k):q=clicks(k);assert len(q)==1;return q[0]['n']
bottom='m02.tide-ledge.b'
top='m02.silver-ridge.a'
cart='m02.ridge-tide'
uid=cart+'.loaded'
track=of('route')[0]['layout']
s0,point,seam,rise=[track[k]for k in ['home','signal','deck','rise']]
upper=dict(track['stop'])[top]
assert abs(s0-1.8)<1e-6 and abs(seam-36.0833076)<1e-6 and abs(rise-58.4351948)<1e-6 and abs(point-2.55)<1e-6 and abs(upper-131.100346)<1e-6
assert [q['n']for q in steps]==list(range(1,len(steps)+1))
assert [(q['n'],q['origin'])for q in steps if q['origin']!='loop']==[(37,'map')]
assert [q['n']for q in frames]==[i+(i>36)for i in range(6,len(frames)*6+1,6)]
def getframe(n):return indexed[n]
indexed={q['n']:q for q in frames}
assert of('press')[0]['key']=='windstars.base.network.ore-lift-1' and of('press')[0]['n']==36
assert '银松林站'in of('press')[0]['text']
assert of('command')[0]['line']=='start'and sum(e['line']=='start'for e in of('command'))==1
assert not any(e['trusted']for e in events if 'trusted'in e)
assert not of('interruption')and not of('failure')
assert planar(steps[35]['p'],[0,18.3,115])<.01 and planar(steps[36]['p'],[-86,9.3,-87.55])<.1
assert not any(q['coach']for q in steps+frames)
assert sha(b''.join(both['physics'].splitlines(keepends=True)[:6000]))=='1a6e2f9a4493a9075ef7140b7d6fd56dda38b64df060d66f07bb465aedc5005f'
call=pressed('call');assert call==5335
silver=marked('silver')
assert silver==2851
for q in steps:
 n=q['n']
 assert q['step']==1/60 and q['hp']==100 and q['q']==2 and q['res']==1 and not q['wet']
 assert q['solver']==[n,n,0]and q['buffers']==[True,True]and q['guards']==[7784,5,2]and q['fallback']==['',0]
 assert (not q['busy'])==q['cap']
 if q['riding']:assert q['busy']and not q['cap']and not q['calling']
 if q['calling']:assert not q['riding']and not q['busy']and q['cap']and q['ground']and n>call
 if q['lift']:
  l=q['lift']
  assert l[13]==[True,True]and not l[17]and l[0]not in ['fault','emergencyBrake']
  if abs(l[4])>1e-9:
   assert not l[5]and not l[6]and l[8:11]==['brake','deck',uid]
   assert l[12]and not any(l[14])and not any(l[15])and abs(l[11]-seam)<1e-5
   if l[4]>0:assert q['calling']and not l[7]and q['call']==[True,True,[True,True],True,True]
   else:assert l[7]and q['riding']and q['call']is None
for a,b in pairwise(steps):
 if b['n']!=37:assert math.dist(a['p'],b['p'])<.48
def locked(f,k):
 sw=f['sw'];j=sw['real']
 return sw['authorized']and not sw['pending']and sw['selected']==j['locked']==j['seated']==k and not j['moving']and j['proved']and not sw['denied']
def active(f):
 t=f['t']
 return f['service']==cart and t and t['live']and t['id']==uid and not t['calling']and not t['fault'] and not f['block']
def riding(f):return active(f)and f['phase']=='ride'and f['busy']and f['driving']and not f['cap']and not f['board']and {'back','forward','exit'}.issubset(f['keys'])
def stopped(f,s):return active(f)and f['car'][2]==0 and abs(f['car'][1]-s)<1e-5 and f['t']['arm']=='brake'
def berth(f,id):
 return f['station']==id and stopped(f,dict(track['stop'])[id])and f['phase']=='walk'and f['board']and 'board'in f['keys']and f['ground']and f['cap']and not f['busy']and not f['driving']
peer=frames[0]['peers']
stock=getframe(call)['t']['body']
yard=frames[0]['yard']
assert yard['mine']['id']==cart+'.exchange.car.mine'and not yard['mine']['moving']
assert yard['passenger']['id']==cart+'.exchange.car.passenger'
for f in frames:
 q=steps[f['n']-1]
 assert math.dist(f['p'],q['p'])<.0001
 assert f['owner']=={k:q[k]for k in ('busy','riding','cap','calling')}
 assert f['q']==2 and not f['adaptive'] and f['bones']==65 and f['clips']==28 and f['hp']=='100%'
 assert f['port']==[True,'m02.ridge-link.run.end','m02.ridge-link.saddle.limit']
 assert f['buffers']==[True,True]
 assert f['yard']and not f['yard']['routeGrant']and all(f['closed'])and len(f['closed'])==6
 assert all(f['yard'][k]==yard[k]for k in ('receiver','passenger','mine','platform'))
 assert f['car'][0]==cart and f['peers']==peer and abs(f['car'][2])<=1.15001
 assert f['cap']==q['cap']and f['busy']==q['busy']
 if f['service']or f['busy']or f['car'][2]or f['owner']['calling']:
  t=f['t']
  assert f['service']==cart and t and t['body']==stock and t['live']and t['id']==uid and not t['fault']and not f['block']
  assert t['calling']==q['calling']
  assert abs(t['travel']-(f['car'][1]-s0))<1e-6
 if f['owner']['calling']:
  assert f['phase']=='walk'and f['keys']==['stop-tide']and not f['board']and f['ground']and not f['driving']
  assert f['pad']==[['召车中',True,False]]
 if f['phase']=='ride':assert riding(f)
 if f['sw']:
  sw=f['sw'];j=sw['real']
  assert not sw['denied']
  if j['moving']:assert not sw['authorized']and j['locked']==None and not j['proved']and not j['occupied'] and f['car'][2]==0
  if j['occupied']:assert locked(f,'west')
assert all(at['car'][2]==0 and abs(at['car'][1]-s0)<.0001 for at in frames if at['n']<=call)
assert all(q['cap']and not q['busy']and not q['riding']and not q['calling']for q in steps[:call])
info=dict(source=original['source'],web=original['verifiedWeb'],player=original['player'],frameSamples=len(frames),steps=end,soleMapSolve=37,landed=steps[36]['p'],body=stock,
 owned=steps[0]['guards'],activeRange=span([q['active']for q in steps]),colliders=span([q['colliders']for q in frames]),controls=transitions(frames,lambda q:q['phase']),
 strictGround=[q['n']for q in steps if not q['ground']and q['cap']],peers=peer,storedVehicles=[yard['passenger'],yard['mine']],buffers=frames[0]['port'])
def boarding(id,index=0):
 n=pressedByStation('board',id,index);b=getframe(n);assert berth(b,id)
 a=markers('sat-'+id)[index]['n'];arrived=getframe(a)
 assert riding(arrived)and stopped(arrived,dict(track['stop'])[id])and arrived['station']==id
 q=rangeSteps(steps,n,a)
 assert any(r['busy']and not r['riding']for r in q)
 return dict(at=n,seated=next(r['n']for r in q if r['riding']),observed=a,atPoint=pose(b),atSeat=pose(arrived))
def pressedByStation(k,id,index=0):
 q=[x['n']for x in clicks(k) if getframe(x['n'])['station']==id];assert len(q)>index;return q[index]
def walkDetail(seq):
 assert all(q['cap']and not q['busy']and not q['riding']and not q['wet']and not q['calling']for q in seq)
 assert seq[0]['ground']and seq[-1]['ground']
 stats=trail(seq)
 assert stats['worstStep']<.48
 strict='PASS'
 try:checkwalk(seq)
 except AssertionError:
  assert stats['air']
  strict='FAIL'
 brief=[]
 for grounded,rg in groupby(seq,lambda q:q['ground']):
  if grounded:continue
  ab=list(rg)
  first=ab[0]['n'];last=ab[-1]['n']
  before,after=steps[first-2],steps[last]
  assert before['ground']and after['ground']
  brief.append(dict(first=first,last=last,missing=len(ab),before=before['p'],air=[a['p'] for a in ab],recoveredAt=after['n'],after=after['p'],dy=after['p'][1]-before['p'][1]))
 return {**stats,'strictAllGround':strict,'contactsLost':brief}

# This run starts empty. A separate station business code is not a position sensor.
first=getframe(silver)
assert first['layer']=='L+1' and first['ground']and first['yard']['floor']and 'passenger'in first['offers']
assert first['owner']==dict(busy=False,riding=False,cap=True,calling=False)
menu,atSlope=of('menu')
assert not menu['choices']and not menu['panel'] and menu['n']==silver
assert '流灯茶棚'in first['hint']and '松岭'not in first['hint']
assert atSlope['panel']and atSlope['n']==pressed('home')and any('松岭南站 · 东坡绕行'in t for t in atSlope['choices'])
enter=atSlope['n']
guides=of('guide')
assert [(m['place'],m['label'],m['enabled'])for m in guides]==[('platform','close-menu',False),('slope','home',True)]
assert all(math.dist(t['from'],t['at'])<.003 for t in guides)
expected=['绕到车场北端外','在轨端外向西转','朝北坡双石走','沿双石东侧上坡','向西南上坡脊','过脊线放慢脚步','缓行下坡到站坪东','外沿小转弯，勿穿轨','沿站坪入口缓行','沿站坪中线缓行','在站台中部站稳']
walkFrames=rangeSteps(frames,enter+1,call)
arrival=next(f for f in walkFrames if f['toast']=='已到松岭南站 · 请留在站台内')
assert all(f['hint'][:1]in'↑↗→↘↓↙←↖'and '偏离'not in f['hint']for f in walkFrames if f['n']<arrival['n'])
segments=transitions([f for f in walkFrames if f['n']<arrival['n']],lambda f:f['hint'].split(' · ')[0][2:])
assert [label for n,label in segments]==expected
walkSection=lambda a,b:walkDetail(steps[a-1:b])
whole=walkSection(silver,call)
assert 119<whole['xz']<121 and whole['worstStep']<.2
join=walkSection(silver,enter);guided=walkSection(enter,call)
assert 13.5<join['xz']<14.5 and abs(whole['xz']-(join['xz']+guided['xz']))<.00001
assert all(q['ground']and q['cap']for q in steps[silver-1:call])
assert not [f for f in frames if f['n']<=call and f['board']]
assert all(not f['service']for f in frames if f['n']<enter)
assert all(not f['offers']for f in frames if f['n']>=enter)
info['walk']=dict(mapButton=of('press')[0],approach=walkSection(marked('at-forest'),silver),start=pose(first),startHint=first['hint'],
 startOffers=first['offers'],silverMenu=menu,missingInitialDirections=join,slopeMenu=atSlope,menuOutcomes=guides,
 guided=guided,segments=segments,arrivalFrame=arrival['n'],arrivalToast=arrival['toast'],whole=whole,directXZ=planar(first['p'],getframe(call)['p']))
waiting=[f for f in walkFrames if f['pad']]
available=next(f for f in waiting if 'call'in f['keys'])
assert waiting[0]['n']<arrival['n']<available['n']<=call
assert all(f['pad']==[['等候站稳',True,False]]and not f['keys']for f in waiting if f['n']<available['n'])
assert all(f['pad']==[['召唤潮汐矿车',False,True]]and f['keys']==['call']for f in waiting if f['n']>=available['n'])
orig=getframe(call)
assert active(orig)and stopped(orig,s0)and orig['station']==bottom and orig['layer']=='L0'
assert clicks('call')[0]['text']=='召唤潮汐矿车'
info['manualCall']=dict(firstDisabled=waiting[0]['n'],disabledSamples=sum(f['n']<available['n']for f in waiting),
 stationGuard=waiting[0]['out'],firstAvailable=available['n'],command=clicks('call')[0],stationSnapshot=pose(orig),
 selectedByFoot=orig['out'],carAtCall=orig['t'],role='station field locates the car, not the waiting player')
info['controlsAtFoot']=transitions(waiting,lambda f:[f['pad'],f['out']])
calling=[v for v in steps if v['calling']]
assert calling[0]['n']==call+1 and len(calling)==calling[-1]['n']-call
assert all(u['call']and u['call'][0]for u in calling)
cf=[q for q in frames if q['owner']['calling']]
assert len(cf)>300 and all(f['service']==cart and f['t']['direction']==1 and f['t']['age']==f['n']-call for f in cf)
blocks=transitions(cf,lambda f:f['t']['block'])
assert [v for n,v in blocks]==['signal','points','lower','lift','upper']
assert all(locked(f,'west')for f in cf if f['t']['block']in ('lower','lift','upper'))
turn=[f for f in cf if f['t']['block']=='points']
assert turn and all(abs(f['car'][1]-point)<.00001 and not f['car'][2] and not f['sw']['authorized'] for f in turn)
assert all(f['sw']['real']['moving']and not f['sw']['real']['occupied']for f in turn)
assert not any(z['n']>call and z['n']<=calling[-1]['n']for z in of('press')+of('stick')+of('keydown'))
assert max(math.dist(q['p'],orig['p'])for q in calling)<.02
assert all(a['car'][1]-.000001<=b['car'][1]and b['car'][1]-a['car'][1]<.116 for a,b in pairwise([orig]+cf))
assert all(0<=q['car'][2]<=1.15001 for q in cf)
up=[q for q in calling if q['lift'][4]>1e-9]
assert len(up)==3019 and up[-1]['n']-up[0]['n']==3018
riseEnds=next(q for q in calling if q['lift'][5]and q['lift'][1]=='high')
assert riseEnds['n']>up[-1]['n'] and abs(riseEnds['lift'][2]-rise)<1e-6
assert all(not q['lift'][7]and not q['lift'][5]and q['lift'][10]==uid and q['lift'][12]and q['lift'][8]=='brake' for q in up)
assert all(not q['lift'][17] and abs(q['lift'][4])<.021 for q in calling)
upDisplay=[v for v in cf if v['t']['block']=='lift']
assert upDisplay and all(not f['car'][2]and abs(f['car'][1]-seam)<1e-6 and not f['owner']['riding']for f in upDisplay)
assert all(f['l']['emptyGrant']and f['l']['empty']and not f['l']['rider']for f in upDisplay)
before=upDisplay[0];last=upDisplay[-1]
asc=body(last)[1]-body(before)[1]
assert abs(asc-rise)<.001 and abs(last['l']['y']-before['l']['y']-rise)<.001
assert max(planar(body(f),body(before)) for f in upDisplay)<.025
info['emptyRise']=dict(vehicle=uid,handle=stock,phases=blocks,turnNoAuthority=[q['n']for q in turn],
    first=up[0]['n'],last=up[-1]['n'],moving=len(up),m=riseEnds['lift'][2],permit=riseEnds['n'],proxyM=asc,
    horizontalMps=max(abs(v['car'][2])for v in upDisplay),riders=sum(v['riding']for v in up),
    maxWaitingDrift=max(math.dist(q['p'],orig['p'])for q in calling),openDoor=sum(any(q['lift'][14])for q in up),
    pinWhileMoving=sum(any(q['lift'][15])for q in up),permissionWhileMoving=sum(q['lift'][5]for q in up),
    firstSample=pose(before),lastSample=pose(last),callEndObserved=calling[-1]['n'])
arrived=marked('high-arrival')
board=pressed('board')
assert arrived==board
ff=rangeSteps(frames,call,board)
assert all(q['cap']and not q['busy']and not q['riding']and q['ground']for q in rangeSteps(steps,call,board))
assert all(v['service']==cart and v['t']['body']==stock and v['t']['id']==uid and not v['t']['fault']for v in ff)
assert all(-1e-7<=v['car'][1]-u['car'][1]<=.116 for u,v in pairwise(ff))
assert all(not f['board']for f in cf)
arrive=next(f for f in ff if berth(f,top))
assert arrive['n']>calling[-1]['n'] and arrive['n']<=board
assert all(berth(v,top)and locked(v,'west')and v['l']['side']=='high'and v['l']['permit']for v in ff if v['n']>=arrive['n'])
assert abs(ff[-1]['t']['travel']-(upper-s0))<1e-6
assert all(locked(f,'west')and f['l']['side']=='high'and f['l']['permit']for f in cf if f['t']['block']=='upper')
info['arrival']=dict(releasedDispatch=calling[-1]['n']+1,firstBoardSample=arrive['n'],emptyMetres=upper-s0,
 lower=seam-s0,upper=upper-seam,maxMps=max(f['car'][2]for f in ff),at=pose(arrive),tide=arrive['t'],button=clicks('board')[0])
assert markers('sat-'+top)
info['boardHigh']=boarding(top)
seat=info['boardHigh']['observed']
assert info['boardHigh']['at']==board and locked(getframe(seat),'west')
assert all(f['service']==cart and f['t']['body']==stock for f in rangeSteps(frames,call,seat))
assert seat==15685
assert all(q['busy']and q['riding']and not q['calling']and not q['cap'] for q in steps[info['boardHigh']['seated']-1:])
drive=rangeSteps(frames,seat,end)
assert stopped(drive[0],upper)
assert all(locked(f,'west')and riding(f)and f['l']['phase']=='dock'and f['l']['side']=='high'and f['l']['permit']and f['l']['custody']=='rail'and f['l']['ports']==[True,True]for f in drive)
assert all(f['car'][2]<=1e-7 and f['car'][1]>seam and f['t']['block']=='upper' for f in drive)
assert all(q['lift'][16]==3019 and q['lift'][1]=='high' and q['lift'][5]and q['lift'][9]=='rail'and q['lift'][11]>seam for q in steps[seat-1:])
assert all(q['label']=='drive S deck' and not q['lift'][4]for q in steps[seat:])
ds=[u['car'][1]-v['car'][1]for u,v in pairwise(drive)]
assert all(0<=q<=.116 for q in ds)
last=drive[-1]
road=upper-last['car'][1]
assert abs(sum(ds)-road)<1e-6 and abs(last['t']['travel']-drive[0]['t']['travel']+road)<1e-6
assert last['car'][2]==-1.15 and not last['l']['ready']and not last['l']['deckFit']
assert not any(e['key']in ['lift','main','exit']for e in of('press'))
assert len([q for q in steps if q['origin']=='map'])==1
assert of('verified-settings')==[dict(event='verified-settings',n=0,checks=1,q=2,adaptive=False)]
assert [q['key'] for q in of('press')]==['windstars.base.network.ore-lift-1','map','navigation','close-menu','map','navigation','home','call','board']
assert [q['code']for q in of('keydown')]==['KeyM','KeyS']and [q['code']for q in of('keyup')]==['KeyM']
pointers=[]
for finger,g in groupby(of('stick'),lambda m:m['id']):
 gg=list(g)
 assert gg[0]['type']=='pointerdown'and gg[-1]['type']=='pointerup' and all(e['type']=='pointermove'for e in gg[1:-1])
 assert all(not e['trusted']and math.hypot(e['x'],e['z'])<=.96 for e in gg)
 startN,stopN=gg[0]['n'],gg[-1]['n']
 assert startN<stopN and stopN<=call
 assert all(q['cap']and not q['riding']and not q['busy']for q in rangeSteps(steps,startN,stopN))
 assert any(w['start']<=startN<stopN<=w['n']for w in of('walk'))
 pointers.append([finger,startN,stopN])
assert len(set(z[0]for z in pointers))==len(pointers)
for w in of('walk'):
 assert w['remain']<=w['tol']+.075 and getframe(w['n'])['ground']
owners=transitions(steps,lambda q:[q['riding'],q['cap'],q['busy']])
assert [v for _,v in owners]==[[False,True,False],[False,False,True],[True,False,True]]
assert owners[2][0]==info['boardHigh']['seated']
info['ownership']=dict(order=['mounted','footCapsule','busy'],states=owners,call=transitions(steps,lambda q:q['calling']))
info['input']=dict(buttons=of('press'),keys=[v for v in events if v['event']in ('keydown','keyup')],pointers=pointers,pointerEvents=len(of('stick')),walkTargets=len(of('walk')),trusted=False)
info['occupiedUpper']=dict(keyDown=seat,lastCompleteFrame=last['n'],sAtStation=upper,lastSampleS=last['car'][1],railMetresToLastSample=road,remainingToDeck=last['car'][1]-seam,shaftS=seam,speedMps=last['car'][2],frame=pose(last),lastTide=last['t'],lastShaft=last['l'],tail=steps[19069:])
commands=[q['line']for q in of('command')]
planned=read('route.txt').decode().splitlines()
assert commands==planned[:len(commands)]and commands[-1]=='drive S deck'and planned[len(commands)]=='observe high-deck'
info['history']=dict(first=start['before'],sha256={k:sha(v)for k,v in both.items()},rows={k:len(b.splitlines()) for k,b in both.items()},commands=len(commands),lastStarted=commands[-1],notStarted=planned[len(commands):])
info['strict']=dict(everyStepFootGround='FAIL' if info['strictGround']else'PASS',transfer=whole['strictAllGround'])
info['coverage']=dict(cpu='interrupted',exitCode=stop['exitCode'],processCause=stop['cause'],originalWalk='PASS',silverDirections='FAIL missing on platform',callFromHigh='PASS',emptyAscent='PASS',boardAfterStop='PASS',occupiedApproach='PARTIAL',occupiedDescent='NOT RUN',alightAtTide='NOT RUN',trustedBrowser='NOT RUN',windows='NOT RUN',android='NOT RUN',hardwareFPS='NOT RUN',sweptClearances='NOT RUN',reset='NOT RUN',priorForwardFailuresRetained=['isolated loss of foot contact','210-solve coast deadline','held stick across boarding plate'])
info['chain']='HOLD'
print(json.dumps(info,indent=1,ensure_ascii=False))
