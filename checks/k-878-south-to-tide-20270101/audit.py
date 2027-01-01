"""Verify the original candidate module run. Stream all steps in order, retaining only selected milestones."""
from pathlib import Path
import json,hashlib,sys,lzma,math
from itertools import pairwise,groupby
if not __debug__:raise SystemExit('Python assertions must be enabled')
here=Path(__file__).resolve().parent
def sha(b):return hashlib.sha256(b).hexdigest()
def read(name):return (here/name).read_bytes()
def get(name):return json.loads(read(name))
def span(xs):return [min(xs),max(xs)]
def changed(seq,n,v):
 if not seq or seq[-1][1]!=v:seq.append([n,v])
def pose(q):return {k:q[k]for k in ('n','p','phase','ground','cap','busy','station','car','keys','out')}
def body(f):
 q=f['t']['position'];return [q[k]for k in 'xyz']
def planar(a,b):return math.dist(a[::2],b[::2])
def extend(r,v):
 r[0]=min(r[0],v);r[1]=max(r[1],v)
assert len(sys.argv)==1 or len(sys.argv)==3 and sys.argv[1]=='--raw' or len(sys.argv)==4 and sys.argv[1]=='--checkpoint'
archive=len(sys.argv)==1
checkpoint=int(sys.argv[3])if len(sys.argv)==4 else None
if checkpoint:assert 4813<=checkpoint and checkpoint%6==1
catalog=get('streams.json')if archive else {}
hashes={};counts={}
def source(k):
 if archive:
  for c in catalog[k]['chunks']:
   p=here/c['file']
   assert p.is_file()and p.parent==here and not p.is_symlink() and p.name.startswith(k+'-')
   assert p.stat().st_size==c['bytes']and sha(p.read_bytes())==c['sha']
   total=rows=0;d=hashlib.sha256()
   with lzma.open(p,'rb')as fh:
    for b in fh:
     if not rows:assert json.loads(b)['n']==c['lo']
     d.update(b);rows+=1;total+=len(b);yield b
   assert json.loads(b)['n']==c['hi']and d.hexdigest()==c['rawSHA']and total==c['size']and rows==c['rows']
 else:
  with (Path(sys.argv[2])/(k+'.jsonl')).open('rb')as fh:yield from fh
def records(k):
 d=hashlib.sha256();total=rows=0
 for b in source(k):
  if checkpoint and not b.endswith(b'\n'):break
  assert b.endswith(b'\n')
  r=json.loads(b)
  if checkpoint and r['n']>checkpoint:break
  total+=len(b);rows+=1;d.update(b)
  yield r
 hashes[k]=d.hexdigest();counts[k]=rows
 if archive:
  c=catalog[k];assert c['sha']==hashes[k]and c['bytes']==total and c['rows']==rows
identity=get('identity.json')
assert sha(read('identity.json'))=='426c500c93b4a4b407558aa15f3b8ce731f91948bf2b73975b13c1f47194f8be'
assert identity['web']=='781bdc8e9b83e1d8d3b1b0cc7d8eeadac86451729c1a91cbcfea27db0089ac62'
assert identity['source']=='5cb5bdcd19431db0ccfe3d9c0e7ce5f7bf16382f828192f9c4afca26a22bb219'
assert identity['sameArt']==70 and identity['files']==878 and identity['webFiles']==101 and identity['same']==876
for k,p in [('route','route.txt'),('runner','run.py'),('driver','trip.mjs')]:assert sha(read(p))==identity[k]
events=list(records('trip'))
assert len(events)<4000 and all(a['n']<=b['n']for a,b in pairwise(events))
def of(t):return [e for e in events if e['event']==t]
def one(t):v,=of(t);return v
def marks(t):return [q['n']for q in of('marker')if q['tag']==t]
def marker(t):n,=marks(t);return n
def press(t):n,=[e['n']for e in of('press')if e['key']==t];return n
new=one('new')
assert new==events[0]and new['n']==0 and new['before']=={'keys':[]}
pin=new['pin']
assert all(pin[k]==identity[k]for k in ['source','web','launcher','index','indexSHA','driver'])
assert pin['commands']==identity['route']
assert pin['env']=='304ee553e39b6feb175edadd704b31c33a0444ad9e42dec308055158f496ee7e'
assert new['observed']=='65b6e819c340438e2acd2260791d90dc79104c073b7297d1960f3eb65c369409'
assert one('verified-settings')==dict(event='verified-settings',n=0,checks=1,q=2,adaptive=False)
assert not any(e['trusted']for e in events if 'trusted'in e)
commands=[q['line']for q in of('command')]
planned=read('route.txt').decode().splitlines()
assert commands==planned[:len(commands)]
actions=['windstars.base.network.ore-lift-1','map','navigation','home','call','board','lift','main','exit']
buttons=of('press')
assert [v['key']for v in buttons]==actions[:len(buttons)]
assert buttons[0]['n']==36 and '银松林站'in buttons[0]['text']
assert marker('at-forest')==press('home')==67
assert one('menu')['panel']and one('guide')['enabled']and '松岭南站 · 东坡绕行'in one('guide')['toast']
call=press('call')
assert call==marker('origin-low')==marker('south')==4807
assert buttons[4]['text']=='召唤潮汐矿车'
closed=bool(of('closed'))
if closed:assert one('closed')==events[-1]and not of('failure')and not of('interruption')
pointers=[]
for finger,g in groupby(of('stick'),lambda v:v['id']):
 z=list(g)
 assert z[0]['type']=='pointerdown'and z[-1]['type']=='pointerup'and all(v['type']=='pointermove'for v in z[1:-1])
 assert all(not v['trusted']and math.hypot(v['x'],v['z'])<=.96 for v in z)
 a,b=z[0]['n'],z[-1]['n']
 assert a<b and (b<=call or marks('low-foot')and a>=marker('low-foot'))
 assert any(w['start']<=a<b<=w['n']for w in of('walk'))
 pointers.append([finger,a,b])
assert len(set(t[0]for t in pointers))==len(pointers)
for w in of('walk'):assert w['remain']<=w['tol']+.075
keys=[e for e in events if e['event']in ['keydown','keyup']]
order=[(t,k)for k in ['KeyM','KeyS','KeyS','KeyS'] for t in ['keydown','keyup']]
assert [(e['event'],e['code'])for e in keys]==order[:len(keys)]
assert not [z for z in keys if z['code']=='KeyS'and z['n']<call]
bottom='m02.tide-ledge.b'
top='m02.silver-ridge.a'
cart='m02.ridge-tide'
uid=cart+'.loaded'
track=one('route')['layout']
s0,point,seam,rise=[track[k]for k in ['home','signal','deck','rise']]
upper=dict(track['stop'])[top]
assert abs(s0-1.8)<1e-6 and abs(seam-36.0833076)<1e-6 and abs(rise-58.4351948)<1e-6 and abs(point-2.55)<1e-6 and abs(upper-131.100346)<1e-6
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
wanted={6,36,67,call,*[e['n']for e in of('marker')+buttons+keys+of('walk')]}
panel={};walk=0;after=0;worst=0;meters={};activeSpan=[1e9,-1];totalSpan=[1e9,-1]
air=[];phases=[];owners=[];calling=[];states=[];blocks=[];gates=[];switching=[];headings=[];station=[]
moving={};motionSteps=0;firstStop=None;firstPermit=None;last=None;lastf=None;stock=None;backStop=None;released=None
railSum=[0.,0.];waiting=0.;maxSpeed=0.;oldY=None;lastCount=0;arrival=None;firstWait=None;firstCall=None
fseq=records('frames');f=next(fseq,None);nf=0
def inputStep(k,fallback=None):
 v=[r['n']for r in buttons if r['key']==k]
 return v[0]if v else fallback
def stageStep(k,fallback=None):
 return marker(k)if marks(k)else fallback
liftPress=inputStep('lift');liftDone=stageStep('lift-low',math.inf)
turnPress=inputStep('main');turnDone=stageStep('locked-main',math.inf)
exitPress=inputStep('exit');exitDone=stageStep('walk-'+bottom,math.inf)
deckCheck=dict(steps=0,frames=0,peakRailMps=0.,maxBodyError=0.,maxBodyShift=0.,maxPlayerError=0.,maxPlayerShift=0.,maxSignedTravelDelta=0.,movingGates=0,movingPins=0,movingPermit=0)
for k in keys:
 if k['event']=='keyup' and k['code']=='KeyS'and (closed or not checkpoint or k['n']+6<=checkpoint):wanted.add(k['n']+6)
startFoot=marker('low-foot')if marks('low-foot')else None
for q in records('physics'):
 n=q['n'];assert n==(last['n']+1 if last else 1)
 assert q['origin']==('map'if n==37 else'loop')
 assert q['step']==1/60 and q['hp']==100 and q['q']==2 and q['res']==1 and not q['wet']and not q['coach']
 assert q['solver']==[n,n,0]and q['buffers']==[True,True]and q['guards']==[7784,5,2]and q['fallback']==['',0]
 assert (not q['busy'])==q['cap']
 if q['cap']and not q['ground']:air.append(n)
 if n<=call:assert q['cap']and not q['busy']and not q['riding']and not q['calling']
 if q['riding']:assert q['busy']and not q['cap']and not q['calling']
 if q['calling']:
  assert not q['riding']and not q['busy']and q['cap']and q['ground']and n>call and q['call'][0]
  waiting=max(waiting,math.dist(q['p'],panel[call]['p']))
 if n==37:land=q['p'];assert planar(land,[-86,9.3,-87.55])<.1
 if last and n!=37:
  st=math.dist(last['p'],q['p']);worst=max(worst,st)
  assert st<.48
  if 67<n<=call:
   assert q['ground']and st<.2
   walk+=planar(last['p'],q['p'])
  if startFoot and n>startFoot:
   assert q['cap']and not q['busy']and not q['calling']
   after+=planar(last['p'],q['p'])
 extend(activeSpan,q['active'])
 changed(owners,n,[q['riding'],q['cap'],q['busy']]);changed(calling,n,q['calling'])
 l=q['lift']
 if l:
  assert l[13]==[True,True]and not l[17]and l[0]not in ['fault','emergencyBrake']
  changed(states,n,[l[0],l[1],l[5],l[6],l[9]])
  if released and n>=released:assert l[16]==6038 and l[1]=='low'
  changed(gates,n,[l[14],l[15],l[18]])
  if oldY!=None:assert abs(l[2]-oldY-l[4])<.00001
  oldY=l[2]
  if liftPress and liftPress<=n<=liftDone:
   assert q['riding']and q['busy']and not q['cap']and l[7]and l[8]=='brake'and l[12]and abs(l[11]-seam)<1e-5
   if l[0]!='dock':assert not l[5]and not l[6]and l[9]=='deck'and l[10]==uid
   deckCheck['steps']+=1
   if n==liftPress:originPosition=q['p'];originY=l[2]
   deckCheck['maxPlayerError']=max(deckCheck['maxPlayerError'],abs(q['p'][1]-originPosition[1]-(l[2]-originY)))
   deckCheck['maxPlayerShift']=max(deckCheck['maxPlayerShift'],planar(q['p'],originPosition))
  if abs(l[4])>1e-9:
   motionSteps+=1
   deckCheck['movingGates']+=int(any(l[14]))
   deckCheck['movingPins']+=int(any(l[15]))
   deckCheck['movingPermit']+=int(l[5])
   assert abs(l[4])<.021 and l[0]in ['transfer','landing']
   assert not l[5]and not l[6]and l[8:11]==['brake','deck',uid]
   assert l[12]and not any(l[14])and not any(l[15])and abs(l[11]-seam)<1e-5
   if l[4]>0:
    sign='emptyUp';assert q['calling']and not l[7]and q['call']==[True,True,[True,True],True,True]
   else:
    sign='loadedDown';assert l[7]and q['riding']and q['call']is None and abs(l[19])<.03
   if sign not in moving:moving[sign]=dict(first=n,last=n-1,count=0,delta=0.,peak=0.,origin=last['p'],maxLateral=0.,error=0.)
   z=moving[sign];assert n==z['last']+1
   z['count']+=1;z['last']=n;z['delta']+=l[4];z['peak']=max(z['peak'],abs(l[3]))
   z['maxLateral']=max(z['maxLateral'],planar(q['p'],z['origin']))
   if sign=='loadedDown':z['error']=max(z['error'],abs(q['p'][1]-z['origin'][1]-z['delta']))
  assert l[16]==motionSteps
  if l[5]and l[1]=='high'and firstPermit==None:firstPermit=n
  if l[5]and l[1]=='low'and 'loadedDown'in moving and released==None:released=n
 last=q
 if f is None or f['n']!=n:continue
 nf+=1;assert n==6*nf+int(nf>6)
 if n in wanted:panel[n]=f
 if nf==1:
  yard=f['yard'];peer=f['peers']
  assert yard['mine']['id']==cart+'.exchange.car.mine'and not yard['mine']['moving']
  assert yard['passenger']['id']==cart+'.exchange.car.passenger'
 if f['t']and stock is None:stock=f['t']['body']
 assert math.dist(f['p'],q['p'])<.0001
 assert not f['coach']
 extend(totalSpan,f['colliders'])
 changed(phases,n,f['phase'])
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

 if n<=call:assert abs(f['car'][1]-s0)<.0001 and f['car'][2]==0 and not f['board']
 if n>67 and n<call:
  if f['toast']=='已到松岭南站 · 请留在站台内'and arrival is None:arrival=n
  if not arrival:
   assert f['hint'][:1]in'↑↗→↘↓↙←↖'and '偏离'not in f['hint']
   changed(headings,n,f['hint'].split(' · ')[0][2:])
 if n<=call and f['pad']:
  if not firstWait:firstWait=n
  if 'call'in f['keys']and not firstCall:firstCall=n
  assert f['pad']==([['召唤潮汐矿车',False,True]]if firstCall else[['等候站稳',True,False]])
  assert f['keys']==(['call']if firstCall else[])
 if n>call:
  if f['owner']['calling']:
   assert f['t']['direction']==1 and f['t']['age']==n-call
   bk=t['block'];changed(blocks,n,bk)
   if bk in ['lower','lift','upper']:assert locked(f,'west')
   if bk=='points':assert t['calling']and t['arm']=='brake'and f['car'][2]==0 and abs(f['car'][1]-point)<1e-6 and not f['sw']['authorized']and f['sw']['real']['moving']and not f['sw']['real']['occupied']
   if bk=='lift':
    assert abs(f['car'][1]-seam)<1e-6 and not f['car'][2] and f['l']['emptyGrant']and f['l']['empty']and not f['l']['rider']
    if 'firstLift'not in meters:meters['firstLift']=dict(n=n,xyz=body(f))
    meters['lastLift']=dict(n=n,xyz=body(f))
    assert planar(meters['firstLift']['xyz'],body(f))<.025
   if bk=='upper':assert f['l']['side']=='high'and f['l']['permit']
  if firstStop and n<=inputStep('board',math.inf):assert berth(f,top)and locked(f,'west')and f['l']['permit']
  if f['board']and not firstStop:
   assert berth(f,top)and locked(f,'west')and f['l']['side']=='high'and f['l']['permit']
   firstStop=f
  if f['service']:
   changed(station,n,[f['station'],f['phase'],f['board']])
  if f['sw']and f['sw']['real']['moving']:switching.append([n,f['sw']['pending'],f['sw']['authorized']])
  if f['reverse']and backStop is None:backStop=dict(n=n,record=f['reverse'])
  if liftPress and liftPress<=n<=liftDone:
   assert riding(f) and stopped(f,seam)and locked(f,'west')and f['l']['rider']and f['l']['deckFit']
   if n==liftPress:originBody=body(f);travelStart=t['travel']
   deckCheck['frames']+=1
   deckCheck['peakRailMps']=max(deckCheck['peakRailMps'],abs(f['car'][2]))
   deckCheck['maxBodyShift']=max(deckCheck['maxBodyShift'],planar(body(f),originBody))
   deckCheck['maxBodyError']=max(deckCheck['maxBodyError'],abs(body(f)[1]-originBody[1]-(f['l']['y']-originY)))
   deckCheck['maxSignedTravelDelta']=max(deckCheck['maxSignedTravelDelta'],abs(t['travel']-travelStart))
  if turnPress and turnPress<=n<=turnDone:assert riding(f) and stopped(f,point)
  if q['riding']and f['phase']=='ride'and f['l']['phase']=='dock'and n<=(liftPress or math.inf):
   assert locked(f,'west')and f['l']['permit']and f['l']['side']=='high'
  if liftDone<=n<=(turnPress or math.inf):assert riding(f)and locked(f,'west')and f['l']['side']=='low'and f['l']['permit']
  if turnDone<=n<=(exitPress or math.inf):assert riding(f)and locked(f,'main')and f['l']['side']=='low'and f['l']['permit']
  if exitPress and exitPress<=n<=exitDone:assert stopped(f,s0) and locked(f,'main')
  if exitPress and n>=exitPress:assert abs(f['car'][1]-s0)<1e-6 and not f['car'][2]
  if f['phase']=='ride':
   assert f['service']==cart and f['t']['body']==stock and f['l']['ports']==[True,True]
   if f['l']['phase']!='dock':
    assert stopped(f,seam)and locked(f,'west')and f['l']['deckFit']and f['l']['rider']
    assert f['l']['owner']==uid and f['l']['custody']=='deck'and not f['l']['permit']
   if f['car'][2]:
    assert f['car'][2]<0 and f['l']['phase']=='dock'and f['l']['permit']and f['l']['custody']=='rail'
    assert locked(f,'west' if f['car'][1]>point else'main')
   if f['l']['deckFit']and f['l']['rider']:
    if 'firstDeck'not in meters:meters['firstDeck']=dict(n=n,xyz=body(f),p=q['p'],y=f['l']['y'])
    meters['lastDeck']=dict(n=n,xyz=body(f),p=q['p'],y=f['l']['y'])
  ds=f['car'][1]-lastf['car'][1]
  returning=firstStop is not None and n>firstStop['n']
  assert abs(ds)<=.116 and (ds<=1e-7 if returning else ds>=-1e-7)
  railSum[int(returning)]+=abs(ds)
  maxSpeed=max(maxSpeed,abs(f['car'][2]))
 lastf=f;f=next(fseq,None)
end=n
assert f is None
if closed or checkpoint:assert lastf['n']==end
else:
 # The run was killed between the sixth solver callback and the next frame callback.
 # Require the exact six unpaired trailing steps. Do not manufacture a frame.
 assert (lastf['n'],end,nf)==(21109,21115,3518)
assert counts['physics']==end and counts['frames']==nf
assert wanted<=panel.keys()
assert all(panel[w['n']]['ground']for w in of('walk'))
assert planar(panel[36]['p'],[0,18.3,115])<.01
assert 238<walk<241
assert [v for n,v in headings]==['出梯沿坡向北','双岩前向东折','从大石东侧绕行','沿林间空地上坡','走林间石块西侧','绕过树背向东北折','大岩留在西边','沿东坡向北','从孤树西侧经过','沿车场外坡前行','松树后向东北折','绕到车场北端外','在轨端外向西转','朝北坡双石走','沿双石东侧上坡','向西南上坡脊','过脊线放慢脚步','缓行下坡到站坪东','外沿小转弯，勿穿轨','沿站坪入口缓行','沿站坪中线缓行','在站台中部站稳']
assert firstWait<arrival<firstCall<=call
assert stopped(panel[call],s0)and panel[call]['station']==bottom and panel[call]['layer']=='L0'
assert '松岭南站'in panel[call]['out']and '召车'in panel[call]['out']
assert all(v['n']<=call or firstStop and v['n']>=firstStop['n']for v in of('stick')+buttons+keys)
assert waiting<.02
resources=of('resources')
assert resources and all(a['n']<b['n']and a['wallMs']<=b['wallMs']for a,b in pairwise(resources))
assert not [n for n in air if 67<=n<=call]
def ext(tag):return pose(panel[marker(tag)])
info=dict(source=pin['source'],web=pin['web'],entry=pin['index'],records=counts,sha256=hashes,closed=closed,controls='untrusted CPU callbacks',fresh=new['before'],worldClick=buttons[0],soleMapSolve=37,mapLanding=land,
 inbound=dict(forest=ext('at-forest'),marker=one('menu'),legs=headings,firstDisabled=firstWait,arrival=arrival,firstAllowed=firstCall,walkXZ=walk,call=buttons[4],start=pose(panel[call])),
 train=dict(service=cart,vehicle=uid,handle=stock,others=peer,coach=yard['passenger'],storedMine=yard['mine'],railAbsM=railSum,maxMps=maxSpeed),
 firstAvailable=pose(firstStop)if firstStop else None,handovers=owners,calling=calling,phases=phases,stations=station,dispatch=blocks,turns=switching,shaft=states,gatesPinsAlignment=gates,
 vertical=moving,shaftChecks=deckCheck,measurements=meters,upPermission=firstPermit,downPermission=released,maxWaitingMove=waiting,reverseBrake=backStop,walkOutXZ=after,
 hardwareFPS='NOT RUN',android='NOT RUN',browser='NOT RUN',screen='NOT RUN',prior137='UNKNOWN',sweptClearance='NOT RUN',strictGroundLoss=air,strictGround='FAIL'if air else'PASS',
 active=activeSpan,colliders=totalSpan,guards=q['guards'],barriers=lastf['port'],bufferCount=2,addedRailM=0,
 input=dict(buttons=buttons,keys=keys,pointers=pointers,events=len(of('stick')),steps=end,commands=len(commands),last=commands[-1],nextList=planned[len(commands):]),
 resources=dict(unit='bytes unless named KiB',samples=len(resources),first=resources[0],last=resources[-1],peakKiB=max(r['maxRSS']for r in resources),rssIncreases=sum(b['rss']>a['rss']for a,b in pairwise(resources)),sampleRange={k:span([r[k]for r in resources])for k in ['rss','heapUsed','heapTotal','external','dom']}),
 partialTrace=dict(frame=pose(lastf),physics=q,remainingToDeck=lastf['car'][1]-seam if lastf['car'][1]>seam else None))
def done(verdict):
 info['chain']=verdict
 print(json.dumps(info,indent=1,ensure_ascii=False))
 raise SystemExit
if checkpoint:
 assert end==checkpoint
 done('CHECKPOINT')
if not closed:
 halt=get('halt.json')
 assert halt['sha']==hashes and not halt['closed'] and halt['steps']==end and halt['lastFrame']==lastf['n']
 assert halt['code']==137 and halt['cause']=='UNKNOWN'and not of('failure')and not of('interruption')
 assert len(keys)==4 and len(buttons)==7 and commands[-1]=='lift low'
 assert [v for n,v in owners]==[[False,True,False],[False,False,True],[True,False,True]]
 assert [v for n,v in calling]==[False,True,False]and calling[1][0]==call+1
 assert [v for n,v in blocks]==['signal','points','lower','lift','upper']
 assert len(switching)==8 and all(k=='west'and not v and call<n<moving['emptyUp']['first']for n,k,v in switching)
 board=press('board');seated=marker('sat-'+top);lift=press('lift')
 assert firstStop and calling[2][0]<=firstStop['n']<=board
 assert board==marker('high-arrival')and berth(panel[board],top)and locked(panel[board],'west')
 assert riding(panel[seated])and stopped(panel[seated],upper)and panel[seated]['station']==top
 assert board<owners[1][0]<owners[2][0]<=seated<lift<end
 assert keys[2]['n']==seated and keys[3]['n']==lift-12
 arrivalF=panel[keys[3]['n']]
 assert riding(arrivalF)and arrivalF['car'][2]==0 and abs(arrivalF['car'][1]-seam)<1e-6
 assert arrivalF['t']['arm']=='power'and 'lift'not in arrivalF['keys']and not arrivalF['l']['ready']
 firstBraked=panel[keys[3]['n']+6]
 assert stopped(firstBraked,seam) and riding(firstBraked)and 'lift'in firstBraked['keys']and firstBraked['l']['ready']
 start=panel[lift];ll=start['l']
 assert lift==marker('high-deck')and riding(start)and stopped(start,seam)and locked(start,'west')and 'lift'in start['keys']
 assert ll['rider']and ll['deckFit']and ll['phase']=='dock'and ll['side']=='high'and ll['permit']and ll['ready']
 assert ll['align']==ll['gate']==ll['pins']==[False,True]and ll['custody']=='rail'and ll['v']==0
 assert buttons[5]['text']=='上车'and buttons[6]['text']=='启动升降机'
 assert all(abs(v-e)<1e-6 for v,e in zip(railSum,[upper-s0,upper-seam]))
 assert deckCheck['steps']==end-lift+1 and deckCheck['frames']==(lastf['n']-lift)//6+1
 assert max(deckCheck['maxBodyError'],deckCheck['maxPlayerError'])<.001
 assert deckCheck['maxBodyShift']<.025 and deckCheck['maxPlayerShift']<.055
 assert deckCheck['maxSignedTravelDelta']<1e-5 and not deckCheck['peakRailMps']
 assert not any(deckCheck[v]for v in ['movingGates','movingPins','movingPermit'])
 up=moving['emptyUp'];down=moving['loadedDown']
 assert up['count']==3019 and abs(up['delta']-rise)<.000001 and up['last']<firstPermit<firstStop['n']
 assert down['count']==798 and down['first']==20318 and down['last']==end and motionSteps==3817
 assert down['error']<.001 and down['maxLateral']<.055 and up['maxLateral']<.02
 assert abs(meters['lastLift']['xyz'][1]-meters['firstLift']['xyz'][1]-rise)<.001
 assert q['lift'][0]=='transfer'and q['lift'][3]<0 and q['lift'][2]>0 and not released and not startFoot
 assert lastf['l']['phase']=='transfer'and not lastf['l']['ready']and not lastf['l']['permit']
 assert abs(q['lift'][2]-rise-down['delta'])<1e-6 and lastf['n']==end-6
 assert all(n<67 for n in air)
 info['partialTrace'].update(releaseOfBack=pose(arrivalF),firstBrakedFrame=pose(firstBraked),liftRequest=pose(start),highAt=pose(panel[board]),
  measuredRiderDeltaM=q['p'][1]-start['p'][1],measuredBodyDeltaToLastFrameM=body(lastf)[1]-body(start)[1],
  unpairedPhysics=[lastf['n']+1,end],remainingVerticalM=q['lift'][2],exitCode=halt['code'],cause=halt['cause'],
  downPermissionObserved=False,notRun=['bottom docking','main switch','low stop','alight','walk and journal'])
 done('HOLD')

board=press('board');seated=marker('sat-'+top);lift=press('lift');low=marker('lift-low');turn=press('main');lockedMain=marker('locked-main')
endEvent=one('closed')
assert endEvent['n']==endEvent['stepCount']==end==lastf['n'] and endEvent['frames']==nf
assert endEvent['checks']==1 and not endEvent['errors']and endEvent['retries']==len(of('retry'))
assert endEvent['steps']==hashes['physics']and endEvent['samples']==hashes['frames']
assert commands==planned and len(keys)==len(order)and len(buttons)==len(actions)
assert [v for n,v in owners]==[[False,True,False],[False,False,True],[True,False,True],[False,False,True],[False,True,False]]
assert [v for n,v in calling]==[False,True,False]and calling[1][0]==call+1
assert [v for n,v in blocks]==['signal','points','lower','lift','upper']
assert all(not v for n,k,v in switching)
assert all((call<n<upStart if k=='west'else turn<n<lockedMain)for upStart in [moving['emptyUp']['first']]for n,k,v in switching)
assert [k for k,g in groupby(switching,key=lambda v:v[1])]==['west','main']
assert firstStop and firstStop['n']>=calling[2][0]and firstStop['n']<=press('board')
park=marker('low-park');exitAt=press('exit');off=marker('walk-'+bottom)
assert board==marker('high-arrival') and lift==marker('high-deck')
assert berth(panel[board],top)and locked(panel[board],'west')
assert riding(panel[seated])and stopped(panel[seated],upper)and panel[seated]['station']==top
assert board<owners[1][0]<owners[2][0]<=seated<lift<low<turn<lockedMain<park<=exitAt<owners[3][0]<owners[4][0]<=off<startFoot<end
assert keys[2]['n']==seated and keys[3]['n']<lift and keys[4]['n']==low and keys[5]['n']<turn and keys[6]['n']==lockedMain and keys[7]['n']<park
for v,x in zip(keys[3::2],[seam,point,s0]):
 # Key release is emitted against the stopped frame. The brake is mandatory on the following frame.
 arrivalF=panel[v['n']]
 assert riding(arrivalF)and arrivalF['car'][2]==0 and abs(arrivalF['car'][1]-x)<1e-6
 assert stopped(panel[v['n']+6],x)and riding(panel[v['n']+6])
for sn,side,mask in [(lift,'high',[False,True]),(low,'low',[True,False])]:
 ff=panel[sn];ll=ff['l']
 assert riding(ff)and stopped(ff,seam)and locked(ff,'west') and 'lift'in ff['keys']
 assert ll['rider']and ll['deckFit']and ll['phase']=='dock'and ll['side']==side and ll['permit']and ll['ready']
 assert ll['align']==ll['gate']==ll['pins']==mask and ll['custody']=='rail'and ll['v']==0
assert deckCheck['steps']==low-lift+1 and deckCheck['frames']==(low-lift)//6+1
assert max(deckCheck['maxBodyError'],deckCheck['maxPlayerError'])<.001
assert deckCheck['maxBodyShift']<.025 and deckCheck['maxPlayerShift']<.055
assert deckCheck['maxSignedTravelDelta']<1e-5 and not deckCheck['peakRailMps']
assert not any(deckCheck[v]for v in ['movingGates','movingPins','movingPermit'])
assert buttons[6]['text']=='启动升降机'and buttons[5]['text']=='上车'and buttons[8]['text']=='下车'
assert [v['count']for v in moving.values()]==[3019,3019]and motionSteps==6038
up=moving['emptyUp'];down=moving['loadedDown']
assert abs(up['delta']-rise)<.000001 and abs(down['delta']+rise)<.000001
assert up['last']<firstPermit<firstStop['n']and lift<down['first']<down['last']<released<=low
assert down['error']<.001 and down['maxLateral']<.055 and up['maxLateral']<.02
assert abs(meters['lastLift']['xyz'][1]-meters['firstLift']['xyz'][1]-rise)<.001
loadedPhases=[next(z)[0] for name,z in groupby([[n,v[0]]for n,v in states if lift<n<=low],lambda p:p[1])]
assert [v for n,v in loadedPhases]==['securing','transfer','landing','dock']
deckCheck['afterRequest']=loadedPhases
pStart,pStop=panel[lift],panel[low]
proxyY=body(pStop)[1]-body(pStart)[1];riderY=pStop['p'][1]-pStart['p'][1]
assert abs(proxyY+rise)<.001 and abs(riderY+rise)<.001
assert planar(body(pStart),body(pStop))<.025 and planar(pStart['p'],pStop['p'])<.055
assert stopped(panel[turn],point)and locked(panel[turn],'west')and 'main'in panel[turn]['keys']
assert stopped(panel[lockedMain],point)and locked(panel[lockedMain],'main')
r=backStop['record']
assert r['brake']=='brake'and r['observations']==1 and not r['v']and abs(r['s']-track['reverseSignal'])<1e-6
assert low<backStop['n']<=turn
for nn in [park,exitAt]:
 f=panel[nn]
 assert stopped(f,s0)and riding(f)and locked(f,'main')and f['station']==bottom and f['l']['permit']and f['l']['side']=='low'
assert panel[off]['released']==[bottom,True]and berth(panel[off],bottom)and berth(panel[startFoot],bottom)
assert abs(panel[park]['t']['travel'])<1e-6 and all(abs(v-(upper-s0))<1e-6 for v in railSum)
assert marker('tide-free')==end and 7<after<9
assert planar(q['p'],[-97,-26,-201])<.3 and q['layer']=='L-2'
assert not lastf['service']and not lastf['keys']and lastf['ground']and q['ground']and q['cap']and not q['busy']
assert not air or all(n<67 or n>=owners[-1][0] for n in air)
info.update(loaded=dict(board=pose(panel[board]),seated=owners[2][0],driveControl=pose(panel[seated]),highDeck=pose(pStart),lowDeck=pose(pStop),
 shaftDeltaM=down['delta'],riderDeltaM=riderY,bodyDeltaM=proxyY,turnAt=pose(panel[turn]),restoredAt=lockedMain,park=pose(panel[park]),
 exit=buttons[-1],walkCapsuleRestored=owners[4][0],alighted=pose(panel[off]),liftSnapshotAfter=panel[off]['l']and panel[off]['l']['rider'],after=pose(lastf),layer=q['layer'],groundMissingAfter=[n for n in air if n>=owners[4][0]]),
 times=dict(waitSimulationSeconds=(firstStop['n']-call)/60,loadedMotionSeconds=down['count']/60),
 lengths=dict(walkToOrigin=walk,railEmpty=railSum[0],up=up['delta'],railOccupied=railSum[1],upper=upper-seam,down=down['delta'],lowerToTurn=seam-point,turnToTide=point-s0,walkAfter=after),closedExit=dict(errors=endEvent['errors'],checks=endEvent['checks'],retries=endEvent['retries']))
info.pop('partialTrace')
done('PASS')
