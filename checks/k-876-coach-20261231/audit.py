"""Independent audit of the sole follow-up Web process. Run python3 -B audit.py.
Both logs are checked byte-for-byte. They are not combined into one gameplay session."""
import json,subprocess,sys,hashlib,lzma
from itertools import groupby
from pathlib import Path
from math import dist,isclose
assert __debug__
from arrival import base,sha,read,take,identity,busy,original as firstReceipt,summary as prior,stored as firstStores
assert sha((base/'arrival.json').read_bytes())=='1f444845b236ced8e76716f3157d9094300265d8d84cc11d73b3ab0f50ac0c20'
assert json.loads(json.dumps(prior))==read('arrival.json')
assert sha((base/'pulse.mjs').read_bytes())=='fe80b134d91067a1b3fefcd530dd7b533f9b60e8349522ea934850446314facf'
original='5cd363a9a4869ed1cd34d4c3dc00ae6e545fd6774a8995cac36d4f248893a56d'
m,raw,lease=take('follow-','resumed','follow.mjs',original)
assert lease['driver']=='edca76b8ef2450b155209ae0509324096eb97194f657950aa10ef526b51c8227'
f,e,t,w,a=[raw[x]for x in ('frames','events','touch','changes','stores')]

import math,statistics
from collections import Counter
def ev(k,label=None,doc=1):
 items=[v for v in e if v['doc']==doc and v['name']==k and (label is None or v.get('label')==label)]
 assert len(items)==1,(k,label,doc,len(items))
 return items[0]
def groups(items):return [k for k,g in groupby(items)]
def at(v):return by[v['doc'],v['n']]
def snap(k,doc=1):return at(ev('snapshot',k,doc))
def lay(k,doc=1):return ev('layout',k,doc)
def still(q):return q['ground']and not(q['axis']or q['busy']or q['dialog'])and q['cap'] and q['anim']=='idle'
def on(q,k):return any(key==k and ready==1 for key,ready,label in q['yard'])
def xyz(p):return p['p']
def xz(p):return p['p'][::2]
def hit(z):return bool(z and z['visible'] and z['hit'] and not z['disabled'] and z['samples'])
def slotname(z):return z['info']['fields']['position']
def save_delta(before,after):
 i,j=before['info']['fields'],after['info']['fields']
 assert set(i)==set(j)
 return sorted(k for k in i if i[k]!=j[k])
def probename(z):
 return {k:z['keys']['slot'][k]for k in ('size','sha256')}
assert len(m['runs'])==1 and not m['runs'][0]['fresh'] and not ev('open-request')['empty']
assert m['viewport']=={'width':800,'height':400}
assert [x['ms']for x in e]==sorted(x['ms']for x in e)
by={(q['doc'],q['n']):q for q in f}
assert len(by)==len(f)
docs=groups(q['doc']for q in f)
assert docs in ([1],[1,2])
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
start=snap('settled')
land=snap('platform')
resume=ev('resume')
assert still(start) and not start['coach'] and still(land)and on(land,'passenger')
assert not any(z['key']in ('ws-land','map','atlas') for z in t)
assert not any(dist(xyz(q),xyz(b))>1.5 for q,b in zip(f,f[1:])if q['doc']==b['doc'])
assert not any(q['name']=='gear-covered' for q in e)
assert resume['priorHash']==firstReceipt and dist(xyz(start),resume['anchor'])<.36
assert math.isclose(dist(xyz(start),resume['anchor']),resume['gap'],abs_tol=1e-8)
assert resume['p']==xyz(start)and resume['n']==start['n']
summary=dict(scope=m['scope'],source=m['source'],web=m['web'],receipt=original,attempts=[lease['result']],
 process=m['runs'][0],exit=lease['exit'],controller=m['outcome'],documents=details,
 firstBootFresh=False,highAll=True,adapting=False,viewport=m['viewport'],validated=identity['webFiles'],originalResources=identity['staticMatched'],
 guards=dict(buffers=2,sealed=True,guard=f[0]['guard'],solverBypasses=0,fallbacks=0,extraRailM=0),
 origin='https://appassets.androidplatform.net/index.html',touch=dict(total=len(t),downs=len(downs),trustedAll=True,
 touchStartToEventListenerMs=dict(median=round(statistics.median(lags),1),max=round(max(lags),1)),
 buttons=[x['key']for x in clicks],stickGestures=sum(1 for x in downs if x['key']=='stick')),
 reopen=dict(prior=firstReceipt,priorStatus='HOLD',mapUses=0,restored=xyz(start),priorPlatform=resume['anchor'],anchorGapM=resume['gap'],summonOffered=True,grounded=True),seconds=lease['elapsedS'])

first=ev('open-request')
assert not first['empty'] and first['bootId']==1
expected={'slot':'windstars.mirror-perf.127k.windstars.u01-g-m02-unified-copy-v2.windstars.save.2',
 'mirror':'windstars.mirror-perf.127k.windstars.u01-g-m02-unified-copy-v2.wind-stars-v1',
 'other':'windstars.u01-g-copy-v2.wayfinding.1'}
hashes={k:sha(v.encode())for k,v in expected.items()}
fields='worldId saveSchemaVersion unlocked stars quests visits items enabled position clock prefs'.split()
assert len(set(z['name']for z in a))==len(a)
stored={z['name']:z for z in a}
assert all(z['local']and z['role']in expected and hashes[z['role']]==z['key'] for z in w)
assert all(z['kind']in ['domStorageItemAdded','domStorageItemUpdated']for z in w)
for z in a:
 info=z['info']; keys=z['keys']
 assert z['session']==0 and z['count']==len(keys)
 assert set(keys) in ({'slot','mirror'},{'slot','mirror','other'})
 assert all(k in expected and keys[k]['key']==hashes[k] for k in keys)
 assert info['schema']==2 and set(info['fields'])==set(fields)
 assert info['quality']==2 and not info['adaptive'] and z['hud']==info['counts']['stars']==0
 assert not set(save_delta(a[0],z))-{'position','clock'}
 assert keys['mirror']['sha256']==sha(b'{"open":[0],"found":[]}')
 assert keys['mirror']==a[0]['keys']['mirror']
 assert keys['slot']['size']>0 and len(keys['slot']['sha256'])==64
 assert ev('storage-'+z['name'],doc=z['doc'])['slot']==keys['slot']['sha256']
assert len(a[0]['keys'])==3 and a[0]['info']['level']=='L+1'
assert a[0]['info']['counts']==dict(stars=0,quests=0,visits=0,unlocked=1,items=0,enabled=0)
assert all(z['info']['level']=='L+1'for z in a[1:])
assert all(z['info']['regionHash']==a[0]['info']['regionHash']for z in a[1:])
slotUpdates=[q for q in w if q['role']=='slot']
assert all(q['kind']=='domStorageItemUpdated'and q['before'] and q['after']for q in slotUpdates)
assert not any(q['role']=='mirror'for q in w)
chain=[(x['doc'],y['doc'])for x,y in zip(slotUpdates,slotUpdates[1:])if x['after']!=y['before']]
assert all(left==1 and right==2 for left,right in chain)
assert slotUpdates[0]['before']==probename(a[0])
trail=[slotUpdates[0]['before']]+[w['after']for w in slotUpdates]
assert all(probename(z)in trail+[u['before']for u in slotUpdates]for z in a if z['doc']==1)
stops=[dict(name=z['name'],doc=z['doc'],n=z['n'],layer=z['info']['level'],size=z['keys']['slot']['size'],
 slot=z['keys']['slot']['sha256'],position=slotname(z),changes=[] if i==0 else save_delta(a[i-1],z))for i,z in enumerate(a)]
summary['storage']=dict(writes=dict(Counter(q['role']for q in w)),mirrorBeforeAfter=a[0]['keys']['mirror'],
 keyDigests=hashes,recorded=stops,noOfficialKeysObserved=True,slotHistoryContinuous=not chain,priorStarProfileOpened=False,
 auditedData='Scoped slot and compatibility mirror hashes. No profile dumps or raw save values.')

yard=[q for q in clicks if q['key'].startswith('yard/')]
assert yard and yard[0]['key']=='yard/passenger'and len([y for y in yard if y['key']=='yard/passenger'])==1
for z in yard:
 key=z['key'][5:]
 assert on(at(z),key)and not z['off'],(z['n'],key,at(z)['yard'])
stock=[q for q in f if q['coach']]
first=stock[0]['coach']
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
  assert not c['door'] and not q['busy']and q['cap'] and c['deck']
  assert not any(on(q,k)for k in ['sit','stand','deploy','depart','retract'])
 if q['seat']!='walk':assert q['busy']and not q['cap']and not c['pass']['capsule']and c['door']and c['fixed']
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

ref=read('origin.json')
assert sha((base/'origin.json').read_bytes())=='0d1a6b45bc8316835936c2d5a9457b59279641b51d5c06aed6662158fb340a4a'
def loc(p):
 return sha(subprocess.check_output(['node','-e',"""const [ref,p]=JSON.parse(process.argv[1])
 process.stdout.write(JSON.stringify({region:ref.site,layer:'L+1',xyz:p.map((x,i)=>x-ref.origin[i]),yaw:0}))""",json.dumps([ref,p])]))
assert all(z['info']['regionHash']==sha(ref['site'].encode())for z in a)
anchor=stock[0]['coach']['foot']
assert all(q['coach']['foot']==anchor for q in stock)
expectedStationHash=loc(anchor)
assert firstStores['plate']['info']['fields']['position']==expectedStationHash
assert resume['anchor']==anchor
assert not set(save_delta(firstStores['plate'],a[0]))-{'clock','position'}
assert firstStores['plate']['keys']['mirror']==a[0]['keys']['mirror']
summary['reopen'].update(priorChanged=save_delta(firstStores['plate'],a[0]),compatibilityMirrorSame=True,priorFreshProfile=True)

assert groups(q['stage']for q in stock)==['calling','docked']
arr=snap('arrived')
docked=[q for q in stock if q['stage']=='docked']
assert on(arr,'deploy') and arr['coach']['deck'] and not arr['coach']['door'] and arr['ground']
assert arr['coach']['legs']==1 and arr['coach']['berth']=='platform'
assert 18.7<arr['coach']['total']<18.8
assert all(q['coach']['total']==arr['coach']['total'] and q['coach']['legs']==1 for q in docked)
assert all(dist(xyz(land),xyz(q))<.16 for q in f if q['doc']==1 and land['n']<=q['n']<=arr['n'])
summary['coach']['arrival']=dict(firstDocked=docked[0]['n'],observedAt=arr['n'],sinceTap=arr['n']-yard[0]['n'],
 speed=arr['coach']['v'],brake=arr['coach']['brake'],berth=arr['coach']['berth'],maxFootDriftM=max(dist(xyz(land),xyz(q))for q in f if q['doc']==1 and land['n']<=q['n']<=arr['n']),
 permitted=arr['coach']['permitted'],hint=arr['hint'],plateStowed=True)

def inspectInputs():
 rec=[]
 for d in downs:
  if d['key']!='stick':continue
  seq=[q for q in t if q['id']==d['id']]
  u,=[q for q in seq if q['kind']=='pointerup']
  assert not u['busy']and u['cap'] and not d['off']and not u['off']
  notes=[q for q in f if q['doc']==d['doc']and d['n']<=q['n']<=u['n']]
  assert all(q['coach']['door']and q['cap']and not q['busy']for q in notes)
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

gears=[q for q in clicks if q['key']in ['settings','close']]
gearEvidence={}
def settings(label,i):
 before,modal,after=[lay(label+x)for x in ('','-open','-closed')]
 u,v=gears[2*(i-1):2*i]
 assert [u['key'],v['key']]==['settings','close']
 assert before['n']<=u['n']<=modal['n']<=v['n']<after['n']
 assert not before['open']and modal['open']and modal['title']=='世界设置' and not after['open']
 assert all(hit(h)and h['samples']==9 for h in [before['props']['settings'],modal['props']['close'],after['props']['settings']])
 shots=[before,u,modal,v,after]
 assert all(z['seat']==('seated'if i==2 else 'walk') and z['busy']==(i==2) and z['cap']==(i!=2) for z in shots)
 if i==0:assert all(0<proj(z['p'])[0]<span and proj(z['p'])[1]<.375 for z in shots)
 elif i==1:assert all(at(z)['coach']['floor']for z in shots)
 else:assert all(at(z)['coach']['pass']['revision']==1 for z in shots)
 drift=max(dist(before['p'],z['p'])for z in shots)
 assert drift<.05 and isclose(dist(before['p'],after['p']),ev('gear-return',label)['drift'],abs_tol=1e-7)
 gearEvidence[label]=dict(start=u['n'],close=v['n'],after=after['n'],title=modal['title'],peakDriftM=drift,seatStable=True)
summary['gear']=gearEvidence
summary['plate']=dict(edge=edge,sill=sill,spanXZ=span,endpoint3D=real,rise=sill[1]-edge[1],
 crossings=walks)


walks['enter']=crossing('enter',bridge['n'],lay('aisle')['n'])
footUI(lay('aisle'))
footUI(lay('aisle-closed'))
assert snap('seat-offer')['coach']['floor']and on(snap('seat-offer'),'sit')
settings('aisle',1)
chairUI(lay('seated'))
assert at(lay('seated'))['coach']['pass']['revision']==1 and not on(at(lay('seated')),'retract')
assert dist(xz(lay('seated')),xz(lay('platform')))>1.5
settings('seated',2)
chairUI(lay('seated-closed'))
assert len(gears)==4
for key in ('aisle','seat'):
 assert slotname(stored[key])==expectedStationHash
assert slotname(stored['resume'])!=expectedStationHash
summary['storage'].update(anchor=anchor,expectedAnchorHash=expectedStationHash,
 matched=[x['name']for x in a if slotname(x)==expectedStationHash],
 policy='Compare the full position field digest with world.locate(foot,0) using the base site offset. No seat coordinates restored.')
summary['coach'].update(seated=lay('seated')['p'],firstSeatStep=lay('seated')['n'],
 footControlsHidden=sorted(controls),seatButtons=[k for k,v in lay('seated')['buttons'].items() if hit(v)])

chairUI(lay('outside'))
chairUI(lay('inside'))
assert at(lay('outside'))['vista']=='true' and at(lay('inside'))['vista']=='false'
toggle=[q for q in yard if q['key']=='yard/vista']
assert [q['vista']for q in toggle]==['false','true']
assert [v['text']for v in e if v['name']=='tap'and '="vista"'in v['selector']]==['观景模式','返回车内']
assert all(q['p']==lay('seated')['p'] and q['seat']=='seated'and q['busy']and not q['cap']for q in toggle)
assert not any(q['key']in controls for q in downs if q['busy'])
assert all(q['p']==lay('seated')['p'] and not q['axis']and q['act']=='idle' for q in stock if q['seat']=='seated')
summary['coach']['vista']={'outside':lay('outside')['n'],'inside':lay('inside')['n'],'verified':'trusted taps and pressed state, no pixel comparison'}

footUI(lay('stand'))
assert at(lay('stand'))['coach']['floor']
assert at(lay('stand'))['coach']['pass']['revision']==2
assert 'stand'in summary['coach']['seats']
summary['coach']['upright']=dict(n=lay('stand')['n'],p=lay('stand')['p'],footControls=sorted(live(lay('stand'))))

footUI(lay('off-board'))
footUI(lay('safe-platform'))
walks['leave']=crossing('leave',lay('stand')['n'],lay('off-board')['n'],False)
out=at(lay('off-board')); safe=at(lay('safe-platform'))
assert out['coach']['deck'] and out['coach']['door'] and not out['coach']['floor'] and on(out,'retract')
assert safe['coach']['deck'] and not safe['coach']['door'] and not safe['coach']['floor'] and on(safe,'deploy')
assert still(safe) and dist(xyz(safe),anchor)<.32
assert dist(xz(out),xz(lay('stand')))>1.8 and ev('stepped-off')['n']>=safe['n']
summary['coach']['exit']=dict(n=safe['n'],position=xyz(safe),plateStowed=not safe['coach']['door'],walking=True,ground=True,footGapM=dist(xyz(safe),anchor))

chairUI(lay('back-at-window'))
assert ev('time-choice')['walkBothWays']
deploys=[q for q in yard if q['key']=='yard/deploy']
assert len(deploys)==2 and deploys[1]['n']>ev('stepped-off')['n']
again=[q for q in stock if q['n']>deploys[1]['n']and q['coach']['door']and q['seat']=='walk']
walks['reenter']=crossing('reenter',again[0]['n'],again[-1]['n'])
assert at(lay('back-at-window'))['coach']['pass']['revision']==3
assert summary['coach']['seats']==['walk','sit','seated','stand','walk','sit','seated']
summary['coach']['secondSeat']=dict(n=lay('back-at-window')['n'],position=lay('back-at-window')['p'],sameStoppedCar=True)

assert all(c['doc']==1 for c in clicks)
assert ev('navigation',doc=2)['entry'] and ev('reload-request',doc=2)['fromSeat']=='seated'
assert ev('reload-request',doc=2)['speed']==0
before=ev('refresh-stationary')
assert before['seat']=='seated'and before['speed']==0
assert at(before)['busy'] and not at(before)['cap'] and at(before)['coach']['brake']=='brake'
assert stock[-1]['seat']=='seated' and stock[-1]['coach']['v']==0
assert stored['before-reload']['doc']==1 and stored['restored']['doc']==2
assert slotname(stored['before-reload'])==expectedStationHash
assert all(slotname(z)==expectedStationHash for z in (stored['aisle'],stored['seat'],stored['before-reload']))
initial=snap('settled',doc=2)
assert not any(q['coach']for q in f if q['doc']==2)
assert still(initial)and not initial['coach']and not initial['rideCSS']
safeAgain=snap('passenger-available',doc=2)
assert still(safeAgain)and on(safeAgain,'passenger') and not safeAgain['coach']
diffA=dist(xyz(initial),anchor)
diffS=dist(xyz(initial),before['previous'])
assert diffA<.36 and diffS>1 and dist(xyz(initial),xyz(safeAgain))<.2
assert abs(ev('restored',doc=2)['nearest']-diffA)<1e-7
assert ev('restored',doc=2)['layer']=='L+1'
footUI(lay('after-reload',doc=2))
assert not set(save_delta(stored['before-reload'],stored['restored']))-{'position','clock'}
summary['refresh']=dict(sourceStep=before['n'],source=before['previous'],preSeat=True,verdict='grounded platform and original summon offered',
 doc=2,n=initial['n'],position=xyz(initial),layer='L+1',toAnchorM=diffA,toSeatM=diffS,footRestored=True,
 canCall=safeAgain['n'],canCallHint=safeAgain['hint'],changed=save_delta(stored['before-reload'],stored['restored']))

assert [z['key']for z in yard]==['yard/passenger','yard/deploy','yard/sit','yard/vista','yard/vista','yard/stand','yard/retract','yard/deploy','yard/sit']
assert [z['name']for z in a]==['resume','arrived','aisle','seat','off-board','before-reload','restored']
assert len(t)>0 and all(v['kind']!='pointercancel'for v in t)
assert all(z['permitted'] and z['ground'] for z in e if z['name']=='leg')
for k in ['cross-plate','aisle-seat','exit-aisle','walk-off','return-aisle','return-seat']:
 leg=ev('leg',k)
 assert any(v['key']=='stick'and leg['start']<=v['n']<leg['to']for v in downs)
assert not any(q['key'].startswith('yard/') or q['key']in controls for q in t if q['doc']==2)
assert all(not x['axis'] and x['coach']['queued']==0 and x['coach']['charge']==0 for x in stock if x['busy'])
assert all(x['hint']and x['seat']=='seated'and not x['cap'] for x in stock if x['vista'] in ('true','false')and x['seat']=='seated')
assert all(q['axis']=='' for q in f if q['doc']==2)
assert m['runs'][0]['version']==prior['process']['version']
assert m['runs'][0]['files']==89
assert summary['coach']['id']==prior['coach']['id']
assert isclose(summary['coach']['measuredM'],prior['coach']['measuredM'],abs_tol=.005)
summary['status']='PASS / occupied stopped passenger coach, return on foot, reboard same car, seated reload to safe platform'
summary['continuity']='Independent launch of the same test directory. No save import or movement shortcut. First process remains HOLD.'
afterReload=[z for z in slotUpdates if z['doc']==2]
assert len(afterReload)==2 and all(z['n']==None for z in afterReload)
assert afterReload[0]['before']==probename(stored['before-reload'])
assert afterReload[-1]['after']==probename(stored['restored'])
assert afterReload[0]['after']==afterReload[1]['before']
assert not chain
assert summary['refresh']['changed']==['clock','position']
assert all(q['ground']for q in f)
assert all(q['coach']['same']and q['coach']['v']==0 and q['coach']['brake']=='brake'for q in docked)
assert not any(q['key']=='yard/stop' for q in clicks)
assert all(z['info']['counts']==a[0]['info']['counts']for z in a)
assert all(set(z['keys'])=={'slot','mirror','other'} for z in a)
assert sum(1 for q in downs if q['key']=='stick')==6
assert all(z['session']==0 for z in a)
summary['storage']['reloadChain']=[afterReload[0]['before']]+[z['after']for z in afterReload]
summary['storage']['reloadNotes']='Two updates after reload request and before first new frame. No intermediate save contents observed. Last slot digest matches new document.'
summary['storage']['evidenceThroughReload']=True
summary['seatControls']=[dict(label=l['label'],n=l['n'],seat=l.get('seat','walk'),walking=sorted(live(l)),buttons=[k for k,v in l['buttons'].items()if hit(v)],gear=hit(l['props']['settings']))for l in e if l['name']=='layout'and not l['open']]
summary['groundedAll']=all(q['ground']for q in f)
summary['worldPathXZ_M']=sum(dist(xz(q),xz(v))for q,v in zip(f,f[1:])if q['doc']==v['doc']==1 and not q['busy'] and not v['busy'])
summary['worldPathDefinition']='Horizontal sampled avatar movement outside seat transitions. No change of document or vehicle mileage counted.'

assert not m['errors']and m['runs'][0]['clean']and m['runs'][0]['openedAt']<m['runs'][0]['closedAt']
assert len([z for z in e if z['name']=='open-request'])==1 and m['documents']==len(docs)
assert len([z for z in e if z['name']=='navigation'])==len(docs)-1
assert e[-1]['name']=='complete'and m['outcome']=='COMPLETE'and lease['exit']==0
assert all(x['maxStepGap']<=6 for x in details)
assert all(not x['airborneWalkSamples']for x in details)
assert all(x['middle42cmBracketed']for x in walks.values())
assert len([x for x in clicks if x['key']=='map'])==0
assert all(q['key']not in ('yard/depart','yard/return','yard/stop','yard/restart') for q in t)
summary['boundaries']=['Linux Chromium touch emulation using the offline launcher and SwiftShader. No Android, Windows, physical panel, hardware FPS or camera pixel inspection.',
 'One separate follow-up launch of the same test profile. No map or import in this launch. The first process remains HOLD and is verified independently.',
 'Every observation is a sampled rendered frame, not a record of every individual physics step.',
 'The center 42 cm is part of the actual measured span; no 42 cm dock roll or track extension was performed.',
 'No passenger departure, east turnaround, mine exchange, continuous end-to-end route, player data access or save migration.']
print(json.dumps(summary,ensure_ascii=False,indent=2))
