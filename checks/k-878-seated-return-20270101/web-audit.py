"""Audit the isolated player on observable evidence only. Requires no game source, saved profile or browser."""
import sys,json,hashlib,lzma,statistics
from pathlib import Path
from itertools import groupby,pairwise
from math import dist,isclose
if not __debug__:raise SystemExit('assertions required')
here=Path(__file__).resolve().parent
def sha(b):return hashlib.sha256(b).hexdigest()
def read(n):return(here/n).read_bytes()
def get(n):return json.loads(read(n))
def verified():
 c=get('stream.json')
 assert sha(read('lease.json'))==c['leaseSHA256']
 buf=[]
 for part in c['parts']:
  b=read(part['file'])
  assert sha(b)==part['sha256']and len(b)==part['bytes']
  buf.append(lzma.decompress(b))
 raw=b''.join(buf)
 assert sha(raw)==c['sha256']and len(raw)==c['bytes']
 p=json.loads(raw)
 assert [len(p[x])for x in ('frames','touch','events')]==[c['samples'],c['contacts'],c['events']]
 return p,get('lease.json')
m,l=verified()
i=get('identity.json')
assert l['source']==m['source']==i['source']=='60324d9f6141d3f3eec49150504e12092735899e57c7536342d22e2b51e68041'
assert m['web']==l['candidate']==i['verifiedWeb']=='4599d12e3a3eeb3afeca38e49fab5e29e6da3d33bab5d6d58dc8f2110919608f'
assert i['player']=='9f78efdfd1883367e07d41b8003871ede28438dc034e4817d6bee4854d60ec1f'
assert i['allFileBytesMatchZIP']==123 and i['web']==101 and i['runtime']==17 and i['sourceFiles']==878
assert i['inventory']==l['game']=='36572f7ea2191a7ceefe057e51280372660ea6fe3f6bf33a26f5020205198b5a'
assert i['actor']==l['hero']and i['skinJoints']==[65]and len(i['animations'])==28
assert i['launcher']==l['launcher']==m['boot']and i['cmd']==l['cmd']
assert l['driver']==m['driver']==sha(read('smoke.mjs'))and l['walk']==sha(read('pulse.mjs'))
assert l['started']and l['attempts']==1 and l['exclusive']
e,f,t=m['events'],m['frames'],m['touch']
def ev(name,label=None,doc=1):
 r,=[v for v in e if v['doc']==doc and v['name']==name and (label is None or v.get('label')==label)]
 return r
def groups(items):return [k for k,g in groupby(items)]
def at(v):return by[v['doc'],v['n']]
def snap(k,doc=1):return at(ev('snapshot',k,doc))
def lay(k,doc=1):return ev('layout',k,doc)
def still(q):return q['ground']and not(q['axis']or q['busy']or q['dialog'])and q['cap']and q['anim']=='idle'
def on(q,k):return any(key==k and ready==1 for key,ready,label in q['yard'])
def xyz(p):return p['p']
def xz(p):return p['p'][::2]
def hit(z):return bool(z and z['visible']and z['hit']and not z['disabled']and z['samples'])
def section(a,b):return [x for x in f if a['n']<=x['n']<=b['n']]
def pathxz(r):return sum(dist(xz(a),xz(b))for a,b in pairwise(r))
def out():print(json.dumps(summary,indent=1,ensure_ascii=False))
assert m['documents']==1 and len(m['runs'])==1 and m['runs'][0]['fresh']and ev('open-request')['empty']
assert m['runs'][0]['clean']and m['runs'][0]['closedAt']>m['runs'][0]['openedAt']and not m['errors']
assert ev('shutdown')['closed']and not ev('shutdown')['connected']
assert m['viewport']=={'width':800,'height':400}
assert [x['ms']for x in e]==sorted(x['ms']for x in e)
by={(q['doc'],q['n']):q for q in f}
assert len(by)==len(f)
docs=groups(q['doc']for q in f)
assert docs==[1]and all(v['doc']==1 for v in e+t)
assert all(v['actor']==[65,28]and v['draw']['calls']>0 and v['draw']['triangles']>0 for v in f)
details=[]
for doc in docs:
 z=ev('ready',doc=doc)
 assert z['ready']=='1' and z['coarse']and z['multi']>=1 and z['entry']and z['q']==2 and not z['adaptive']
 assert z['res']==[800,400,800,400]and z['documents']==doc and z['bootId']==1
 rows=[q for q in f if q['doc']==doc]
 assert all(q['high']and q['sealed']and not q['unsafe'] and q['screen']==[800,400]for q in rows)
 assert all(q['buffers']==[True,True]and q['guard']==[7784,5,2]and q['closed']==[True]*(3 if q['coach']else 6)for q in rows)
 assert all(q['solver']==[q['n'],q['n'],0]and not q['call'] and q['hp']==100 for q in rows)
 spans=[b['n']-a['n']for a,b in zip(rows,rows[1:])]
 times=[b['at']-a['at']for a,b in zip(rows,rows[1:])]
 assert min(spans)>0 and min(times)>0
 details.append(dict(doc=doc,samples=len(rows),start=rows[0]['n'],last=rows[-1]['n'],maxStepGap=max(spans),
  airborneWalkSamples=[q['n']for q in rows if not q['ground']and not q['busy']],
  gapMsMedian=round(statistics.median(times),1),gapMsMax=round(max(times),1)))
assert all(z['trusted']and z['pointer']=='touch' for z in t)
clicks=[z for z in t if z['kind']=='click']
assert all(not z['off'] and z['key']==z['under'] for z in clicks)
downs=[z for z in t if z['kind']=='pointerdown']
assert all(not z['off']and z['key']==z['under']for z in downs)
assert len({q['id'] for q in downs})==len(downs)
gestures={}
for z in downs:
 seq=[q for q in t if q['id']==z['id']]
 kinds=[x['kind']for x in seq]
 gestures[z['id']]=kinds
 assert kinds[0]=='pointerdown' and kinds.count('pointerdown')==1
 assert 'pointerup' in kinds and 'pointercancel' not in kinds
 assert 'gotpointercapture' in kinds and 'lostpointercapture'in kinds
 if z['key']=='stick':
  assert z['cap']and not z['busy']
  assert all(r['key']=='stick'for r in seq if r['kind'].startswith('pointer'))
lags=[q['received']-q['at']for q in downs]
assert min(lags)>-1
assert len({v['id']for v in t})==len(downs)
for d in downs:
 seq=[q for q in t if q['id']==d['id']]
 keys=[v['kind']for v in seq]
 assert keys.count('pointerup')==keys.count('gotpointercapture')==keys.count('lostpointercapture')==1
 assert keys.index('pointerdown')<keys.index('gotpointercapture')<keys.index('pointerup')<keys.index('lostpointercapture')
assert not any(v['name']=='navigation'for v in e)
start=snap('settled')
assert still(start)and start['level'].startswith('L0')and dist(xz(start),[0,115])<.14
assert not start['coach']
summary=dict(scope=m['scope'],source=m['source'],web=m['web'],zip=i['player'],profile=m['runs'][0],observations=details[0],elapsedSeconds=l['elapsedS'],
 touch=dict(downs=len(downs),trustedRecords=len(t),clicks=[(v['n'],v['key'])for v in clicks],completedCaptures=len(gestures),cancel=0,maxTouchDeliveryMs=round(max(x['received']-x['at']for x in t),2)),
 render=dict(quality='high',adaptive=False,viewport=m['viewport'],joints=65,clips=28,drawCalls=[min(x['draw']['calls']for x in f),max(x['draw']['calls']for x in f)]),
 safety=dict(guard=[7784,5,2],bothBuffers=True,closed=True,restoreMatchesSteps=True,bypass=0,noMineCall=True,maxStepGap=details[0]['maxStepGap'],strictAirborne=[v['n']for v in f if not v['ground']]))
def actions(k):return [r for r in clicks if r['key']==k]
yard=[v for v in clicks if v['key'].startswith('yard/')]
assert not any(k['key'] in ('yard/stop','yard/reset','yard/restart') for k in t)
assert [d['key']for d in downs[:8]]==['map','L+1','atlas','chartIn','chartIn','chartIn','atlas','ws-land']
assert len(actions('map'))==len(actions('ws-land'))==len(actions('L+1'))==1
assert ev('layer')['blank']and ev('layer')['layers']==5
pick=ev('pick')
assert '传送至 L+1' in pick['preview']
landing=snap('landed-on-approach')
assert still(landing)and landing['level'].startswith('L+1')and dist(xz(landing),[-60.96,-203.40])<.55
teleports=[(x,y)for x,y in pairwise(f)if dist(xyz(x),xyz(y))>1.5]
assert len(teleports)==1
x,y=teleports[0]
assert x['n']<=actions('ws-land')[0]['n']<y['n']<=landing['n']
assert all(v['level'].startswith('L+1')for v in f if v['n']>=y['n'])
plat=ev('on-platform')
land=at(plat)
assert still(land)and not land['coach']and on(land,'passenger')
approach=section(landing,land)
assert all(v['ground']and not v['busy']and v['cap']for v in approach)
assert any(v['axis']for v in approach)
assert any(v['key']=='stick'and landing['n']<=v['n']<=land['n']for v in downs)
assert .34<plat['net']<1.7 and plat['gap']<.185 and isclose(plat['net'],dist(xz(landing),xz(land)))
summary['map']=dict(origin=xyz(start),preview=pick['preview'],firstSample=y['n'],firstGround=y['ground'],landing=xyz(landing),platform=xyz(land),platformN=land['n'],
 approachSteps=land['n']-landing['n'],groundSamples=len(approach),netM=plat['net'],walkXZ=pathxz(approach),totalTeleports=1)
assert yard[0]['key']=='yard/passenger'
stock=[q for q in f if q['coach']]
first=stock[0]['coach']
anchor=first['foot']
assert dist(xz(land),anchor[::2])<.185 and all(q['coach']['foot']==anchor for q in stock)
assert first['id']=='m02.ridge-tide.exchange.car.passenger' and len(first['handles'])==len(set(first['handles']))==5
assert stock==[q for q in f if q['doc']==1 and q['n']>yard[0]['n']]
def mineShift(x):return dist(list(x['mine'].values()),list(first['mine'].values()))
for q in stock:
 c=q['coach']
 assert c['id']==first['id']and c['handles']==first['handles']and c['same']
 assert not c['hold']and not c['blocked']and c['receiver'] and not c['donor'] and not c['shaft']
 assert mineShift(c)<.01
 assert c['queued']==0 and not c['charge']
 if q['stage']=='docked':assert c['v']==0 and c['brake']=='brake'
 if q['stage']=='calling':
  assert on(q,'stop') and [button[0]for button in q['yard']if button[1]]==['stop']
  assert not c['door'] and not q['busy']and q['cap'] and c['deck']
  assert not any(on(q,k)for k in ['sit','stand','deploy','depart','retract'])
 if q['seat']!='walk':
  assert q['busy']and not q['cap']and not c['pass']['capsule']
  if q['stage']=='docked':assert c['door'] and c['fixed']
  else:assert c['lock']and not c['door']and not c['fixed']and q['seat']=='seated'
 else:assert not q['busy']and q['cap']and c['pass']['capsule']
assert all(b['coach']['total']>=x['coach']['total'] for x,b in zip(stock,stock[1:]))
assert max(abs(q['coach']['v']) for q in stock)>0
assert all(q['ground']and not q['axis']for q in stock if q['stage']=='calling')
summary['coach']=dict(id=first['id'],handles=first['handles'],unchanged=True,frames=len(stock),
 requestedAt=yard[0]['n'],firstObserved=stock[0]['n'],lastObserved=stock[-1]['n'],stages=groups(q['stage']for q in stock),
 seats=groups(q['seat']for q in stock),buttons=[(q['n'],q['key'])for q in yard],
 mineMaxDisplacementM=max(mineShift(q['coach'])for q in stock),
 maxAbsSpeed=max(abs(q['coach']['v'])for q in stock),measuredM=stock[-1]['coach']['total'],
 lastSpeed=stock[-1]['coach']['v'],lastBrake=stock[-1]['coach']['brake'])

assert all(v['car']==start['car']for v in f)
assert all(v['phase']=='walk'and not v['service']for v in f)
assert all(v['hp']==100 and v['stage']!='hold'for v in stock)
assert all(v['coach']['legs']in(1,3)and v['coach']['berth']=='platform'for v in stock if v['stage']=='docked')
docked=[v for v in stock if v['stage']=='docked']
arr=snap('arrived')
assert on(arr,'deploy') and arr['coach']['deck'] and not arr['coach']['door'] and arr['ground']
assert arr['coach']['legs']==1 and arr['coach']['berth']=='platform'
assert 18.7<arr['coach']['total']<18.8
assert all(isclose(q['coach']['total'],arr['coach']['total']*q['coach']['legs'],abs_tol=1e-6) for q in docked)
assert all(dist(xyz(land),xyz(q))<.16 for q in f if q['doc']==1 and land['n']<=q['n']<=arr['n'])
summary['coach']['arrival']=dict(firstDocked=docked[0]['n'],observedAt=arr['n'],sinceTap=arr['n']-yard[0]['n'],
 speed=arr['coach']['v'],brake=arr['coach']['brake'],berth=arr['coach']['berth'],maxFootDriftM=max(dist(xyz(land),xyz(q))for q in f if q['doc']==1 and land['n']<=q['n']<=arr['n']),
 permitted=arr['coach']['permitted'],hint=arr['hint'],plateStowed=True)

assert yard[0]['n']<docked[0]['n']<=arr['n']<yard[1]['n']
assert all(not v['coach']['door']for v in stock if v['n']<=yard[1]['n'])
assert all(v['n']>yard[1]['n'] and v['coach']['v']==0 and v['coach']['brake']=='brake'for v in stock if v['coach']['door'])
assert all(x['stage']in('calling','outbound','inbound')and not x['coach']['door']and x['coach']['point']=='through' for x in stock if x['coach']['v']!=0)
assert all(q['coach']['legs']==1 and q['coach']['total']==arr['coach']['total']for q in docked if q['n']<=yard[3]['n'])
summary['coach'].update(callingSamples=sum(x['stage']=='calling'for x in stock),stopOnlyDuringCall=True,firstDoorStep=next(v['n']for v in stock if v['coach']['door']))
def inspectInputs():
 rec=[]
 for d in downs:
  if d['key']!='stick':continue
  seq=[q for q in t if q['id']==d['id']]
  u,=[q for q in seq if q['kind']=='pointerup']
  assert not u['busy']and u['cap'] and not d['off']and not u['off']
  notes=[q for q in f if q['doc']==d['doc']and d['n']<=q['n']<=u['n']]
  assert notes and all(q['cap']and not q['busy']and q['ground']and not q['dialog']for q in notes)
  if d['n']<yard[0]['n']:
   assert landing['n']<=d['n']<u['n']<=land['n']and all(not q['coach']for q in notes)
  else:assert all(q['coach']['door']and q['coach']['fixed']for q in notes)
  rec.append(dict(touchId=d['id'],start=d['n'],released=u['n'],
   inputStartDelayMs=round(d['received']-d['at'],1),releaseDelayMs=round(u['received']-u['at'],1),
   xzFromDownToRelease=dist(xz(d),xz(u)),moves=sum(q['kind']=='pointermove'for q in seq)))
 return rec
summary['touch']['stickIntervals']=inspectInputs()
summary['touch']['dialogInputExcludedFromWalk']=all(not at(z)['dialog']for z in downs if z['key']=='stick')
summary['touch']['maxEventToListenerMs']=round(max(v['received']-v['at']for v in t),1)
summary['walkLegs']=[dict(name=q['label'],start=q['start'],finish=q['to'],xyz=q['p'],landed=q['ground'],gapM=q['gap'])for q in e if q['name']=='leg']

bridge=snap('bridge-out')
assert bridge['coach']['door']and not on(bridge,'sit')
k=bridge['coach']
edge,sill=k['edge'],k['sill']
span=dist(edge[::2],sill[::2])
real=dist(edge,sill)
assert .40<=real<=.88 and abs(edge[1]-sill[1])<=.31
for q in stock:
 c=q['coach']
 if c['door']:assert c['fixed'] and c['edge']==edge and c['sill']==sill and q['stage']=='docked'
def proj(p):
 u,v=(sill[0]-edge[0])/span,(sill[2]-edge[2])/span
 x,z=p[0]-edge[0],p[2]-edge[2]
 along=x*u+z*v
 floor=edge[1]+(sill[1]-edge[1])*along/span
 return along,abs(x*v-z*u),p[1]-floor
walks={}
def crossing(label,n0,n1,inward=True):
 rows=[q for q in stock if n0<=q['n']<=n1]
 assert rows and all(q['coach']['door']and q['cap'] and not q['busy']for q in rows)
 def measure(q):
  s=proj(q['p'])[0]
  return s if inward else span-s
 assert measure(rows[0])<0 and measure(rows[-1])>span
 j=next(i for i,q in enumerate(rows)if measure(q)>=span)
 i=max(k for k,q in enumerate(rows[:j])if measure(q)<=0)
 section=rows[i:j+1]
 pp=[proj(q['p'])for q in section]
 signed=[measure(q)for q in section]
 assert len(section)>=3 and all(q['ground']for q in section)
 assert all(m[1]<.375 and abs(m[2])<.15 for m in pp)
 assert all(-.045<y-x<.45 for x,y in zip(signed,signed[1:]))
 touched=[q['n']for q in t if q['key']=='stick'and q['kind']=='pointerdown' and n0<=q['n']<n1]
 assert touched and any(q['axis']for q in section)
 clip=(span-.42)/2
 return dict(enter=section[0]['n'],clear=section[-1]['n'],samples=len(section),groundAll=True,stickDown=touched,
  alongFromEdgeM=[round(p[0],6)for p in pp],offAxisMaxM=max(p[1]for p in pp),
  maxHeightDeltaM=max(abs(p[2])for p in pp),maxHorizontalStepBetweenSamplesM=max(dist(xz(x),xz(y))for x,y in zip(section,section[1:])),
  middle42cmBracketed=span>=.42 and signed[0]<clip and signed[-1]>span-clip and any(clip<=s<=span-clip for s in signed),
  controllerPathM=sum(dist(xz(x),xz(y))for x,y in zip(rows,rows[1:])))
controls=set('stick run jump attack dodge Q E R F'.split())
def live(l):return {k for k in controls if hit(l['props'][k])}
def footUI(l):
 assert not l['busy']and l['cap']and not l['open']and not l['mine']
 assert live(l)==controls and hit(l['props']['settings'])
 assert at(l)['ground'] and not at(l)['axis']
def chairUI(l):
 assert l['busy']and l['seat']=='seated'and not l['cap']and not l['mine']and not l['open']
 assert not l['axis']and hit(l['props']['settings']) and not live(l)
 assert all(hit(l['buttons'][n])for n in ('vista','stand','depart'))
 for n in controls:
  h=l['props'][n]
  assert not h['visible']and not h['hit']and h['samples']==0
footUI(lay('platform'))
summary['plate']=dict(edge=edge,sill=sill,spanXZ=span,endpoint3D=real,rise=sill[1]-edge[1],
 crossings=walks)


walks['enter']=crossing('enter',bridge['n'],lay('aisle')['n'])
footUI(lay('aisle'))
assert snap('seat-offer')['coach']['floor']and on(snap('seat-offer'),'sit')
chairUI(lay('seated'))
assert at(lay('seated'))['coach']['pass']['revision']==1 and not on(at(lay('seated')),'retract')
assert dist(xz(lay('seated')),xz(lay('platform')))>1.5
summary['coach'].update(seated=lay('seated')['p'],firstSeatStep=lay('seated')['n'],
 footControlsHidden=sorted(controls),seatButtons=[k for k,v in lay('seated')['buttons'].items() if hit(v)])
# Retain the strict all-observed-ground gate independently, including every map transition.
def strict(key,condition):
 summary.setdefault('strict',{})[key]='PASS'if condition else 'FAIL'
strict('everySampleGrounded',all(q['ground'] for q in f))
strict('continuousWalkingSamples',all(x['maxStepGap']<=6 and not x['airborneWalkSamples']for x in details))
strict('mapFirstGrounded',y['ground'])
summary['strict']['air']=[dict(n=v['n'],pos=v['p'],hp=v['hp'],anim=v['anim'],nextStep=w['n'],nextPos=w['p'],nextGround=w['ground'],signedHeightDifference=v['p'][1]-w['p'][1],startInput=next((s['n']for s in downs if s['key']=='stick'and s['n']>=v['n']),None))for v,w in pairwise(f)if not v['ground']]
assert all(x['maxStepGap']<=6 for x in details)
assert all(v['ground']for v in f if v['n']>=landing['n'])
assert all(q['coach']['same']and q['coach']['v']==0 and q['coach']['brake']=='brake'for q in docked)
assert all(x['permitted']and x['ground']for x in e if x['name']=='leg')
assert all(not x['axis']and x['coach']['queued']==0 and x['coach']['charge']==0 for x in stock if x['busy'])
assert not any(q['key']in controls for q in downs if q['busy'])
assert all(x['hint']and not x['cap'] for x in stock if x['seat']=='seated')
assert ev('seat-accepted')['n']>=lay('seated')['n']
assert all(q['ground']and not q['axis']for q in e if q['name']=='released')
assert all(v['stage']!='hold'and v['coach']['charge']==0 and v['coach']['queued']==0 for v in stock)
# A passenger cannot operate a different railway or issue walking actions.
assert all(v['ui']==['-','-','-','hit']and v['act']=='idle'and not v['rideCSS']for v in stock if v['busy'])
assert all(not v['axis']and not v['rideCSS']for v in stock if v['seat']=='seated')
assert all(v['ui']==['hit','hit','hit','hit']for v in stock if not v['busy']and not v['dialog'])
assert all(v['car']==start['car']and not v['rail']and not v['service']for v in stock)
assert all(v['coach']['mine']==first['mine']for v in stock)
assert all(v['coach']['peakGap']<.001 for v in stock)
assert all(v['coach']['tick']-u['coach']['tick']==v['n']-u['n']for u,v in pairwise(stock))
assert all(v['coach']['player']==v['p']for v in stock if v['busy'])
assert [v['key']for v in yard[:4]]==['yard/passenger','yard/deploy','yard/sit','yard/depart']
depart=yard[3]
assert depart['busy'] and not depart['cap']and depart['seat']=='seated'and lay('seated')['n']<=depart['n']
assert all(q['p']==lay('seated')['p']and q['coach']['door']and not q['coach']['lock']for q in stock if q['seat']=='seated'and q['n']<=depart['n'])
assert all(q['coach']['lock']and not q['coach']['door']and q['coach']['point']=='through'and q['seat']=='seated' and q['busy']and not q['cap']and not q['rail']and q['coach']['pass']['revision']==1 for q in stock if q['stage']in('outbound','east','inbound'))
for q in stock:
 if q['stage']in ('outbound','inbound'):assert [b[0]for b in q['yard']if b[1]]==['stop','vista']
 if q['stage']=='east':
  assert [b[0]for b in q['yard']if b[1]]==['return','vista']and q['hint']=='东端停稳 · 仅可原车返回'
  assert q['coach']['v']==0 and q['coach']['brake']=='brake'and q['coach']['berth']=='surface'and q['coach']['legs']==2
 if q['stage']=='docked'and q['seat']=='seated':assert on(q,'stand')and on(q,'depart')and q['coach']['door'] and not q['coach']['lock']
def point(k):
 v=lay(k)
 assert v['busy']and v['seat']=='seated'and not v['cap']and not v['mine']and not v['open']
 assert hit(v['props']['settings']) and not live(v) and not v['axis']
 for name in controls:
  z=v['props'][name];assert not z['visible']and not z['hit']and not z['samples']
 assert not any(x in v['buttons']for x in ('stand','retract','deploy','depart','sit'))
 assert hit(v['buttons']['return'if k=='east'else 'stop'])and hit(v['buttons']['vista'])
point('outbound')
assert at(ev('outbound'))['coach']['total']-arr['coach']['total']>.75
assert at(ev('outbound'))['coach']['v']>.5
assert len(actions('yard/depart'))==1
def car(q):return [q['coach']['body'][k]for k in 'xyz']
def leg(q0,q1,phase,finished):
 span=section(q0,q1);real=[v for v in span if v['stage']==phase];c0,c1=q0['coach'],q1['coach']
 assert real and all(v['seat']=='seated'and v['busy']and not v['cap']for v in span)
 travel=c1['total']-c0['total'];body=sum(dist(car(v),car(w))for v,w in pairwise(span))
 assert max(dist(car(v),car(w))for v,w in pairwise(span))<.18
 assert max(dist(v['p'],w['p'])for v,w in pairwise(span))<.18
 assert travel>.75 and abs(travel-abs(c1['s']-c0['s']))<1e-5
 assert abs(travel-body)<.03 and max(abs(v['coach']['v']) for v in real)<=1.2
 assert all(0<=w['coach']['total']-v['coach']['total']<.18 for v,w in pairwise(span))
 assert all(q['coach']['lock']and not q['coach']['door'] for q in real)
 if finished:
  assert 18.73<travel<18.75 and c1['v']==0 and c1['brake']=='brake'and c1['legs']==c0['legs']+1
  assert dist(q0['p'],q1['p'])>18
 return dict(first=q0['n'],last=q1['n'],railM=travel,bodyM=body,startBerth=c0['berth'],endBerth=c1['berth'],peakSampleSpeed=max(v['coach']['v']for v in real),
     activeSamples=len(real),permittedAdvances=c1['permitted']-c0['permitted'],finalSpeed=c1['v'],finalBrake=c1['brake'],complete=finished)
target=ev('scope')['scope']
assert target in ('START','EAST','HOME','ASHORE')and m['outcome']=='CHECK-'+target and e[-1]['name']=='shutdown'and l['exit']==0
assert 'hold'not in summary['coach']['stages'] and not any(v['name']in ('hold','shutdown-error')for v in e)
wanted=['yard/passenger','yard/deploy','yard/sit','yard/depart']
stages=['calling','docked','outbound']
doors=[False,True,False]
seats=['walk','sit','seated']
j=dict(scope=target,source='one independent Chromium session',outbound='NOT RUN',east='NOT RUN',inbound='NOT RUN',returned='NOT RUN',ashore='NOT RUN')
if target!='START':
 stages.append('east')
 east=next(q for q in stock if q['stage']=='east')
 point('east')
 assert on(east,'return') and east['coach']['lock'] and east['coach']['v']==0 and east['coach']['brake']=='brake'
 j['outbound']=leg(at(depart),east,'outbound',True)
 j['east']=dict(n=east['n'],s=east['coach']['s'],options=east['yard'],hint=east['hint'],pos=east['p'],locked=east['coach']['lock'],door=east['coach']['door'])
else:j['outbound']=leg(at(depart),stock[-1],'outbound',False)
if target in ('HOME','ASHORE'):
 wanted.append('yard/return');stages.extend(['inbound','docked']);doors.append(True)
 turn=yard[4];assert turn['key']=='yard/return'and turn['seat']=='seated'and turn['busy'] and not turn['cap']
 assert at(turn)['stage']=='east'and turn['n']>=east['n']
 home=next(q for q in stock if q['stage']=='docked'and q['coach']['legs']==3)
 assert home['coach']['door']and not home['coach']['lock'] and home['coach']['brake']=='brake'and home['coach']['v']==0 and on(home,'stand')
 j['inbound']=leg(at(turn),home,'inbound',True)
 j['loadedM']=home['coach']['total']-arr['coach']['total']
 assert isclose(j['loadedM'],j['outbound']['railM']+j['inbound']['railM'],abs_tol=1e-6)
 assert dist(home['p'],lay('seated')['p'])<.001 and dist(car(home),car(arr))<.001
 assert abs(j['loadedM']-37.478579698670934)<1e-6
 j['returned']=dict(n=home['n'],berth=home['coach']['berth'],pos=home['p'],carErrorM=dist(car(home),car(arr)),avatarErrorM=dist(home['p'],lay('seated')['p']),door=home['coach']['door'],brake=home['coach']['brake'])
 assert all(q['seat']=='seated'and q['busy']and not q['cap']and q['coach']['lock']and not q['coach']['door'] for q in stock if depart['n']<q['n']<home['n'])
if target=='ASHORE':
 wanted.extend(['yard/stand','yard/retract']);seats.extend(['stand','walk']);doors.append(False)
 assert yard[5]['n']>=home['n']and yard[6]['n']>yard[5]['n']
 footUI(lay('stand'))
 assert at(lay('stand'))['coach']['floor']
 assert at(lay('stand'))['coach']['pass']['revision']==2
 assert 'stand'in summary['coach']['seats']
 summary['coach']['upright']=dict(n=lay('stand')['n'],p=lay('stand')['p'],footControls=sorted(live(lay('stand'))))
 
 footUI(lay('off-board'))
 footUI(lay('safe-platform'))
 walks['leave']=crossing('leave',lay('stand')['n'],lay('off-board')['n'],False)
 off=at(lay('off-board')); safe=at(lay('safe-platform'))
 assert off['coach']['deck'] and off['coach']['door'] and not off['coach']['floor'] and on(off,'retract')
 assert safe['coach']['deck'] and not safe['coach']['door'] and not safe['coach']['floor'] and on(safe,'deploy')
 assert still(safe) and dist(xyz(safe),anchor)<.32
 assert dist(xz(off),xz(lay('stand')))>1.8 and ev('stepped-off')['n']>=safe['n']
 summary['coach']['exit']=dict(n=safe['n'],position=xyz(safe),plateStowed=not safe['coach']['door'],walking=True,ground=True,footGapM=dist(xyz(safe),anchor))
 assert ev('walk-restored')['n']>=lay('stand')['n']
 assert all(q['p']==lay('seated')['p']and not q['axis']for q in stock if q['seat']=='seated'and q['n']>=home['n'])
 assert len([v for v in downs if v['key']=='stick'and v['n']>=lay('stand')['n']])>=2
 assert min(v['n']for v in downs if v['key']=='stick'and v['n']>=lay('stand')['n'])>yard[5]['n']
 assert max(v['n']for v in t if v['key']=='stick'and v['n']<lay('stand')['n'])<yard[2]['n']
 j['ashore']=summary['coach']['exit']
 summary['coach']['walkBackXZ']=pathxz(section(lay('stand'),lay('off-board')))
assert groups(x['coach']['door']for x in stock)==doors
assert summary['coach']['stages']==stages and summary['coach']['seats']==seats
assert all(x['middle42cmBracketed']for x in walks.values())
assert [v['label']for v in e if v['name']=='leg']==['cross-plate','aisle-seat']+(['exit-aisle','walk-off']if target=='ASHORE'else[])
assert [v['key']for v in yard]==wanted
assert [v['key']for v in downs if v['n']>=land['n']and v['key']!='stick']==wanted
assert [v['key']for v in clicks if v['n']>=land['n']and v['key']!='stick']==wanted
for u in yard:
 g=gestures[u['id']]
 assert g[-1]=='click'and g.count('click')==1
 assert [v['key']for v in t if v['id']==u['id']]==[u['key']]*len(g)
for name in ['platform','aisle']+(['stand','off-board','safe-platform']if target=='ASHORE'else[]):
 lyt=lay(name)
 assert hit(lyt['props']['map'])and not lyt['axis']
 assert lyt['props']['stick']['samples']==9 and lyt['props']['settings']['samples']==9
assert all(lay('seated')['buttons'][k]['samples']==9 for k in ('stand','depart','vista'))
assert hit(lay('seated')['props']['map'])
j.update(passengerMovingFrames=sum(q['coach']['v']>0 and q['coach']['lock'] for q in stock),sealedFrames=sum(q['coach']['lock']for q in stock),
 maxBenchGapM=max(q['coach']['peakGap']for q in stock),driverServiceClaimed=any(q['service']for q in stock),
 sameMineState=start['car'],otherCarStationary=True,buttonIds=[q['id']for q in yard])
summary['coach'].update(ride=j,firstSeatSurveyStep=summary['coach'].pop('firstSeatStep'),unintendedStop=False,
 busySamples=sum(v['busy'] for v in stock),walkControlHiddenWhileBusy=True,standEnabledInMotion=False)
summary['layout']=[dict(n=v['n'],label=v['label'],hitControls=sorted(k for k,z in v['props'].items()if hit(z)),yard=sorted(k for k,z in v['buttons'].items()if hit(z)),gearSamples=v['props']['settings']['samples'],stickSamples=v['props']['stick']['samples'])for v in e if v['name']=='layout']
summary['touch']['readyEvents']=[(r['n'],r['key'],r['x'],r['y'])for r in downs]
summary['boundaries']=['Chromium 158 touch emulation, Linux SwiftShader. No hardware performance claim.',
 'Only sampled public UI and solver counters. No inference that every intermediate step was grounded.',
 'No second vehicle operated, no full South Station walk, no save migration or import.',
 'The earlier strict 7.3 cm map transition failure and 11.20 degree uphill hold are not retired.']
assert any(v['seat']=='seated' and v['coach']['v']>.5 for v in stock)
assert len({tuple(c['coach']['handles']) for c in stock})==1
assert summary['map']['totalTeleports']==1
summary['coach']['ride']['emptyRailM']=arr['coach']['total']
summary['coach']['ride']['loadedRailToLastSampleM']=stock[-1]['coach']['total']-arr['coach']['total']
summary['coach']['ride']['yardMineXYZ']=first['mine']
summary['coach']['ride']['windows']=[dict(stage=stage,fromN=group[0]['n'],toN=group[-1]['n'],samples=len(group),firstSpeed=group[0]['coach']['v'],lastSpeed=group[-1]['coach']['v']) for stage,items in groupby(stock,key=lambda q:q['stage']) if(group:=list(items))]
summary['coach']['ride']['budgetDecisions']=[q for q in e if q['name'].startswith('budget-')]
summary['coach']['ride']['lastSample']=dict(n=f[-1]['n'],position=f[-1]['p'],ground=f[-1]['ground'],seat=f[-1]['seat'],hint=f[-1]['hint'],controls=f[-1]['yard'])
summary['closed']=ev('shutdown')['closed']and not ev('shutdown')['connected']
summary['occupiedDeparture']='PASS'
summary['throughReturnAndExit']='PASS'if target=='ASHORE'else'HOLD'
summary['wholeDocumentGrounding']=summary['strict']['everySampleGrounded']
out()
