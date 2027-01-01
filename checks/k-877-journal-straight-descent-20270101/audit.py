"""Offline acceptance for a single unspliced 877 session. All values come from the submitted trace."""
from pathlib import Path
import json,hashlib,sys,lzma,math,subprocess
from itertools import pairwise,groupby
if not __debug__:raise SystemExit('Python assertions must be enabled')
here=Path(__file__).resolve().parent
def sha(b):return hashlib.sha256(b).hexdigest()
def read(name):return (here/name).read_bytes()
def get(name):return json.loads(read(name))
def span(xs):return [min(xs),max(xs)]
def rows(blob):return list(map(json.loads,blob.splitlines()))
def earlier():
 data=get('earlier.json');binary=lzma.decompress(read('earlier.jsonl.xz'))
 assert sha(binary)==data['rawSHA']
 for it,item in zip(data['logs'],rows(binary),strict=True):
  assert it['id']==item['id'] and not it['includeInMainRun']
  previous=subprocess.run(['patch','--silent','--output=-',str(here/'trip.mjs')],input=item['reverse'].encode(),stdout=subprocess.PIPE,check=True).stdout
  assert sha(previous)==it['driver']
  for k,z in it['files'].items():
   assert sha(item[k].encode())==z['sha'] and len(item[k].splitlines())==z['rows']
  assert rows(item['trip'])[0]['pin']['driver']==it['driver']
  assert all(not r['riding'] or it['id']=='a4'for r in rows(item['physics']))
  assert all(r['lift']==None or r['lift'][16]==0 for r in rows(item['physics']))
 return {v['id']:v['files']['physics']['rows']for v in data['logs']}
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
 a0=earlier()
 both={k:stream(k)for k in ['trip','physics','frames']}
else:
 # Also accept completed raw files before compression.
 assert len(sys.argv)==3 and sys.argv[1]=='--prefix'
 live=Path(sys.argv[2])
 both={k:(live/(k+'.jsonl')).read_bytes()for k in ['frames','physics','trip']}
 assert all(b.endswith(b'\n')for b in both.values())
 a0={}
events,steps,frames=[rows(both[k])for k in ['trip','physics','frames']]
assert events[-1]['event']=='closed', 'incomplete run'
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
 assert math.dist(f['p'],q['p'])<.0001 and f['cap']==q['cap'] and f['busy']==q['busy']
 assert f['q']==2 and not f['adaptive'] and f['bones']==65 and f['clips']==28 and f['hp']=='100%'
 assert f['port']==[True,'m02.ridge-link.run.end','m02.ridge-link.saddle.limit']
 assert f['buffers']==[True,True]and f['closed']==[True]*6
 assert f['car'][0]==cart and f['peers']==peer and abs(f['car'][2])<=1.15001
 if f['service']or f['car'][2]or f['busy']:
  assert active(f)and f['t']['body']==stock
 else:assert f['phase']=='walk'and not f['busy']
 if f['phase']=='ride':assert riding(f)
 if f['sw']:
  sw=f['sw'];j=sw['real']
  assert not sw['denied']
  if j['moving']:assert not sw['authorized']and j['locked']==None and not j['proved']and not j['occupied'] and f['car'][2]==0
  if j['occupied']:assert locked(f,'west')
assert berth(getframe(marked('berth')),bottom)
info=dict(source=original['source'],web=original['manifest'],player=original['delivery'],frameSamples=len(frames),steps=len(steps),otherRuns=a0,soleMapSolve=37,landed=steps[36]['p'],body=stock,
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
if markers('lift-low'):info['down']=lift('low')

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
legs.append(rail('signal to low deck',marked('locked-west'),clicks('lift')[0]['n'],point,seam,1,'west'))
if markers('upper-rest')and len(clicks('lift'))==2:
 stop=marked('upper-rest')
 far=getframe(stop);topS=far['car'][1]
 assert topS>track['highPort']+1.2 and topS<upper and not far['station']
 assert far['l']['side']=='high'and not far['l']['ready']and 'lift'not in far['keys']
 legs.append(rail('leave high deck',marked('lift-high'),stop,seam,topS,1,'west'))
 release=legs[-1]['up']
 samples=rangeSteps(frames,release,stop)
 zero=next(q for q in samples if stopped(q,topS))
 # The short host watch failed. Keep the failure, then verify the neutral extension.
 timed=[v for v in of('interruption')if v['n']<=stop]
 assert timed==[dict(event='interruption',n=release+210,line='leave-deck',err='Error: timeout upper brake',where=timed[0]['where'])]
 assert release<timed[0]['n']<zero['n']<stop
 assert not [e for e in events if release<e['n']<stop and e['event'] in ('press','keydown','keyup','stick')]
 assert all(stopped(f,topS)for f in samples if f['n']>=zero['n'])
 assert all(u['car'][2]+1e-6>=v['car'][2]for u,v in pairwise(samples))
 info['upperBrake']=dict(watch='FAIL at 210 steps',failedObservation=pose(getframe(release+210)),continuedSameProcess=True,
  release=pose(getframe(release)),firstObservedStop=pose(zero),heldTo=stop,stepsToObservedStop=zero['n']-release,simSecondsToObservedStop=(zero['n']-release)/60,
  coastM=topS-samples[0]['car'][1],beyondHighPortM=topS-track['highPort'],toStationM=upper-topS)
 legs.append(rail('return onto high deck',stop,clicks('lift')[1]['n'],topS,seam,-1,'west'))
info['rail']=legs

def alight(id,index=0):
 n=pressedByStation('exit',id,index)
 here=getframe(n);assert riding(here)and stopped(here,dict(track['stop'])[id])
 assert locked(here,'main')and here['l']['permit']and here['l']['side']=='low'
 still=markers('walk-'+id)[index]['n']
 frame=getframe(still)
 assert berth(frame,id) and frame['released']==[id,True]
 seq=rangeSteps(steps,n,still)
 assert any(q['busy']and not q['riding']for q in seq)
 foot=next(q for q in seq if not q['busy']and q['cap'])
 assert all(q['cap']and not q['busy']and not q['riding']for q in seq if q['n']>=foot['n'])
 assert all(stopped(q,s0)for q in rangeSteps(frames,n,still))
 return dict(request=n,restoredAt=foot['n'],footFirst=foot['p'],released=frame['released'],atSeat=pose(here),stable=pose(frame),
             lastLiftFlag=frame['l']['rider'] if frame['l']else None,groundMissing=[q['n']for q in seq if q['cap']and not q['ground']])
if markers('lift-low'):
 assert len(clicks('lift'))==2 and 'up'in info and 'down'in info
 assert abs(info['down']['shaftM']+info['up']['shaftM'])<1e-6
 info['verticalTotalM']=sum(abs(info[k]['shaftM'])for k in ['up','down'])
 info['verticalSolves']=sum(info[k]['moving']for k in ['up','down'])
 assert info['verticalSolves']==6038
if markers('locked-main'):
 info['mainTurn']=moveSwitch('main')
 back=pressed('main')
 legs.append(rail('low deck to signal',marked('lift-low'),back,seam,point,-1,'west'))
 q=getframe(back)['reverse']
 assert q['brake']=='brake'and q['observations']==1 and q['v']==0 and abs(q['s']-track['reverseSignal'])<1.e-5
 info['reverseGuard']=dict(q,firstObserved=next(v['n']for v in frames if v['reverse']))
if markers('low-park'):
 legs.append(rail('signal to berth',marked('at-home-signal'),marked('low-park'),point,s0,-1,'main'))
 assert abs(sum(v['metres']for v in legs)-info['heldRailM'])<1e-6
 assert info['heldRailM']>2*(seam-s0)
 assert len(legs)==6 and len(markers('upper-rest'))==1
 assert abs(getframe(marked('low-park'))['t']['travel'])<1e-6
 info['combinedM']=info['verticalTotalM']+info['heldRailM']
if markers('low-foot'):
 off=alight(bottom)
 info['alightLow']=off
 assert not [v for v in rangeSteps(steps,info['boardLow']['seated'],off['request']) if not v['riding']or not v['busy']or v['cap']]
 assert len({f['t']['body']for f in frames if f['t']})==1
 assert all(stopped(f,s0)and locked(f,'main')for f in frames if f['n']>=marked('low-park')and f['service'])
 assert all(abs(f['car'][1]-s0)<1e-6 and f['car'][2]==0 for f in frames if f['n']>=marked('low-park'))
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
if markers('fork'):
 fork=marked('fork')
 pedestal=marked('low-foot')
 reached=getframe(fork)
 assert reached['layer']=='L-2' and planar(reached['p'],[-106,-26,-160])<.48 and not reached['service']
 info['toFork']=walkDetail(rangeSteps(steps,pedestal,fork))
 assert info['toFork']['xz']>54

if markers('recorded'):
 young,watch,badge,done=map(marked,('young','watch','badge','recorded'))
 first,second=of('guide')
 assert fork==first['n']<young<watch<badge<second['n']<done
 assert first['title']=='悬瀑望台 · 菌檐垂露'and '沿北壁寻露'in first['offered'][0]
 assert second['title']=='已收录 · 一滴过双檐'and '再访双檐'in second['offered'][0]
 before,after=first['before'],second['before']
 journal='windstars.base.journal.cascade'
 assert before['visits']==['windstars.base.network.tide']and after['visits']==before['visits']+['windstars.base.network.cascade',journal]
 assert before['sha']!=after['sha']and before['layer']==after['layer']=='L-2'
 assert all(before[k]==after[k]for k in ('stars','quests','items','unlocked','mirror','navigation','keys','quality'))
 def hint(first,last,text):
  fr=next(v for v in rangeSteps(frames,first,last) if text in v['hint'])
  return [fr['n'],fr['hint']]
 seen=[hint(fork,young,'沿干路找幼菌'),hint(fork,young,'站稳看北壁'),hint(young,young,'顺着菌群找双檐'),
       hint(young,watch,'看水珠落到下一层菌盖'),hint(watch,watch,'沿干路回岔口'),hint(badge,badge,'已收录 · 一滴过双檐')]
 assert all(q['layer']=='L-2'for q in rangeSteps(steps,fork,done))
 assert all(planar(getframe(n)['p'],p)<d for n,p,d in [(young,[-100.2,-26,-160],.84),(watch,[-96.8,-26,-160],.84),(badge,[-106,-26,-160],1.18)])
 assert len(of('interruption'))==2
 missed=of('interruption')[1]
 assert missed['line']=='until 顺着菌群 23'and missed['err']=='Error: timeout 顺着菌群'
 assert first['n']<missed['n']<young
 paused=rangeSteps(steps,missed['n'],young)
 assert not [e for e in events if missed['n']<=e['n']<young and e['event']in ('keydown','keyup','press','stick')]
 assert max(planar(q['p'],paused[0]['p'])for q in paused)<.01
 info['journal']=dict(walk=checkwalk(rangeSteps(steps,fork,done)),hints=seen,watchTimeout=missed,
    before=first,after=second,positions=[pose(getframe(n))for n in [young,watch,badge]],readBack=done)
 info['outboundAndNote']=walkDetail(rangeSteps(steps,pedestal,done))
if markers('found-again'):
 returned=marked('found-again')
 assert berth(getframe(returned),bottom)
 info['walkBack']=walkDetail(rangeSteps(steps,done,returned))
 info['onFootBetweenRides']=walkDetail(rangeSteps(steps,pedestal,returned))
if markers('home-free'):
 assert len(clicks('board'))==2 and len(clicks('exit'))==2
 again=boarding(bottom,1);left=alight(bottom,1);end=marked('home-free')
 assert returned==again['at']<again['seated']<left['request']<left['restoredAt']<end
 assert berth(getframe(end),bottom)
 assert all(q['riding']and not q['cap']and q['busy']for q in rangeSteps(steps,again['seated'],left['request']))
 info['secondBoard']=again
 info['secondExit']=left
 info['final']=pose(getframe(end))

if of('closed'):
 assert len(of('closed'))==1 and events[-1]['event']=='closed' and end==len(steps)==frames[-1]['n']
 close=events[-1]
 assert len(frames)==close['frames'] and len(steps)==close['stepCount']==close['n']
 assert close['steps']==sha(both['physics'])and close['samples']==sha(both['frames'])
 assert close['checks']==1 and close['storage']['region']=='windstars.base.network.tide-hall'
 assert all(after[k]==close['storage'][k]for k in ('layer','quality','keys','navigation','visits','stars','items','quests','unlocked','mirror'))
 assert close['storage']['visits'].count(journal)==1
 assert len(of('settings'))==len(of('verified-settings'))==1
 assert of('settings')[0]['before']==0 and of('verified-settings')[0]['after']==1
 assert len(steps)==15643 and len(frames)==2607 and len(events)==626
 assert [e['key']for e in of('press')]==['L-2','windstars.base.network.tide','board','west','lift','lift','main','exit','wayNavigate','cascade','wayNavigate','close','board','exit']
 keys=['KeyM']+['KeyW']*3+['KeyS']*3+['KeyM']*2
 assert [k['code']for k in of('keydown')]==[k['code']for k in of('keyup')]==keys
 assert [(k['n'],k['code'])for k in of('keydown')if k['code']=='KeyM']==[(36,'KeyM'),(fork,'KeyM'),(second['n'],'KeyM')]
 commands=[e['line']for e in of('command')]
 assert commands[0]=='start'and commands[-1]=='finish'
 assert ('\n'.join(commands)+'\n').encode()==read('commands.txt')
 assert len(of('walk'))==23 and len(of('stick'))==468
 walks=[]
 for leg,(pointer,u) in zip(of('walk'),groupby(of('stick'),lambda q:q['id']),strict=True):
  r=list(u)
  assert r[0]['type']=='pointerdown'and r[-1]['type']=='pointerup'and all(q['type']=='pointermove'for q in r[1:-1])
  assert r[0]['n']==leg['start']and r[-1]['n']<=leg['n']
  assert leg['remain']<=leg['tol']and planar(leg['p'],[leg['x'],0,leg['z']])<=leg['tol']
  assert all(q['cap']and not q['busy']for q in rangeSteps(steps,leg['start'],leg['n']))
  assert all(math.hypot(q['x'],q['z'])<=1.0001 for q in r)
  walks.append([pointer,leg['start'],leg['n'],leg['x'],leg['z'],leg['remain']])
 assert all(v['phase']!='ride'or v['t']['body']==stock for v in frames)
 sampled=[q for q in frames if q['phase']=='ride']
 horizontal=span([planar(f['p'],body(f))for f in sampled])
 height=span([f['p'][1]-body(f)[1]for f in sampled])
 assert all(abs(r-.18)<.001 for r in horizontal)and all(abs(r-.369)<.001 for r in height)
 info['seat']=dict(samples=len(sampled),horizontalOffsetM=horizontal,verticalOffsetM=height)
 info['startHeight']=dict(spawn=steps[0]['p'][1]-steps[35]['p'][1],initialLanding=steps[37]['p'][1]-steps[66]['p'][1],
        firstGroundAfterSpawn=next(v['n']for v in steps if v['ground']),firstGroundAfterLanding=next(v['n']for v in steps[37:]if v['ground']))
 info['bounds']=dict(continuousGround='FAIL' if info['strictGround']else'PASS',
    upper210='FAIL',look23='FAIL',highStationPickup='NOT RUN',otherTrainTransfer='NOT RUN',
    chromium='NOT RUN',android='NOT RUN',hardwareFPS='NOT RUN',profileRestart='NOT RUN',fullDynamicClearance='NOT RUN')
 info['input']=dict(trusted=False,commands=len(commands),keyPairs=len(keys),buttons=of('press'),pointerEvents=len(of('stick')),legs=walks)
 info['history']=dict(interruptions=of('interruption'),first=start['before'],closed=close,
  sha256={k:sha(v)for k,v in both.items()},rows={k:len(b.splitlines())for k,b in both.items()})
 print(json.dumps(info,ensure_ascii=False,indent=1))
