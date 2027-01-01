"""Audit full logs offline. Only the last independent run is eligible. No app, profiles or raw save data required."""
from packlib import *
import lzma,math,itertools
base=Path(__file__).resolve().parent
meta=load(base/'raw.json')
build=load(base/'build.json');launch=load(base/'launcher.json')
assert build['source']==launch['source']and build['manifest']==launch['web']
def parse(index):
 header=meta[index-1];assert header['run']==index
 blocks=[]
 for part in header['parts']:
  raw=(base/part['name']).read_bytes()
  assert len(raw)==part['bytes']and sha(raw)==part['sha256']
  b=lzma.decompress(raw)
  assert b.endswith(b'\n')and sha(b)==part['decoded']and b.count(b'\n')==part['rows']
  blocks.append(b)
 raw=b''.join(blocks)
 assert sha(raw)==header['sha256']and len(raw)==header['bytes']
 rows=[json.loads(l)for l in raw.splitlines()]
 first=rows[0];pin=first['pin']
 assert first['event']=='init'and first['n']==0 and first['empty']and len(rows)==header['lines']and rows[-1]==header['final']
 assert pin['source']==build['source']and pin['web']==build['manifest']and pin['launcher']==launch['launcher']and pin['indexSHA']==build['indexSHA']and pin['driver']==header['driver']
 return rows
early,stale,r=map(parse,(1,2,3))
assert len(meta)==3 and all(t[-1]['event']=='failure'for t in (early,stale))
assert early[-1]['n']==49 and [s['n']for s in early if s['event']=='solve']==list(range(1,49))
assert stale[-1]['n']==3781 and stale[-2]['axis'].startswith('translate(')
assert [s['p']for s in stale if s['event']=='frame'and s['n']in(3763,3781)]==[stale[-2]['p']]*2
assert r[-1]==dict(event='end',n=4087,errors=0,held=-1,retries=0,assets=63)
assert r[0]['pin']['driver']==h(base/'cpu.mjs')
assert not any(t['event']in('failure','retry')for t in r)
def events(k):return [v for v in r if v['event']==k]
def one(k):
 v,=events(k)
 return v
def ranges(x):return [(k,f[0]['n'],f[-1]['n'])for k,g in itertools.groupby(x,key=lambda j:j['seat'])if(f:=list(g))]
sol=events('solve');fs=events('frame')
assert [s['n']for s in sol]==list(range(1,4088))
assert [s['n']for s in fs]==[*range(6,49,6),*range(55,4088,6)]
assert [s['n']for s in sol if s['origin']!='frame']==[49]and sol[48]['origin']=='map'
assert all(0<=t['n']<=4087 and t['n']<=u['n']for t,u in zip(r,r[1:]))
for s in sol:
 n=s['n'];assert s['solver']==[n,n,0] and s['guards']==[7784,5,2] and s['buffers']==[True]*2
 assert s['hp']==100 and s['preset']==2 and s['res']==1
 assert s['busy']==s['mounted']==(3782<=n<=3872)and s['cap']!=s['busy']and not s['calling']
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
assert [e['key']for e in buttons]==['map','windstars.base.network.ore-lift-1','map','navigation','start-guide','yard/passenger','yard/deploy','settings','close','yard/sit','settings','close','yard/stand','yard/retract']
assert [e['n']for e in buttons]==[48,48,2617,2617,2617,2875,3589,3763,3763,3781,3829,3829,3847,4063]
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
assert len(seen)==202 and seen[0]['n']==2881 and seen[-1]['n']==4087
seats=ranges(seen)
assert [s[0]for s in seats]==['walk','sit','seated','stand','walk']
identity=seen[0]['coach'];end=seen[-1]['coach']
assert identity['id']=='m02.ridge-tide.exchange.car.passenger'and seen[0]['car'][0]=='m02.ridge-tide'
assert 18.73<end['total']<18.75
peak=max(abs(f['coach']['v'])for f in seen)
assert 0<peak<=2.4 and identity['total']==0
assert all(a['coach']['total']<=b['coach']['total'] for a,b in zip(seen,seen[1:]))
for f in seen:
 n=f['n'];c=f['coach'];p=c['pass']
 assert c['id']==identity['id']and c['same'] and c['handles']==identity['handles'] and all(c['flags'])
 assert not any(c[k]for k in ('blocked','hold','queued','charge'))and c['mine']==identity['mine']and f['car']==seen[0]['car']and not f['car'][2]
 assert f['cap']==p['capsule']==(f['seat']=='walk') and p['phase']==f['seat']and f['busy']!=f['cap']
 if n<3571:assert f['stage']=='calling' and c['legs']==0 and not c['door'] and f['offer']==['stop']
 else:assert f['stage']=='docked'and c['v']==0 and c['brake']=='brake'and c['legs']==1 and c['berth']=='platform'and c['total']==end['total']
 assert c['door']==(3595<=n<=4063) and c['fixed']==c['door']
 if f['seat']=='seated':assert f['offer']==['stand','depart','vista']and not f['axis']and f['stick']==[-1,0,0]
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
a=walk(79,2617);b=walk(2629,2875);c=walk(3589,3763);d=walk(3877,4045)
assert a>127 and b>7 and c>3 and d>3
summary=dict(source=build['source'],web=build['manifest'],entry=build['index'],entrySHA=build['indexSHA'],launcher=launch['launcher'],singleRun=3,empty=True,host='production callbacks, CPU Three lists and Rapier, no WebGL',
 evidence=meta[2]['sha256'],hostChecks=[dict(run=1,status='observer missed map solve',lastRecorded=48),dict(run=2,status='DOM removeAttribute did not reflect inline style',at=3781)],observed=sol[-1]['n'],frames=len(fs),mapSolve=49,preset=2,dynamic=False,scale=1,actor=[65,28],
 groundFalse=air,strictAllGround='FAIL',afterArrivalAllGround=True,arrival=arrival,buttonCount=len(buttons),stickEvents=len(stick),gestures=len(ids),
 routeHint=hint['hint'],stationHint=station['toast'],approachXZ=a,guideEndXZ=b,boardWalkXZ=c,alightWalkXZ=d,fullSouthGuide='NOT RUN',coach=identity['id'],coachFrames=len(seen),mine=identity['mine'],
 call=2875,dockSample=3571,emptyRecall=end['total'],peakSampleSpeed=peak,doorOpen=3595,plateIn=crossing(3589,3703,1),plateOut=crossing(3955,4045,-1),seat=seats,settings=settings,drift=drift,
 cabin='PASS',platformClosed=True,returnPosition=seen[-1]['p'],release=seen[-1]['stick'],retries=r[-1]['retries'],solverBypass=0,buffers=2,passengerJourney='NOT RUN',trustedBrowser='NOT RUN',hardware='NOT RUN',Android='NOT RUN')
print(text(summary).decode(),end='')
