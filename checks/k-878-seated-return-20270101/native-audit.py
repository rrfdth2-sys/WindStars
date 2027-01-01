"""Audit the complete, single CPU run against the original 878 inventory. Requires Python only."""
from pathlib import Path
import math,hashlib,lzma,json,itertools
if not __debug__:raise SystemExit('enable assertions')
base=Path(__file__).resolve().parent
h=lambda b:hashlib.sha256(b).hexdigest()
read=lambda f:(base/f).read_bytes()
meta=json.loads(read('native-stream.json'));proof=json.loads(read('identity.json'))
chunks=[]
for item in meta['parts']:
 data=read(item['name'])
 assert h(data)==item['sha256']and len(data)==item['size']
 data=lzma.decompress(data);rows=data.splitlines()
 assert h(data)==item['raw']and len(rows)==item['lines']and data.endswith(b'\n')
 assert json.loads(rows[0])['n']==item['start']and json.loads(rows[-1])['n']==item['last']
 chunks.append(data)
raw=b''.join(chunks)
assert h(raw)==meta['raw']=='b96302e6f31287e81af53a8e3c12999e4fe31ae6bb39d26745f15ce4646f7c46'and len(raw)==meta['bytes']
r=[json.loads(l)for l in raw.splitlines()]
assert len(r)==meta['lines']==7952
pin=r[0]['pin'];assert r[0]['empty']and r[0]['event']=='init'and r[0]['n']==0
assert pin['driver']==h(read('cpu.mjs'))and pin['indexSHA']==proof['entrySHA']and pin['launcher']==proof['launcher']
assert proof['player']=='9f78efdfd1883367e07d41b8003871ede28438dc034e4817d6bee4854d60ec1f'
assert pin['source']==proof['source']=='60324d9f6141d3f3eec49150504e12092735899e57c7536342d22e2b51e68041'
assert pin['web']==proof['verifiedWeb']=='4599d12e3a3eeb3afeca38e49fab5e29e6da3d33bab5d6d58dc8f2110919608f'
assert r[-1]==dict(event='end',n=6343,errors=0,held=-1,retries=0,assets=63)
assert not any(t['event']in('failure','retry')for t in r)
def events(k):return [v for v in r if v['event']==k]
def one(k):
 v,=events(k)
 return v
def ranges(x):return [(k,f[0]['n'],f[-1]['n'])for k,g in itertools.groupby(x,key=lambda j:j['seat'])if(f:=list(g))]
sol=events('solve');fs=events('frame')
assert [s['n']for s in sol]==list(range(1,6344))
assert [s['n']for s in fs]==[*range(6,49,6),*range(55,6344,6)]
assert [s['n']for s in sol if s['origin']!='frame']==[49]and sol[48]['origin']=='map'
assert all(0<=t['n']<=6343 and t['n']<=u['n']for t,u in zip(r,r[1:]))
for s in sol:
 n=s['n'];assert s['solver']==[n,n,0] and s['guards']==[7784,5,2] and s['buffers']==[True]*2
 assert s['hp']==100 and s['preset']==2 and s['res']==1
 assert s['busy']==s['mounted']==(3782<=n<=6128)and s['cap']!=s['busy']and not s['calling']
air=[s['n']for s in sol if not s['ground']]
assert air==[1,2,3,50,51,52]
assert all(f['high']and not f['adaptive'] and f['actor']==[65,28]and f['closed']and all(f['closed'])for f in fs)
assert all(not f['driving'] and f['ground'] for f in fs)
assert math.dist(sol[0]['p'][::2],[0,115])<.01 and one('arrival')['layer']=='L0'and one('arrival')['n']==79
def walk(a,b):
 path=[s['p'][::2] for s in sol[a-1:b]]
 assert all(s['ground']and s['cap']and not s['busy'] for s in sol[a-1:b])
 moves=[math.dist(p,q)for p,q in zip(path,path[1:])]
 assert max(moves)<.095
 return sum(moves)
arrival=one('arrival');hint=one('guide');station=one('platform')
assert math.dist(arrival['p'][::2],[-86,-87.55])<.01
buttons=events('press');stick=events('stick')
assert not any(p['trusted']for p in buttons+stick)
assert [e['key']for e in buttons]==['map','windstars.base.network.ore-lift-1','map','navigation','start-guide','yard/passenger','yard/deploy','settings','close','yard/sit','settings','close','yard/depart','yard/return','yard/stand','yard/retract']
assert [e['n']for e in buttons]==[48,48,2617,2617,2617,2875,3589,3763,3763,3781,3829,3829,3847,4987,6103,6319]
assert '银松林站'in buttons[1]['text']and '换乘银岭客车'in buttons[4]['text']and '六境游记'in events('menu')[0]['heading']
assert hint['n']==2629 and '走上银岭站台'in hint['hint'] and '银岭站台 · 可点「召唤客车」'==station['toast']and 'passenger'in station['offer']
assert len(stick)==494 and len(events('walk'))==17
ids=[]
for k,v in itertools.groupby(stick,lambda e:e['id']):
 items=list(v);ids.append(k)
 assert items[0]['type']=='pointerdown'and items[-1]['type']=='pointerup'and all(t['type']=='pointermove' for t in items[1:-1])
 assert all(math.hypot(x['x'],x['z'])<=.951 for x in items)
assert len(set(ids))==len(ids)==17 and all(t['n']>48 for t in stick)
assert all(t['remain']<=t['tol']+.075 for t in events('walk'))
seen=[f for f in fs if f.get('coach')]
assert len(seen)==578 and seen[0]['n']==2881 and seen[-1]['n']==6343
identity=seen[0]['coach'];end=seen[-1]['coach']
assert identity['id']=='m02.ridge-tide.exchange.car.passenger'and seen[0]['car'][0]=='m02.ridge-tide'
assert [s[0]for s in ranges(seen)]==['walk','sit','seated','stand','walk']
stages=[(k,w[0]['n'],w[-1]['n'])for k,x in itertools.groupby(sol[2875:],lambda s:s['train']['phase'])if(w:=list(x))]
assert stages==[('calling',2876,3566),('docked',3567,3847),('outbound',3848,4943),('east',4944,4987),('inbound',4988,6084),('docked',6085,6343)]
def train(n):return sol[n-1]['train']
def pos(t):return [t['body'][k]for k in 'xyz']
assert all(not s['train']for s in sol[:2875])
for s in sol[2875:]:
 n=s['n'];t=s['train'];aboard=3782<=n<=6128;held=3848<=n<=6084
 assert t['tick']==n-1 and t['same']and t['point']=='through'and t['receiver']and not t['donor']and t['shaft']is None
 assert t['mine']==identity['mine'] and not t['hold'] and not t['blocked'] and t['s']==t['total']
 assert t['lock']==held and t['door']==t['fixed']==(3590<=n<=3847 or 6085<=n<=6319)
 assert t['legs']==int(n>=3567)+int(n>=4944)+int(n>=6085)
 assert t['revision']==int(n>=3782)+int(n>=6129)
 assert (t['seat']!='walk')==aboard and s['mounted']==aboard
 if held:assert t['seat']=='seated'and t['peakGap']<.001 and not t['door']and not s['cap']
 if t['phase']in('docked','east'):assert t['v']==0 and t['brake']=='brake'
 if t['v']!=0:assert not t['door']and t['phase']in('calling','outbound','inbound')
 if n>2876:
  prev=train(n-1)
  assert 0<=t['total']-prev['total']<.05
  assert math.dist(pos(t),pos(prev))<.05
  assert t['permitted']-prev['permitted']==int(n<=3566 or 3848<=n<=4944 or 4988<=n<=6085)
assert all(train(n)['berth']=='surface'for n in range(4944,4988))
assert all(train(n)['berth']=='platform'for n in [3567,3847,6085,6103,6343])
for f in seen:
 n=f['n'];c=f['coach'];t=train(n);p=f['panel'];state=p['state']
 assert not p['keys']and p['active']and p['passenger']==f['busy'] and not f['service']and not f['driving']
 assert c['id']==identity['id']and c['same']and all(c['flags'])and c['handles']==identity['handles']and c['mine']==identity['mine']and f['car']==seen[0]['car']and f['car'][2]==0
 assert c['tick']==t['tick']and c['v']==t['v']and c['body']==t['body']and c['lock']==t['lock']and c['door']==t['door']and c['pass']==c['role']
 assert f['seat']==t['seat']==c['pass']['phase']and f['cap']==c['pass']['capsule']==(f['seat']=='walk')
 assert c['queued']==c['charge']==0 and not c['hold']and not c['blocked']and not c['travel']['lastFault']
 assert f['offer']==[k for k,val in state.items()if val[2]]
 if f['busy']:
  assert f['p']==c['passenger']and not f['axis']and f['stick']==[-1,0,0]
 if f['stage']=='calling':assert f['offer']==['stop']and c['deck']
 if f['stage']in ('outbound','inbound','east'):
  assert f['offer']==(['return','vista']if f['stage']=='east'else['stop','vista'])
  assert all(state[k]==[True,True,False]for k in ('stand','sit','deploy','retract','depart'))
  assert c['lock'] and not c['door'] and f['busy']
  if f['stage']=='east':assert p['label']=='东端停稳 · 仅可原车返回'
 if f['stage']=='docked'and f['seat']=='seated':assert f['offer']==['stand','depart','vista']
assert seen[-1]['offer']==['deploy']and end['deck']and not end['door']and end['pass']==dict(phase='walk',revision=2,capsule=True)
assert seen[-1]['stick']==[-1,0,0]and not seen[-1]['axis']
assert [v['label']for v in events('leg')]==['aisle','stand','aisle','foot']
assert all(v['ground']for v in events('leg'))
def crossing(first,last,sign):
 c=next(f['coach']for f in seen if f['coach']['door'])
 e,u=c['edge'][::2],c['sill'][::2];length=math.dist(e,u)
 assert abs(length-.52)<.00001
 dx=(u[0]-e[0])/length;dz=(u[1]-e[1])/length
 strip=[]
 for s in sol[first-1:last]:
  x=s['p'][0]-e[0];z=s['p'][2]-e[1];d=x*dx+z*dz
  if -.08<=d<=length+.08:strip.append([s['n'],d,dx*z-dz*x])
 assert (strip[0][1]<0 and strip[-1][1]>length) if sign==1 else (strip[0][1]>length and strip[-1][1]<0)
 assert all(a[0]+1==b[0]and 0<(b[1]-a[1])*sign<.09 for a,b in zip(strip,strip[1:]))
 assert max(abs(t[2])for t in strip)<.06 and len([t for t in strip if .05<t[1]<length-.05])>=5
 assert all(s['ground']and s['cap']and not s['busy'] for s in sol[strip[0][0]-1:strip[-1][0]])
 return dict(start=strip[0][0],end=strip[-1][0],projectedLength=length,along=strip[0][1],through=strip[-1][1],maxCrossTrack=max(abs(t[2]) for t in strip),centerSamples=sum(.05<t[1]<length-.05 for t in strip))
settings=[];drift=[]
for opened,resumed in zip(events('menu')[1:],events('resume'),strict=True):
 settings.append(opened['label']);drift.append(math.dist(opened['p'],resumed['p']))
 assert opened['title']=='世界设置'and opened['label']==resumed['label']and opened['seat']==resumed['seat'] and opened['cap']==resumed['cap'] and opened['busy']==resumed['busy']
 assert resumed['stick']==[-1,0,0]and not resumed['axis']and resumed['n']==opened['n']+18
assert settings==['aisle','seated']and max(drift)==0
a=walk(79,2617);b=walk(2629,2875);c=walk(3589,3763);d=walk(6133,6301)
assert a>127 and b>7 and c>3 and d>3
for evt in events('key'):assert not evt['trusted']
keys=events('key')
assert len(keys)==6 and len(events('refusal'))==3
denied=[]
for i,(n,stage,code)in enumerate([(3871,'outbound','KeyF'),(4963,'east','KeyW'),(5011,'inbound','KeyF')]):
 down,up=keys[i*2:i*2+2];v=events('refusal')[i]
 assert down['code']==up['code']==code and down['scene']==up['scene']==stage and down['n']==n and up['n']==n+12
 assert down['type']=='keydown'and down['prevented']and up['type']=='keyup'
 assert v['n']==n+24 and v['stage']==stage and v['locked']and v['seat']=='seated'and not v['service']
 span=sol[n-1:n+24]
 assert all(s['busy']and not s['cap']and s['train']['phase']==stage and s['train']['lock'] and not s['train']['door'] for s in span)
 delta=train(n+24)['total']-train(n)['total']
 if stage=='east':assert delta==0 and all(s['train']['v']==0 for s in span)
 else:assert delta>0 and all(s['train']['v']>0 for s in span)
 denied.append(dict(phase=stage,key=code,pressed=n,released=n+12,checkedAt=n+24,consumed=True,odometerChange=delta,speed=[train(n)['v'],train(n+24)['v']],offered=v['offer']))
def trip(first,last,passenger):
 span=sol[first-1:last];ts=[v['train']for v in span];start=ts[0];stop=ts[-1]
 travelled=stop['total']-start['total']
 assert abs(travelled-18.73928984933547)<1e-6
 assert start['v']==stop['v']==0 and stop['brake']=='brake'and stop['legs']==start['legs']+1
 body=sum(math.dist(pos(u),pos(v))for u,v in itertools.pairwise(ts))
 assert abs(body-travelled)<.0001
 peak=max(abs(t['v'])for t in ts)
 assert 0<peak<=(1.2 if passenger else 2.4)
 if passenger:
  assert all(s['busy']and s['mounted']and not s['cap']and s['train']['seat']=='seated' for s in span)
  assert all(t['lock']and not t['door']and t['point']=='through'for t in ts if abs(t['v'])>0)
  assert stop['permitted']-start['permitted']==last-first
  assert math.dist(span[0]['p'],span[-1]['p'])>18
  assert max(math.dist(u['p'],v['p'])for u,v in itertools.pairwise(span))<.024
 else:assert all(s['cap']and not s['busy'] for s in span)and max(math.dist(span[0]['p'],s['p'])for s in span)<.002
 return dict(first=first,last=last,origin=start['berth'],destination=stop['berth'],railM=travelled,bodyM=body,peakMps=peak,
  nonzeroSteps=sum(t['v']!=0 for t in ts),permittedDelta=stop['permitted']-start['permitted'],finalSpeed=stop['v'],brake=stop['brake'],atEnd=pos(stop))
empty=trip(2876,3567,False);out=trip(3847,4944,True);back=trip(4987,6085,True)
assert math.dist(pos(train(6085)),pos(train(3847)))==0 and math.dist(sol[3846]['p'],sol[6084]['p'])==0
assert math.dist(pos(train(4944)),pos(train(2876)))<.001
assert all(t['label']in ('aisle','seated')for t in events('resume'))
assert all(train(n)['lock']and not train(n)['door']for n in range(4944,4988))
assert end['travel']['motion83']['liveSteps']==end['permitted']==2886 and end['travel']['motion83']['surveyMiss']==0
assert end['travel']['motion83']['unavailable']==0 and end['travel']['maxStepM']<.05
assert all(w['ground']for w in sol[52:])
result=dict(source=pin['source'],web=pin['web'],player=proof['player'],driver=pin['driver'],raw=meta['raw'],
 singleCPUProcess=True,callbackTrust=False,gpu=False,fresh=True,high=True,adaptive=False,actor=[65,28],solves=len(sol),frames=len(fs),
 controls=dict(menuAndYard=len(buttons),stickGestures=len(ids),stickEvents=len(stick),keys=len(keys)),
 mapSolve=49,landing=arrival['p'],stationApproachXZ=a,guideEndXZ=b,guide=hint['hint'],platform=station['toast'],
 stepsNotGrounded=air,strictAllGround='FAIL',settledThroughEnd=True,guard=[7784,5,2],solverBypass=0,buffers=2,foothillRetries=0,
 call=2875,empty=empty,coach=identity['id'],sameCoachFrames=len(seen),perStepCoach=len(sol[2875:]),tide=seen[0]['car'],yardMine=identity['mine'],
 boardWalkXZ=c,plateIn=crossing(3589,3703,1),aisleAndSeatSettings=settings,drifts=drift,phaseWindows=stages,seats=ranges(seen),
 depart=3847,outbound=out,eastSealedSteps=44,eastOptions=one('east')['buttons'],inbound=back,loadedRailM=out['railM']+back['railM'],
 loadedMovingSteps=out['nonzeroSteps']+back['nonzeroSteps'],sealedFrames=sum(f['coach']['lock']for f in seen),peakSeatGap=end['peakGap'],refused=denied,
 odometer=end['travel'],home=6085,stand=6103,restoredFootCapsule=6129,offWalkXZ=d,plateOut=crossing(6211,6301,-1),
 ashore=6301,retract=6319,final=6343,finalPosition=fs[-1]['p'],door=end['door'],nextAction=seen[-1]['offer'],recovered=True,
 status='PASS / occupied CPU return',fullTwoVehicleRoute='NOT RUN',hardware='NOT RUN')
print(json.dumps(result,ensure_ascii=False,indent=1))
