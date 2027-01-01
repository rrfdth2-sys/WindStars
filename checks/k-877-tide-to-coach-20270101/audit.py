"""Offline acceptance for a single unspliced 877 session. All values come from the submitted trace."""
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
if len(sys.argv)==1:
 both={k:stream(k)for k in ['trip','physics','frames']}
else:
 # Also accept completed raw files before compression.
 assert len(sys.argv)==3 and sys.argv[1]=='--prefix'
 live=Path(sys.argv[2])
 both={k:(live/(k+'.jsonl')).read_bytes()for k in ['frames','physics','trip']}
 assert all(b.endswith(b'\n')for b in both.values())
events,steps,frames=[rows(both[k])for k in ['trip','physics','frames']]
assert events[-1]['event']=='closed' and len(steps)==17467
start=events[0]
assert start['event']=='new'and start['before']=={'keys':[]}and start['n']==0
original=get('identity.json')
assert original['source']=='c0fb5bfd4628709bbc3461ce0abe12157bc0927561c21bfab7c96801d4a0831d'
assert original['manifest']=='b571493a29fe120239530cf64058295e7b2cf7554e58e7fbf815bd73e974c9e1'
assert original['delivery']=='2eb6289d00bb1febc16d104f11694591131e7daf482e3593213ccee9bff23c28'
assert all(start['pin'][k]==v for k,v in original.items())
assert start['pin']['driver']==sha(read('trip.mjs'))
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
assert [e['key']for e in of('press')[:2]]==['L-2','windstars.base.network.tide']
assert of('press')[0]['n']==of('press')[1]['n']==36
assert of('command')[0]['line']=='start'and len([a for a in of('command')if a['line']=='start'])==1
assert not any(e['trusted']for e in events if 'trusted'in e)
assert planar(steps[35]['p'],[0,18.3,115])<.01 and planar(steps[36]['p'],[-97,-26,-201])<.1
for q in steps:
 n=q['n']
 assert q['step']==1/60 and q['hp']==100 and q['q']==2 and q['res']==1 and not q['wet'] and not q['calling']
 assert q['solver']==[n,n,0]and q['buffers']==[True,True]and q['guards']==[7784,5,2]and q['fallback']==['',0]
 assert (not q['busy'])==q['cap']
 if q['riding']:assert q['busy']and not q['cap']
 if q['lift']:
  l=q['lift']
  assert l[13]==[True,True]and not l[17]and l[0]not in ['fault','emergencyBrake']
  if abs(l[4])>1e-9:
   assert not l[5]and not l[6]and l[7]and l[8:11]==['brake','deck',uid]
   assert l[12]and not any(l[14])and not any(l[15])and q['riding']and abs(l[11]-seam)<1e-5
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
stock=getframe(marked('berth'))['t']['body']
for f in frames:
 q=steps[f['n']-1]
 assert math.dist(f['p'],q['p'])<.0001
 assert f['owner']=={k:q[k]for k in ('busy','riding','cap','calling')}
 assert f['q']==2 and not f['adaptive'] and f['bones']==65 and f['clips']==28 and f['hp']=='100%'
 assert f['port']==[True,'m02.ridge-link.run.end','m02.ridge-link.saddle.limit']
 assert f['buffers']==[True,True]
 c=f['coach']
 if not c:
  assert f['closed']==[True]*6 and f['yard']and not f['yard']['routeGrant']
  assert f['cap']==q['cap'] and f['busy']==q['busy']
 else:
  assert not f['yard'] and not f['closed'] and c['receiver'] and not c['donor']and not c['shaft']
  assert not c['hold']and not c['blocked']and c['same']and len(c['handles'])==5
  assert not f['service'] and f['car'][2]==0 and abs(f['car'][1]-upper)<1e-5
 assert f['car'][0]==cart and f['peers']==peer and abs(f['car'][2])<=1.15001
 if c:assert not f['driving']and not f['board']
 elif f['service']or f['car'][2]or f['busy']:
  assert active(f)and f['t']['body']==stock
 else:assert f['phase']=='walk'and not f['busy']
 if not c and f['phase']=='ride':assert riding(f)
 if f['sw']:
  sw=f['sw'];j=sw['real']
  assert not sw['denied']
  if j['moving']:assert not sw['authorized']and j['locked']==None and not j['proved']and not j['occupied'] and f['car'][2]==0
  if j['occupied']:assert locked(f,'west')
assert berth(getframe(marked('berth')),bottom)
info=dict(source=original['source'],web=original['manifest'],player=original['delivery'],frameSamples=len(frames),steps=len(steps),soleMapSolve=37,landed=steps[36]['p'],body=stock,
 owned=steps[0]['guards'],activeRange=span([q['active']for q in steps]),colliders=span([q['colliders']for q in frames]),controls=transitions(frames,lambda q:q['phase']),
 strictGround=[q['n']for q in steps if not q['ground']and q['cap']],approach=checkwalk(steps[marked('at-tide')-1:marked('berth')]),
 heldRailM=sum(abs(a['car'][1]-b['car'][1])for a,b in pairwise(frames)),peakRailMps=max(abs(a['car'][2])for a in frames),peers=peer)

def moveSwitch(k):
 n=pressed(k)
 taking=rangeSteps(frames,n,marked('locked-'+k))
 assert stopped(taking[0],point)and all(stopped(q,point)and riding(q)for q in taking)
 moving=[q for q in taking if q['sw']['real']['moving']]
 assert len(moving)>0 and all(not q['sw']['authorized']and not q['sw']['real']['occupied']for q in moving)
 assert not locked(taking[0],k)and locked(taking[-1],k)
 return dict(request=n,button=clicks(k)[0]['text'],observedMoving=[q['n']for q in moving],observedPermitted=next(q['n']for q in taking if locked(q,k)),settled=taking[-1]['n'])
def lift(side):
 sign=1 if side=='high' else -1
 req=clicks('lift')[0 if sign>0 else 1]
 assert req['text']=='启动升降机'
 first=req['n'];last=marked('lift-'+side)
 subset=rangeSteps(frames,first,last);fix=rangeSteps(steps,first,last)
 a,b=subset[0],subset[-1]
 for endpoint,key in [(a,'high'if side=='low'else'low'),(b,side)]:
  i=endpoint['l'];mask=[key=='low',key=='high']
  assert i['phase']=='dock'and i['side']==key and i['v']==0 and i['permit'] and i['ready'] and i['custody']=='rail'and 'lift'in endpoint['keys']
  assert i['gate']==i['pins']==i['align']==mask
 assert all(riding(q)and locked(q,'west')and stopped(q,seam)and q['l']['rider']and q['l']['deckFit']and abs(q['t']['travel']-a['t']['travel'])<1e-5 for q in subset)
 assert all(q['busy']and q['riding']and not q['cap']and q['lift'][7]and q['lift'][8]=='brake'and q['lift'][12]and abs(q['lift'][11]-seam)<1e-5 and q['lift'][10]in[None,uid] for q in fix)
 assert all(q['lift'][10]==uid and not q['lift'][5]and not q['lift'][6]and q['lift'][9]=='deck'for q in fix if q['lift'][0]!='dock')
 move=[q for q in fix if abs(q['lift'][4])>1e-9]
 assert all(q['lift'][0]in ['transfer','landing'] and sign*q['lift'][4]>0 and abs(q['lift'][19])<.03 for q in move)
 for u,v in pairwise(fix):
  i,j=u['lift'],v['lift']
  assert (j[16]-i[16])==int(abs(j[4])>1e-9)
  assert (j[2]-i[2])*sign>=-1e-7 and abs(j[2]-i[2])<.021
 assert len(move)==b['l']['movingSteps']-a['l']['movingSteps']==3019
 assert [q['n'] for q in move]==list(range(move[0]['n'],move[-1]['n']+1))
 change=transitions(fix,lambda q:q['lift'][0])
 assert [s[1]for s in change]==['dock','securing','transfer','landing','dock']
 travel=b['l']['y']-a['l']['y']
 rider=b['p'][1]-a['p'][1];cartY=body(b)[1]-body(a)[1]
 over=max(abs((q['p'][1]-a['p'][1])-(q['lift'][2]-a['l']['y']))for q in fix)
 bodyOver=max(abs((body(q)[1]-body(a)[1])-(q['l']['y']-a['l']['y']))for q in subset)
 lateral=max(planar(q['p'],a['p'])for q in fix);cartLateral=max(planar(body(q),body(a))for q in subset)
 assert max(over,bodyOver)<.001 and lateral<.055 and cartLateral<.025
 assert all(abs(value-sign*rise)<.001 for value in [travel,rider,cartY])
 permitted=next(q['n']for q in fix if q['lift'][5]and q['lift'][1]==side)
 assert permitted>move[-1]['n']and first<move[0]['n']
 return dict(direction=side,request=first,actuator=change,movingRange=[move[0]['n'],move[-1]['n']],moving=len(move),permit=permitted,settled=last,
  shaftM=travel,riderM=rider,proxyM=cartY,proxySamples=len(subset),maxTrackingErrorM=[over,bodyOver],maxDriftM=[lateral,cartLateral],
  violations=dict(movingWithGateOpen=sum(any(q['lift'][14])for q in move),movingWithPin=sum(any(q['lift'][15])for q in move),movingAndAuthorized=sum(q['lift'][5]for q in move)),
  maxVerticalMps=max(abs(q['lift'][3])for q in fix),railMps=max(abs(q['car'][2])for q in subset),s=seam,endPose=pose(b))
def boarding(id,index=0):
 n=pressedByStation('board',id,index);b=getframe(n);assert berth(b,id)
 a=markers('sat-'+id)[index]['n'];arrived=getframe(a)
 assert riding(arrived)and stopped(arrived,dict(track['stop'])[id])and arrived['station']==id
 q=rangeSteps(steps,n,a)
 assert any(r['busy']and not r['riding']for r in q)
 return dict(at=n,seated=next(r['n']for r in q if r['riding']),observed=a,atPoint=pose(b),atSeat=pose(arrived))
def pressedByStation(k,id,index=0):
 q=[x['n']for x in clicks(k) if getframe(x['n'])['station']==id];assert len(q)>index;return q[index]
info['boardLow']=boarding(bottom)
info['westTurn']=moveSwitch('west')
if markers('lift-high'):info['up']=lift('high')
assert not markers('lift-low') and len(clicks('lift'))<=1

def holdKey(c,start,stop):
 keydown=[e for e in of('keydown')if start<=e['n']<stop]
 keyup=[e for e in of('keyup')if start<e['n']<=stop]
 assert len(keydown)==len(keyup)==1 and keydown[0]['code']==keyup[0]['code']==c
 return keydown[0]['n'],keyup[0]['n']
def rail(name,n0,n1,sfrom,sto,direction,lock):
 ff=rangeSteps(frames,n0,n1)
 k0,k1=holdKey('KeyW'if direction>0 else 'KeyS',n0,n1)
 assert n0==k0 and stopped(ff[0],sfrom)and stopped(ff[-1],sto)
 assert all(locked(f,lock)and riding(f)and f['l']['phase']=='dock'and f['l']['permit']and f['l']['custody']=='rail'and f['l']['ports']==[True,True]for f in ff)
 assert all(f['car'][2]*direction>=-1e-7 for f in ff)
 assert any(f['car'][2]*direction>0 for f in ff)
 ds=[b['car'][1]-a['car'][1]for a,b in pairwise(ff)]
 assert all(q*direction>=-1e-7 and abs(q)<=.116 for q in ds)
 peak=max(abs(f['car'][2])for f in ff)
 assert abs(sum(abs(q)for q in ds)-abs(sto-sfrom))<1e-6
 # rail-cart.ts accumulates signed delta; absolute route length is the sum of |delta| above.
 assert abs(ff[-1]['t']['travel']-ff[0]['t']['travel']-(sto-sfrom))<1e-6
 assert all(abs(q['t']['travel']-(q['car'][1]-s0))<1e-6 for q in ff)
 assert all(q['riding']and not q['cap']and q['busy']and q['lift'][13]==[True,True]for q in rangeSteps(steps,n0,n1))
 return dict(leg=name,down=k0,up=k1,stop=n1,metres=abs(sto-sfrom),startS=sfrom,endS=sto,lock=lock,
  peakMps=peak,finalMps=ff[-1]['car'][2],brake=ff[-1]['t']['arm'],occupiedFrames=sum(q['sw']['real']['occupied'] for q in ff))
legs=[]
legs.append(rail('station to signal',markers('sat-'+bottom)[0]['n'],pressed('west'),s0,point,1,'main'))
if clicks('lift'):legs.append(rail('signal to low deck',marked('locked-west'),clicks('lift')[0]['n'],point,seam,1,'west'))

if markers('upper-selection'):
 pause=marked('upper-selection');upperS=getframe(pause)['car'][1]
 assert track['highPort']+1.7<upperS<track['highPort']+7 and not getframe(pause)['station']
 legs.append(rail('leave high deck',marked('lift-high'),pause,seam,upperS,1,'west'))
 release=legs[-1]['up']
 stops=rangeSteps(frames,release,pause)
 assert all(u['car'][2]+1e-6>=v['car'][2]for u,v in pairwise(stops))
 firstZero=next(q for q in stops if stopped(q,upperS))
 assert not [e for e in events if release<e['n']<pause and e['event']in('press','keydown','keyup','stick')]
 info['coast']=dict(release=pose(stops[0]),firstZero=pose(firstZero),coastSteps=firstZero['n']-release,
                      coastM=upperS-stops[0]['car'][1],remainingM=upper-upperS,old210='FAIL' if firstZero['n']>release+210 else 'PASS')
info['mineLegs']=legs
def alight(id,index=0):
 n=pressedByStation('exit',id,index)
 here=getframe(n);assert riding(here)and stopped(here,dict(track['stop'])[id])
 assert locked(here,'west')and here['l']['permit']and here['l']['side']=='high'
 still=markers('walk-'+id)[index]['n']
 frame=getframe(still)
 assert berth(frame,id) and frame['released']==[id,True]
 seq=rangeSteps(steps,n,still)
 assert any(q['busy']and not q['riding']for q in seq)
 foot=next(q for q in seq if not q['busy']and q['cap'])
 assert all(q['cap']and not q['busy']and not q['riding']for q in seq if q['n']>=foot['n'])
 assert all(stopped(q,upper)for q in rangeSteps(frames,n,still))
 return dict(request=n,restoredAt=foot['n'],footFirst=foot['p'],released=frame['released'],atSeat=pose(here),stable=pose(frame),
             lastLiftFlag=frame['l']['rider'] if frame['l']else None,groundMissing=[q['n']for q in seq if q['cap']and not q['ground']])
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

if markers('manual-high'):
 chosen=marked('manual-high')
 select=pressed('auto');setAt=pressed(top)
 assert select==pause and select<setAt<chosen
 assert all(stopped(q,upperS) and riding(q)for q in rangeSteps(frames,select,chosen))
 assert top in getframe(setAt)['keys'] and getframe(chosen)['target']==top
 assert clicks('auto')[0]['text']=='手动停靠'and '松岭南站' in clicks(top)[0]['text']
 info['highSelected']=dict(menu=select,pressed=setAt,selected=chosen,hint=getframe(chosen)['out'])
if markers('high-park'):
 hi=marked('high-park')
 legs.append(rail('selected high stop',chosen,hi,upperS,upper,1,'west'))
 assert getframe(hi)['station']==top and riding(getframe(hi)) and stopped(getframe(hi),upper)
 assert len(legs)==4 and abs(info['heldRailM']-(upper-s0))<1e-6 and abs(sum(q['metres']for q in legs)-(upper-s0))<1e-6
 assert all(stopped(v,upper)for v in rangeSteps(frames,legs[-1]['up'],hi))
 assert all(v['car'][2]==0 and abs(v['car'][1]-upper)<.00001 for v in frames if v['n']>=hi)
 assert not [q for q in steps if q['n']>info['up']['settled'] and q['lift'] and abs(q['lift'][4])>1.e-9]
 assert all(q['riding']and q['busy']and not q['cap']for q in rangeSteps(steps,info['boardLow']['seated'],hi))
 info['highPark']=pose(getframe(hi))
 info['aboveRailM']=upper-seam
 info['belowRailM']=seam-s0
 info['parkedFrames']=sum(v['n']>=hi for v in frames)
if markers('high-foot'):
 foot=marked('high-foot')
 off=alight(top)
 assert off['request']==hi and off['restoredAt']<foot and berth(getframe(foot),top)
 assert all(q['riding']and q['busy']and not q['cap']for q in rangeSteps(steps,info['boardLow']['seated'],off['request']))
 assert all(stopped(q,upper)and q['t']['body']==stock for q in frames if q['n']>=hi and q['service'])
 assert all(q['t']['body']==stock for q in frames if q['t'])
 info['alightHigh']=off
 sampled=[q for q in frames if q['phase']=='ride'and not q['coach']]
 horizontal=span([planar(f['p'],body(f))for f in sampled]);height=span([f['p'][1]-body(f)[1]for f in sampled])
 # The original short section was level. Keep its axis tests through the same stopping point.
 flat=[q for q in sampled if q['n']<=pause]
 assert all(abs(planar(q['p'],body(q))-.18)<.001 and abs(q['p'][1]-body(q)[1]-.369)<.001 for q in flat)
 # Both the local seat (-.18,.999,0) and chassis (0,.63,0) rotate with railFrame on the grade.
 expected=math.hypot(.18,.999-.63)
 offsets=[math.dist(q['p'],body(q))for q in sampled]
 err=max(abs(d-expected)for d in offsets)
 assert err<.001
 info['seat']=dict(samples=len(sampled),levelSamples=len(flat),levelAxes='PASS',expectedNormM=expected,
   actualNormM=span(offsets),maxErrorM=err,horizontalOffsetM=horizontal,verticalOffsetM=height)

coachId='m02.ridge-tide.exchange.car.passenger'
yardMine='m02.ridge-tide.exchange.car.mine'
yard=frames[0]['yard']
assert yard['passenger']['id']==coachId and yard['mine']['id']==yardMine and not yard['mine']['moving']
assert len({uid,coachId,yardMine})==3
for q in frames:
 if q['yard']:
  assert q['yard']['mine']==yard['mine']and q['yard']['passenger']==yard['passenger']
  assert q['yard']['platform']==yard['platform']
  assert not any(q['closed'][i]==False for i in range(6))
if markers('slope-lip'):
 lip=marked('slope-lip')
 info['outOfStop']=walkDetail(rangeSteps(steps,foot,lip))
 assert planar(getframe(lip)['p'],[-84.50,29.45,-184.97])<.32
if markers('yard-north'):
 north=marked('yard-north')
 info['yardNorth']=walkDetail(rangeSteps(steps,lip,north))
 assert planar(getframe(north)['p'],[-51,23.2,-230.4])<.43
if markers('exchange'):
 x=marked('exchange');landing=getframe(x)
 assert foot<lip<north<x and 'passenger'in landing['offers']and not landing['service']
 assert landing['yard']['floor']and landing['ground']and landing['cap']and not landing['busy']
 assert all(not f['coach']and f['yard']and f['owner']['cap']and not f['owner']['busy']for f in rangeSteps(frames,foot,x))
 assert not [e for e in events if foot<=e['n']<x and e['event']in ('press','keydown','keyup','yardPress')]
 walks=[e for e in of('walk')if foot<=e['n']<=x]
 info['toDeck']=walkDetail(rangeSteps(steps,north,x))
 transfer=rangeSteps(steps,foot,x)
 assert set(q['layer']for q in transfer)<=set(['L0','L+1'])
 info['transfer']=dict(whole=walkDetail(transfer),xzDirectM=planar(transfer[0]['p'],transfer[-1]['p']),
   heightsM=span([q['p'][1]for q in transfer]),layers=transitions(transfer,lambda q:q['layer']),
   atStart=pose(getframe(foot)),atEnd=pose(landing),offers=landing['offers'],platform=yard['platform'],
   stationCandidate=next(q['n'] for q in rangeSteps(frames,foot,x)if 'passenger'in q['offers']),goals=walks)
 assert info['transfer']['whole']['xz']>110 and info['transfer']['whole']['worstStep']<.20

def yardPress(k):return pressed('yard.'+k)
def train(n):return getframe(n)['coach']
def carPos(c):return [c['body'][k]for k in 'xyz']
def trip(a,b):
 seg=rangeSteps(frames,a,b)
 rr=[f['coach']for f in seg]
 assert all(rr)
 start,end=rr[0],rr[-1]
 travel=end['travel']['totalM']-start['travel']['totalM']
 assert travel>18 and abs(abs(end['s']-start['s'])-travel)<1e-5
 assert end['v']==0 and end['brake']=='brake' and end['legs']==start['legs']+1
 assert all(0<=v['travel']['totalM']-u['travel']['totalM']<.3 for u,v in pairwise(rr))
 assert all(math.dist(carPos(u),carPos(v))<.36 for u,v in pairwise(rr))
 moving=[row for row in seg if abs(row['coach']['v'])>1e-8]
 assert moving and all(r['coach']['point']=='through'and r['coach']['receiver'] and not r['coach']['door'] for r in moving)
 return dict(first=a,last=b,origin=start['berth'],destination=end['berth'],railM=travel,
  bodyPathM=sum(math.dist(carPos(u),carPos(v))for u,v in pairwise(rr)),peakMps=max(abs(c['v'])for c in rr),
  movingFrames=len(moving),finalMps=end['v'],brake=end['brake'],permittedAdvances=end['permitted']-start['permitted'])
def footplate(a,b,sgn):
 span=rangeSteps(steps,a,b);readings=rangeSteps(frames,a,b)
 assert all(q['coach']['door'] and q['coach']['fixed']and q['coach']['v']==0 and q['coach']['brake']=='brake'for q in readings)
 c=train(a)
 edge,sill=c['edge'],c['sill']
 dim=planar(edge,sill);assert abs(dim-.52)<1.e-5
 sx,sz=sill[0]-edge[0],sill[2]-edge[2]
 proj=[((q['p'][0]-edge[0])*sx+(q['p'][2]-edge[2])*sz)/dim for q in span]
 lat=[abs((q['p'][0]-edge[0])*sz-(q['p'][2]-edge[2])*sx)/dim for q in span]
 center=[(q,y)for q,d,y in zip(span,proj,lat)if .05<=d<=dim-.05]
 assert center and max(y for _,y in center)<.25
 assert proj[0]<0<dim<proj[-1] if sgn==1 else proj[-1]<0<dim<proj[0]
 assert all((y-x)*sgn>=-.002 for x,y in pairwise(proj))
 released=[q['n']for q,_ in center if not any(m<q['n']<=n for m,n in touchWindows)]
 driven=[q['n']for q,_ in center if q['n']not in released]
 assert driven
 if released:
  mid=marked('plate-mid')
  assert sgn==1 and released==list(range(mid-11,mid+1))and min(driven)<min(released)<max(released)<max(driven)
  assert all(q['ground']and q['cap']and not q['busy']and not q['wet']for q in rangeSteps(steps,mid-12,mid))
  assert any(e['type']=='pointerup' and e['n']==mid-12 for e in of('stick'))
  assert any(e['type']=='pointerdown' and e['n']==mid for e in of('stick'))
  assert max(planar(q['p'],steps[mid-1]['p'])for q in rangeSteps(steps,mid-11,mid))<.01
 return dict(**walkDetail(span),edge=edge,sill=sill,deckWidthM=dim,centerM=dim-.10,
    strictContinuousStick='FAIL'if released else 'PASS',heldSteps=driven,releasedAtDeliberateStop=released,centerSteps=[q['n']for q,y in center],lateralM=max(y for _,y in center),projections=[proj[0],proj[-1]])
touchWindows=[]
for id,group in groupby(of('stick'),lambda t:t['id']):
 rr=list(group)
 if rr[-1]['type']=='pointerup':
  assert rr[0]['type']=='pointerdown'and all(v['type']=='pointermove'for v in rr[1:-1])
  touchWindows.append((rr[0]['n'],rr[-1]['n']))
if of('yardPress'):
 sig=yardPress('passenger');cf=[f for f in frames if f['n']>sig]
 assert all(f['yard']and not f['coach']for f in frames if f['n']<=sig)
 if cf:
  allcars=[f['coach']for f in cf];vehicle=allcars[0]
  assert all(c['id']==coachId and c['handles']==vehicle['handles'] and c['same']and c['mine']==vehicle['mine']for c in allcars)
  assert all(c['receiver']and not c['shaft']and not c['donor']and not c['blocked']and not c['hold']for c in allcars)
  assert not any(q['service']or q['board']for q in cf)
  assert all(c['phase']!='calling' or (c['deck']and c['seat']['phase']=='walk' and not c['door'])for c in allcars)
  assert all(c['phase']not in ('docked','east')or(c['v']==0 and c['brake']=='brake')for c in allcars)
  assert all(c['phase']not in('outbound','east','inbound')or(c['lock'] and c['seat']['phase']=='seated'and not c['seat']['capsule']and c['point']=='through'and not c['door'] and not c['queued']and not c['charge'])for c in allcars)
  assert all(f['coach']['seat']['phase']=='walk'or (f['owner']['busy']and f['owner']['riding']and not f['owner']['cap'])for f in cf)
  details=dict(id=coachId,handles=vehicle['handles'],storedMine=yard['mine'],tideCart=cart,requested=sig,
   phases=transitions(cf,lambda f:f['coach']['phase']),seats=transitions(cf,lambda f:f['coach']['seat']['phase']),
   frameSamples=len(cf),maxGap=max(c['peakGap']for c in allcars),permitted=allcars[-1]['permitted'])
  info['coach']=details

if markers('coach-park'):
 assert sig==x
 dock=marked('coach-park');on=train(dock)
 assert on['phase']=='docked'and on['deck']and not on['door']and on['legs']==1 and 'deploy' in getframe(dock)['offers']
 idle=checkwalk(rangeSteps(steps,sig,dock));assert idle['xz']<.03
 assert all(f['coach']['deck']and f['coach']['seat']['phase']=='walk'and not f['coach']['door']for f in rangeSteps(frames,sig+1,dock))
 arrival=trip(cf[0]['n'],dock)
 head=vehicle['travel']['totalM']
 assert head>=0 and abs(head+arrival['railM']-on['travel']['totalM'])<1e-6
 details.update(call=sig,atBerth=dock,wait=idle,firstCoachFrame=cf[0]['n'],firstSampleM=head,
   approachFromFirstSample=arrival,emptyM=on['travel']['totalM'])
if markers('open'):
 opened=marked('open')
 plate=train(opened)
 assert yardPress('deploy')>=dock and plate['v']==0 and plate['door']and plate['fixed']and plate['deck']
 assert all(f['coach']['door']and f['coach']['fixed']and f['coach']['v']==0 for f in rangeSteps(frames,yardPress('deploy')+1,opened))
 details['open']=dict(n=opened,foot=plate['foot'],edge=plate['edge'],sill=plate['sill'],stand=plate['stand'])
if markers('cabin-aisle'):
 aisle=markers('cabin-aisle')[0]['n']
 assert train(aisle)['coachFloor']
 details['boardCrossing']=footplate(opened,aisle,1)
if markers('inside'):
 inside=marked('inside')
 assert train(inside)['coachFloor']and train(inside)['seat']['phase']=='walk' and 'sit'in getframe(inside)['offers']
 details['walkToSeat']=walkDetail(rangeSteps(steps,aisle,inside))
if markers('aboard'):
 sat=marked('aboard')
 assert train(sat)['seat']['phase']=='seated'and not train(sat)['seat']['capsule']and train(sat)['door']
 assert train(sat)['legs']==1 and 'depart'in getframe(sat)['offers']
 details['seatAtHome']=dict(sit=yardPress('sit'),seated=marked('coach-seat'),confirmed=sat,pose=getframe(sat)['p'])
if markers('east-end'):
 depart=yardPress('depart');east=marked('east-end')
 assert train(east)['phase']=='east'and train(east)['legs']==2 and train(east)['lock'] and not train(east)['door']
 assert 'return'in getframe(east)['offers']and 'stand' not in getframe(east)['offers']
 details['outbound']=trip(depart,east)
if markers('home-end'):
 turn=yardPress('return');home=marked('home-end')
 assert train(home)['phase']=='docked'and train(home)['legs']==3 and not train(home)['lock']and train(home)['door']
 assert 'stand'in getframe(home)['offers']
 details['inbound']=trip(turn,home)
 details['passengerM']=train(home)['travel']['totalM']-train(depart)['travel']['totalM']
 assert abs(details['passengerM']-sum(details[k]['railM']for k in ('outbound','inbound')))<1.e-6
 assert abs(details['outbound']['railM']-details['inbound']['railM'])<1.e-5
 assert all(q['riding']and q['busy']and not q['cap']for q in rangeSteps(steps,sat,home))
 assert all(not f['service']and not f['keys'] for f in rangeSteps(frames,depart,home))
 moving=[f['coach']for f in rangeSteps(frames,depart,home)if f['coach']['v']!=0]
 assert all(c['lock']and not c['door']and c['receiver']and not c['seat']['capsule'] and c['seat']['phase']=='seated'for c in moving)
 details['lockedMovingFrames']=len(moving)
 details['odometer']=train(home)['travel']
if markers('aisle-free'):
 stand=yardPress('stand');awake=marked('aisle-free')
 assert train(awake)['door'] and train(awake)['seat']['phase']=='walk' and train(awake)['coachFloor']and train(awake)['seat']['capsule']
 assert all(q['riding']and q['busy']and not q['cap']for q in rangeSteps(steps,sat,stand))
 details['stand']=dict(button=stand,stable=awake,pose=getframe(awake)['p'])
if markers('back-deck'):
 ashore=marked('back-deck');outAisle=markers('cabin-aisle')[1]['n']
 assert awake<=outAisle<ashore and train(ashore)['deck']and train(ashore)['door']
 details['walkToDoor']=walkDetail(rangeSteps(steps,awake,outAisle)) if awake!=outAisle else {'xz':0}
 details['leaveCrossing']=footplate(outAisle,ashore,-1)

if markers('continuous-return'):
 extraIn=marked('continuous-entry');extraOut=marked('continuous-return')
 assert ashore<extraIn<extraOut and train(extraIn)['coachFloor'] and train(extraOut)['deck']
 details['continuousWalkIn']=footplate(ashore,extraIn,1)
 details['continuousWalkOut']=footplate(extraIn,extraOut,-1)
 assert all(details[k]['strictContinuousStick']=='PASS'and details[k]['strictAllGround']=='PASS' for k in ('leaveCrossing','continuousWalkIn','continuousWalkOut'))
 assert all(train(v['n'])['seat']['phase']=='walk'and train(v['n'])['v']==0 and train(v['n'])['door']for v in rangeSteps(frames,ashore,extraOut))
if markers('ashore'):
 closedDoor=marked('ashore')
 assert yardPress('retract')==extraOut and train(closedDoor)['deck']and not train(closedDoor)['door']
 assert all(q['ground']and not q['busy']and not q['riding']and q['cap']for q in rangeSteps(steps,ashore,closedDoor))
 assert all(c['v']==0 and c['brake']=='brake'and c['legs']==3 and c['travel']['totalM']==train(home)['travel']['totalM']for c in (f['coach'] for f in frames if f['n']>=home))
 assert [p for _,p in details['phases']]==['calling','docked','outbound','east','inbound','docked']
 assert [p for _,p in details['seats']]==['walk','sit','seated','stand','walk']
 details['leftAtDeck']=dict(n=closedDoor,position=getframe(closedDoor)['p'],owner=getframe(closedDoor)['owner'])

if markers('final-free'):
 finish=marked('final-free');f=getframe(finish)
 assert train(finish)['deck'] and not train(finish)['door']and train(finish)['v']==0 and train(finish)['brake']=='brake'
 assert not f['service']and f['ground']and not f['owner']['busy']and f['owner']['cap']and not f['owner']['riding']
 details['afterRetract']=checkwalk(rangeSteps(steps,closedDoor,finish))
 assert details['afterRetract']['xz']>.5

def verifyActions():
 controls=['L-2','windstars.base.network.tide','board','west','lift','auto',top,'exit']
 named=['passenger','deploy','sit','depart','return','stand','retract']
 assert [e['key']for e in of('press')]==controls+['yard.'+k for k in named]
 assert [e['key']for e in of('yardPress')]==named
 for e in of('yardPress'):
  assert e['key']in e['options']and e['options']==getframe(e['n'])['offers']
  assert e['n']==yardPress(e['key'])
 assert [e['code']for e in of('keydown')]==[e['code']for e in of('keyup')]==['KeyM']+4*['KeyW']
 assert not [e for e in events if e['n']>37 and e['event']in('keydown','keyup')and e['code']=='KeyM']
 assert len(touchWindows)==sum(m['type']=='pointerdown'for m in of('stick'))
 assert len(touchWindows)==sum(m['type']=='pointerup'for m in of('stick'))
 assert all(t['trusted']==False and math.hypot(t['x'],t['z'])<=1.0001 for t in of('stick'))
 for m,n in touchWindows:
  assert m<n and all(q['cap']and not q['busy']for q in rangeSteps(steps,m,n))
  assert any(q['start']<=m<n<=q['n']for q in of('walk'))
 for q in of('walk'):
  assert q['remain']<=q['tol']+.075 and planar(q['p'],[q['x'],0,q['z']])<=q['tol']+.075
  assert getframe(q['n'])['ground']
 assert all(q['n']<x or q['n']>=sig for q in of('press'))
 return dict(buttons=of('press'),keys=[q['code']for q in of('keydown')],pointerEvents=len(of('stick')),pointerPairs=len(touchWindows),
  walkGoals=len(of('walk')),trusted=False)
if of('closed'):
 close=events[-1];end=len(steps)
 assert len(of('closed'))==1 and close['event']=='closed'and close['n']==close['stepCount']==end==frames[-1]['n']
 assert len(frames)==close['frames']and end==6*len(frames)+1 and close['checks']==1
 assert close['steps']==sha(both['physics'])and close['samples']==sha(both['frames'])
 assert len(of('settings'))==len(of('verified-settings'))==1
 assert of('settings')[0]['before']==0 and of('verified-settings')[0]['after']==1
 commands=[q['line']for q in of('command')]
 assert commands[0]=='start'and commands[-1]=='finish'
 assert ('\n'.join(commands)+'\n').encode()==read('commands.txt')
 assert not any(q['line'].startswith(('journal','choose','lift low'))for q in of('command'))
 info['input']=verifyActions()
 info['history']=dict(interruptions=of('interruption'),first=start['before'],closed=close,
  sha256={k:sha(v)for k,v in both.items()},rows={k:len(b.splitlines())for k,b in both.items()},commands=len(commands))
 info['startHeight']=dict(spawn=steps[0]['p'][1]-steps[35]['p'][1],initialLanding=steps[37]['p'][1]-steps[66]['p'][1],
    firstGroundAfterSpawn=next(v['n']for v in steps if v['ground']),firstGroundAfterLanding=next(v['n']for v in steps[37:]if v['ground']))
 info['endPosition']=dict(n=end,p=frames[-1]['p'],layer=frames[-1]['layer'],owner=frames[-1]['owner'],ground=frames[-1]['ground'])
 info['boundaries']=dict(continuousGround='FAIL'if info['strictGround']else 'PASS',coastWithin210=info['coast']['old210'],
   highEmptyRecall='NOT RUN',liftDown='NOT RUN',trustedBrowser='NOT RUN',hardwareFPS='NOT RUN',windows='NOT RUN',android='NOT RUN',
   allSweptClearances='NOT RUN',reload='NOT RUN')

 # Do not infer the active vehicle from a stale station or shaft panel.
 ownership=transitions(steps,lambda q:[q['riding'],q['cap'],q['busy']])
 assert [v for _,v in ownership]==[[False,True,False],[False,False,True],[True,False,True],[False,False,True],[False,True,False],[True,False,True],[False,True,False]]
 assert ownership[2][0]==info['boardLow']['seated'] and ownership[4][0]==off['restoredAt']
 assert ownership[5][0]==yardPress('sit')+1 and yardPress('stand')<ownership[6][0]<=awake
 assert all(not q['busy'] and not q['riding']and q['cap']for q in rangeSteps(steps,off['restoredAt'],yardPress('sit')))
 assert all(q['car'][1]==getframe(hi)['car'][1] and q['car'][2]==0 for q in frames if q['n']>=hi)
 assert all(q['lift'] is None or q['lift'][16]==3019 for q in steps if q['n']>=info['up']['settled'])
 assert all(q['coach'] is None for q in frames if q['n']<=sig)
 assert all(q['n']<=foot or q['key'].startswith('yard.')for q in of('press'))
 assert not of('interruption')
 assert max(q['travel']['maxStepM']for q in allcars)<.05 and not any(q['travel']['lastFault']for q in allcars)
 assert max(q['travel']['maxRemapM']for q in allcars)<.001 and details['maxGap']<.01
 assert len(steps)==17467 and len(events)==719 and len(commands)==86 and len(touchWindows)==27
 assert end==finish and len(clicks('lift'))==1 and len(clicks('board'))==1 and len(clicks('exit'))==1
 assert all(getframe(e['n'])['station']==top for e in clicks('exit'))
 assert all(f['target']==top for f in frames if chosen<=f['n']<legs[-1]['up'] and f['car'][2]>0)
 assert all(q['n']<depart or q['n']>=stand for q in of('stick'))
 info['ownership']={'columns':['mounted','walkingCapsule','busy'],'changes':ownership,
     'tidePanel':transitions(frames,lambda q:q['service']),'tideHandle':stock,'tideService':cart,
     'tideCart':uid,'coachId':coachId,'yardStore':yardMine,
     'footReleased':off['restoredAt'],'coachTakesControl':ownership[5][0],'coachReleases':ownership[6][0]}
 info['milestones']=[[q['n'],q['tag']]for q in of('marker')]
 info['meters']={'mineTrack':info['heldRailM'],'lift':info['up']['shaftM'],
    'walkXZ':info['transfer']['whole']['xz'],'walkXYZ':info['transfer']['whole']['xyz'],
    'coachEmpty':details['emptyM'],'coachPassenger':details['passengerM'],
    'occupiedTrackOnly':info['heldRailM']+details['passengerM']}
 info['retainedExceptions']={'strictGroundFailSteps':info['strictGround'],'coastAt210':pose(getframe(release+210)),
   'firstCrossingHeldEveryCenterStep':details['boardCrossing']['strictContinuousStick'],
   'firstCrossingPause':details['boardCrossing']['releasedAtDeliberateStop']}
 print(json.dumps(info,indent=1,ensure_ascii=False))
