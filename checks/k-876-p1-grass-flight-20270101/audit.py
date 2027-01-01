"""Offline review for a single unmodified P1 Driving QA session. No game or test profile needed."""
from pathlib import Path
from math import dist,isfinite
from itertools import pairwise,groupby
from collections import Counter
import hashlib,json,lzma,sys
if not __debug__:raise SystemExit('enable assertions')
here=Path(__file__).resolve().parent
def sha(b):return hashlib.sha256(b).hexdigest()
def read(name):return (here/name).read_bytes()
def obj(name):return json.loads(read(name))
o,lease,stream=obj('origin.json'),obj('lease.json'),obj('stream.json')
m=o['info']
assert o['previous']=='8616b24596c7259ce79ee9f453144b86dcb2e37c'and o['requiresFresh']
assert o['manifest']=='5dcd3826185a3900dc132a6dfcae2ff5b50c84cb2a81f3c4506b19290e008581'
assert o['previousStrict']==dict(visit='cef8e16',step=92,strictEveryGrounded='FAIL',settlingM=.073311)
assert o['meadow']==[0,115]and o['heading']==0 and o['targetMetres']==25.2
assert o['previousFlightUsedAsNewResult']is False and o['previousExactXYZAvailable']is False
assert m['web']=='61871e5a08240f0b2014306e0e886a54e9c8dc8874f5b91cf5b6464734653d3e'==lease['candidate']
assert m['qaSource']=='906370fc1e32ea02dfb4cc3952fe2e159cd37da4e4099956779bed46de560c95'
assert m['drySource']=='34267cc88a3c14bd32276e876be7d350b503556814c215638df50d0540e6d145'
assert m['archive']=='6bdf95e59194e58b904df7e1d4355356fa6d8f6b3cadf911c34e581199a955af'
assert m['count']==101 and m['art']==70 and o['versions']['@dimforge/rapier3d-compat']=='0.17.3'
assert sha(read('survey.json'))==o['surveySHA']=='83852394d223940a063bf501314cb4ca2e58956e64c713f068683ae254ae4e34'
survey=obj('survey.json')
assert survey['route']['minY']>3 and survey['baseWaterY']==0
assert survey['route']['x']==[-3,3]and survey['route']['z']==[78,116]
for _,x,z,r in survey['plotProxiesNear']:
 assert abs(x)-r>3+o['bodyRadius']or z+r<78-o['bodyRadius']
for k,h in survey['inputSHA'].items():
 if k in m['inspect']:assert h==m['inspect'][k]
historical=o['old']
assert historical['commit']=='80c3859943f4cb6718c011e088c966b19fa95d28'
assert historical['run']=='k571flight'and historical['scene']=='meadow'and historical['quality']==1
assert historical['fallbackFrames']==23 and historical['samples']==34 and historical['steps']==204
assert [r['active']for r in historical['transition']]==[106,7784]
assert [r['ownerSteps']for r in historical['transition']]==[414,420]
assert historical['fallback']==['out-of-domain-or-motion']
if '--prior' in sys.argv:
 prev=Path(sys.argv[sys.argv.index('--prior')+1])
 manifest=(prev/'SHA256SUMS').read_bytes()
 assert sha(manifest)==o['manifest']
 for line in manifest.decode().splitlines():
  h,name=line.split('  ')
  assert name==Path(name).name and sha((prev/name).read_bytes())==h
 assert json.loads((prev/'r571.json').read_bytes())==historical
 assert json.loads((prev/'origin.json').read_bytes())['info']==m
 lineage=(prev/'lineage.json').read_bytes()
 assert sha(lineage)==o['lineageFile']
 current=json.loads(lineage)
 assert current['drySource']==m['drySource']and current['web']==m['web']and current['matchingHunks']==15
 assert 'VITE_WS_PRIVATE_P0_FORGE_58'in current['enabled']
assert sha(read('lease.json'))==stream['lease']and sha(read('origin.json'))==lease['build']and sha(read('grass.mjs'))==lease['driver']
assert lease['attempts']==1 and lease['exclusive']and lease['started']
xz=read('grass.jsonl.xz');raw=lzma.decompress(xz)
assert sha(xz)==stream['compressedSHA256']and len(xz)==stream['compressedBytes']
assert sha(raw)==stream['sha256']and len(raw)==stream['bytes']and raw.endswith(b'\n')
events=list(map(json.loads,raw.splitlines()))
assert sha(raw)=='ab642d2a2f51ccaf836e3600c8246fc23d0ec4a945205c12c3fb3b5e1f7549d6'
assert len(events)==stream['events']==123 and all(a['ms']<=b['ms']for a,b in pairwise(events))
def tags(k):return [e for e in events if e['tag']==k]
def one(k):q,=tags(k);return q
def point(v):return [v['p'][0],v['p'][2]]
def radius(v):return dist(point(v),o['meadow'])
def agl(v):
 x,y,z=v['p']
 i,j=int(z)-70,int(x//1)+5
 assert 0<=i<47 and 0<=j<10
 u,w=x+5-j,z-70-i
 def height(k):
  row=survey['grid'][k]
  assert row[0]==k+70
  return row[j+1]*(1-u)+row[j+2]*u
 return y-(height(i)*(1-w)+height(i+1)*w)
def length(rows):return sum(dist(point(a),point(b))for a,b in pairwise(rows))
def chain(rows,k):return [x for x,_ in groupby(v[k]for v in rows)]
def rg(data):return [min(data),max(data)]
def extent(rows,fn):return rg(list(map(fn,rows)))
def snap(v):return dict(step=v['n'],p=v['p'],fromSpawnXZ=round(radius(v),4),surveyAGL=round(agl(v),4),anim=v['anim'],pose=v['pose'],
 grounded=v['ground'],wingPct=v['wingPct'],energyPct=v['energyPct'],active=v['sealed']['active'],registered=v['colliders'])
frames=tags('frame')
byN={v['n']:v for v in frames}
def at(k):return byN[one(k)['n']]
def band(a,b):return [v for v in frames if a['n']<=v['n']<=b['n']]
def resting(v):return v['ground']and v['anim']=='idle'and v['stick'][4]and not v['axis']and abs(agl(v))<.32

ref=obj('reference.json')
assert ref['sampledCommit']==historical['commit'] and ref['source']==historical['directory']+'/README.zh-CN.md'
assert ref['reportBlob']=='1c8e3cd08c5f2a3504e7fedbefb12e2dc2780b24'and '25.2 米'in ref['sourceNote']
r=[dict(zip(ref['columns'],v,strict=True))for v in ref['rows']]
assert [v['ownerSteps']for v in r]==list(range(354,553,6))and all(v['steps']==6 for v in r)
assert [v['serial']for v in r]==list(range(57,91))and [v['active']for v in r]==[106]*11+[7784]*23
assert [v['fallbackFlag']for v in r]==[0]*11+[1]*23
assert r[-1]['fullIndexes']-r[0]['fullIndexes']==ref['metrics']['indexDelta']==141
assert all({k:v[k]for k in q}==q for q,v in zip(historical['transition'],r[10:12],strict=True))
assert ref['metrics']['transition']['reason']==historical['fallback'][0]

start,opened,ready=map(one,['start','opened','ready'])
assert start['baseline']==o['previous']
assert start['fresh']and start['high']and start['web']==m['web']and start['source']==m['qaSource']
assert start['profile']==m['profile']and start['launcher']==m['launcher']
assert opened['entry']and opened['fresh']and opened['css']and opened['profileOnly']and opened['browser']==o['oldVersion']
assert ready['gl']and ready['ready']=='1'and ready['coarse']and ready['multi']>=1 and ready['css']
assert not any(tags(k)for k in ('keyboard','runtime','navigations','hold','reload','pick','map','atlas','choose'))
assert lease['exit']==0 and lease['elapsedS']<1320
assert events[-1]==one('closed')and events[-2]==one('complete')
assert all(not q[k] for q in events[-2:]for k in ('errors','navigations','filesChosen','downloads'))
assert all(events[-1][k]for k in ('closed','disconnected','expectedOnly'))and not events[-1]['exportsMade']
assert len(frames)==len(byN) and list(byN)==list(range(48,535,6))
assert all(0<b['n']-a['n']<=6 for a,b in pairwise(frames))
assert all(len(v['p'])==3 and all(map(isfinite,v['p'])) for v in frames)
startPoint=at('meadow')
assert resting(startPoint)and radius(startPoint)<.08 and abs(agl(startPoint))<.08
assert all(v['quality']==2 and not v['adaptive']and v['size']==[800,400]for v in frames)
assert all(v['level'].startswith('L0')and 3<=v['p'][1]<28 and abs(v['p'][0])<=3 and 78<=v['p'][2]<=116 for v in frames)
assert all(v['hp']=='100%'and v['phase']=='walk'and not v['busy']and v['cap']and not v['dialog'] for v in frames)
assert all(v['bones']==65 and v['clips']==28 for v in frames)
assert all(v['closed']==[True]*6 and v['sealed']['buffers']==[True,True] for v in frames)
assert all(v['guard']['vehicles']==5 and v['guard']['lifts']==2 and v['bodies']==v['guard']['bodies']==627 for v in frames)
assert all(0<v['sealed']['active']<=v['sealed']['total']==v['guard']['owned']==7784<v['colliders'] for v in frames)
assert all(0<v['wingPct']<=100 and 0<v['energyPct']<=100 for v in frames)
# Fixed-step deltas at the stock flight limit (17 m/s) plus wind. Never use relative
# position from another run. This cannot rule out a discontinuity inside a display interval.
def speed(a,b):
 return 60*dist(a['p'],b['p'])/(b['n']-a['n'])
def forwardSpeed(a,b):
 return 60*(a['p'][2]-b['p'][2])/(b['n']-a['n'])
assert max(speed(a,b)for a,b in pairwise(frames))<18
assert all(agl(f)>-.32 for f in frames)
touch=tags('touch')
assert all(e['trusted']and e['touch']=='touch'and e['key']==e['under']and not e['dialog']for e in touch)
assert all(v['n'] in byN and byN[v['n']]['p']==v['p'] for v in touch)
assert not any(v['kind']=='pointercancel'for v in touch)
assert [v['selector'] for v in tags('tap')]==['#R','#R']
assert all(v['enabled']for v in tags('tap'))
assert [v['key']for v in tags('contact')]==['stick','run','stick']
assert all(v['verified']for v in tags('contact'))

def byKind(name):return [q for q in touch if q['kind']==name]
downs=byKind('pointerdown')
ups=byKind('pointerup')
assert [v['key']for v in downs]==['R','stick','run','R','stick']
assert len(downs)==len(set(t['id']for t in downs)) and len(ups)==len(downs)
assert [t['id']for t in ups]==[t['id']for t in downs]
for i,(t,u)in enumerate(zip(downs,ups,strict=True)):
 assert t['key']==u['key'] and t['n']<=u['n']
 assert t['ms']<=u['ms'] and (not i or ups[i-1]['ms']<=t['ms'])
 boxKey={'stick':'stick','run':'runBox','R':'rBox'}[t['key']]
 x,y,w,h,hit=byN[t['n']][boxKey]
 assert hit and x==t['x'] and abs(y-t['y'])<.41*min(w,h)
 order=[e['kind']for e in touch if e['id']==t['id']]
 assert order[0]=='pointerdown' and order.count('pointerup')==1
 assert order.count('click')==1 if t['key']=='R' else order.count('click')<=1
move,=byKind('pointermove')
assert move['key']=='stick'and move['id']==downs[1]['id']
assert downs[1]['y']==move['y']-80 and downs[1]['x']==move['x']
assert downs[1]['n']<move['n']<ups[1]['n']
launch,push,dive,fold,walk=[byN[q['n']]for q in downs]
brake=byN[move['n']]
release,stopDive,stopWalk=[byN[ups[i]['n']]for i in [1,2,4]]
assert resting(launch)and launch['buttons']==dict(r='',run='奔跑',jump='跃')
assert launch['wingPct']==launch['energyPct']==100
assert all(t['buttons']==dict(r='收翼',run='俯冲',jump='升')for t in downs[1:4])
assert len([q for q in tags('notice')if '龙翼巡游'in q['text']])==1
assert resting(walk)and walk['buttons']['run']=='奔跑'and walk['buttons']['jump']=='跃'
assert launch['n']<push['n']<brake['n']<release['n']<=dive['n']<stopDive['n']<=fold['n']<walk['n']<stopWalk['n']
powered=band(launch,fold)
assert all(q['buttons']['r']=='收翼'and q['anim']=='flight'for q in powered[1:]if not q['ground'])
assert all(abs(q['wingPct']-(100-.09*(q['n']-launch['n'])))<.001 for q in powered)
assert all(q['energyPct']==100 for q in powered)
forward=band(push,brake)
assert all(v['anim']=='flight'and not v['ground'] for v in forward)
assert all(v['axis']=='translate(0px, -39px)'for v in forward[1:])
assert all(v['axis']=='translate(0px, 39px)'for v in band(brake,release)[1:])
assert all(not v['axis']for v in band(release,walk)[1:])
assert all(forwardSpeed(a,b)>0 for a,b in pairwise(forward))
assert max(forwardSpeed(a,b)for a,b in pairwise(forward))>16.8
assert launch['p'][2]-brake['p'][2]>o['targetMetres']
assert push['p'][2]-brake['p'][2]>o['targetMetres']
before,after=next((a,b)for a,b in pairwise(forward)if push['p'][2]-a['p'][2]<o['targetMetres']<=push['p'][2]-b['p'][2])
assert (before['n'],after['n'])==(204,210)and at('forwardLimit')==after
assert after['n']==one('brakeRequest')['n']and move['n']==222
assert release['n']==252 and at('brakeRelease')['n']==240
assert any(v['pose']=='air-brake'for v in band(release,dive))
assert dive['p'][1]-stopDive['p'][1]>1 and not dive['ground']

# Select contact by measured state, not on a driver marker or a prediction.
air=band(launch,walk)[1:]
contact=next(v for v in air if v['ground'])
settled=at('groundRest')
finish=at('walkRest')
assert launch['n']<contact['n']<=at('groundContact')['n']<=settled['n']<=walk['n']<finish['n']
assert all(not v['ground']and v['anim']in ('flight','glide') for v in air if v['n']<contact['n'])
assert all(v['ground']for v in band(contact,finish))
assert resting(settled)and resting(finish)
assert at('folded')['buttons']['r']!='收翼'and at('folded')['buttons']['jump']=='跃'
assert 78<=contact['p'][2]<=97 and abs(agl(contact))<.32
assert any(v['pose']=='dive'for v in band(dive,contact))
assert any(v['pose']=='approach'for v in band(dive,contact))
assert all(v['buttons']['jump']=='跃'and v['buttons']['run']=='奔跑'for v in band(walk,finish))
assert all(v['axis']=='translate(0px, 39px)'for v in band(walk,stopWalk)[1:])
assert finish['p'][2]-walk['p'][2]>1.30 and finish['p'][1]>walk['p'][1]
assert len([v for v in tags('notice')if '星光'in v['text']])==1
assert all(v['hp']=='100%'for v in frames)
assert len(touch)==15 and walk['n']==480 and stopWalk['n']==516 and finish['n']==534
milestones={'spawn':startPoint,'rDown':launch,'powered':at('powered'),'press':push,'preTarget':before,
 'postTarget':after,'reverse':brake,'maxNorth':min(air,key=lambda v:v['p'][2]),'release':release,'braked':at('braked'),
 'topY':max(air,key=lambda v:v['p'][1]),'dive':dive,'diveUp':stopDive,'foldDown':fold,'folded':at('folded'),
 'firstContact':contact,'settled':settled,'walk':walk,'walkUp':stopWalk,'rest':finish}

# Full query-index rebuilds briefly include all actors in stock Rapier. They are not
# permanent sealed-cell wakeups. Keep every cumulative counter, including refusals.
def count(v,group,k):return v[group][k]
def delta(a,b,group,k):return count(b,group,k)-count(a,group,k)
def why(a,b,group,key):
 x,y=a[group][key],b[group][key]
 inc={k:y.get(k,0)-x.get(k,0)for k in sorted(set(x)|set(y))if y.get(k,0)!=x.get(k,0)}
 assert all(n>=0 for n in inc.values())
 return inc
def counters(a,b):
 seg=band(a,b)
 def n(group,key):return delta(a,b,group,key)
 return dict(samples=len(seg),first=a['n'],last=b['n'],intervalSteps=b['n']-a['n'],animations=chain(seg,'anim'),poses=chain(seg,'pose'),
  netXZ=round(dist(point(a),point(b)),5),advance=round(a['p'][2]-b['p'][2],5),path3d=round(sum(dist(s['p'],t['p'])for s,t in pairwise(seg)),5),
  xzMetres=round(length(seg),5),rise=round(b['p'][1]-a['p'][1],5),sampledY=extent(seg,lambda v:v['p'][1]),
  wingPct=extent(seg,lambda v:v['wingPct']),energyPct=extent(seg,lambda v:v['energyPct']),
  active=extent(seg,lambda v:v['sealed']['active']),registered=extent(seg,lambda v:v['colliders']),
  queries=n('sealed','queries'),fullIndexes=n('sealed','fullIndexes'),controllers=n('sealed','controllers'),
  woken=n('sealed','wokenHandles'),retired=n('sealed','retiredHandles'),sealedChanges=n('sealed','changes'),
  localReads=n('local','reads'),demand=n('local','demand'),stepBuilds=n('local','stepBuilds'),explicit=n('local','explicit'),
  localWhy=why(a,b,'local','why'),queryRefused=n('query56','refused'),declined=why(a,b,'query56','declined'),
  newlyActivated=n('solver','activated'),invalidated=n('solver','invalidated'),masked=extent(seg,lambda v:v['solver']['masked']),solverSteps=n('solver','steps'),solverRestored=n('solver','restored'),bypass=n('solver','bypass'),
  guardFallbacks=n('guard','fallbacks'),fullFrames=sum(v['sealed']['active']==v['sealed']['total'] for v in seg),
  guardReasons=sorted({v['guard']['reason']for v in seg if v['guard']['reason']}),sealedReasons=sorted({v['sealed']['fallback']for v in seg if v['sealed']['fallback']}),firstSealedReason=a['sealed']['fallback'],lastSealedReason=b['sealed']['fallback'])
counterKeys={'sealed':['steps','queries','changes','controllers','updates','fullIndexes','wokenHandles','retiredHandles'],
 'guard':['checks','fallbacks','plans'],'solver':['steps','restored','bypass'],'local':['steps','reads','deferred','explicit','demand','stepBuilds'],
 'query56':['refused']}
for v in frames:
 a=v['sealed'];g=v['guard'];s=v['solver'];u=v['local'];q=v['query56']
 assert a['steps']==v['n'] and a['pinned']>=2 and a['controllers']==v['n']
 assert s['restored']+s['bypass']==s['steps']==v['n']
 assert u['steps']==u['stepBuilds']+u['deferred'] and q['refused']==sum(q['declined'].values())
 assert not g['reason']or g['fallbacks']>0
for a,b in pairwise(frames):
 for group,keys in counterKeys.items():
  assert all(delta(a,b,group,k)>=0 for k in keys)
assert all(v['local']['steps']==v['n'] for v in frames)
rollbacks=[snap(v)for v in frames if v['sealed']['fallback']or v['guard']['fallbacks']or v['guard']['reason']or v['solver']['bypass']]
full=[v['n']for v in frames if v['sealed']['active']==v['sealed']['total']]
windows=[]
for a,b in pairwise(frames):
 step=b['n']-a['n']
 windows.append(dict(after=a['n'],at=b['n'],dn=step,anim=b['anim'],pose=b['pose'],ground=b['ground'],
    streamCell=[int(b['p'][k]//32)for k in (0,2)],registeredDelta=b['colliders']-a['colliders'],
    stepBuilds=delta(a,b,'local','stepBuilds'),explicit=delta(a,b,'local','explicit'),demand=delta(a,b,'local','demand'),
    p=[round(v,5)for v in b['p']],speedXZ=round(60*dist(point(a),point(b))/step,4),wing=b['wingPct'],stamina=b['energyPct'],
    active=b['sealed']['active'],registered=b['colliders'],unmaskedNew=delta(a,b,'solver','activated'),masked=b['solver']['masked'],
    queries=delta(a,b,'sealed','queries'),indexes=delta(a,b,'sealed','fullIndexes'),
    why=why(a,b,'local','why'),declined=why(a,b,'query56','declined'),woken=delta(a,b,'sealed','wokenHandles'),
    sealedReason=b['sealed']['fallback'],guardReason=b['guard']['reason'],guardFallback=delta(a,b,'guard','fallbacks'),
    bypass=delta(a,b,'solver','bypass'),restored=delta(a,b,'solver','restored')))
changes=[q for q in windows if q['why']or q['declined']or q['unmaskedNew']or q['woken']or q['sealedReason']or q['guardReason']or q['bypass']or q['indexes']or q['guardFallback']or q['active']!=byN[q['after']]['sealed']['active']]

# No inference from the total number of registered objects. The old failure was
# a latched sealed owner, distinct from a local query refresh or solver activation.
assert not rollbacks and not full
assert all(v['sealed']['pinned']==2 and v['sealed']['active']==106 and not v['sealed']['changes']and not v['sealed']['wokenHandles']and not v['sealed']['retiredHandles'] for v in frames)
assert all(v['guard']['fallbacks']==0 and not v['guard']['reason']and v['sealed']['fallback']==''for v in frames)
assert all(v['solver']['steps']==v['solver']['restored'] and not v['solver']['bypass'] for v in frames)
assert all(v['solver']['masked']>0 and v['solver']['masked']==v['solver']['remaining'] for v in frames)
assert all(v['guard']['checks']==v['n']+1 and v['guard']['plans']+v['guard']['covered']==v['guard']['checks']for v in frames)
assert all(v['sealed']['fullIndexes']==v['local']['stepBuilds']+v['local']['explicit']+1 for v in frames)
assert all(q['stepBuilds']+q['explicit']==q['indexes'] and q['demand']<=q['explicit'] for q in windows)
assert all(q['demand']+q['stepBuilds']==sum(q['why'].values())for q in windows)
assert all(not q['bypass'] and q['dn']==q['restored']and not q['guardFallback']and not q['woken']for q in windows)

assert contact['n']==456 and fold['n']==444 and at('folded')['n']==450 and at('folded')['anim']=='glide'
assert abs(fold['wingPct']-66.52)<.001 and abs(at('folded')['energyPct']-99.5)<.001
assert abs(contact['wingPct']-67.48)<.001 and contact['energyPct']==100 and not fold['ground']
assert all(v['ground']for v in band(frames[0],launch))
assert all(not v['ground']for v in band(launch,contact)[1:-1])
sections={
 'readyToR':counters(frames[0],launch),
 'climb':counters(launch,push),
 'stickForward':counters(push,brake),
 'stickReverse':counters(brake,release),
 'stickReleased':counters(release,dive),
 'diveHeld':counters(dive,stopDive),
 'coast':counters(stopDive,fold),
 'foldToContact':counters(fold,contact),
 'contactToWalk':counters(contact,walk),
 'walk':counters(walk,finish),
 'afterWalk':counters(finish,frames[-1])}

total=counters(frames[0],frames[-1])
upper=counters(launch,contact)
held=counters(push,brake)
strict=counters(launch,byN[launch['n']+historical['steps']])
cross=counters(before,after)
assert upper['intervalSteps']==384 and upper['solverRestored']==upper['controllers']==upper['intervalSteps']
assert upper['active']==[106,106]and upper['queries']==48927 and upper['localReads']==48664
assert upper['stepBuilds']==5 and upper['explicit']==3 and upper['fullIndexes']==8
assert upper['newlyActivated']==4 and upper['masked']==[6139,6143]and upper['invalidated']==0
assert upper['demand']==upper['queryRefused']==1 and upper['localWhy']=={'periodic':5,'castRayAndGetNormal':1}
assert upper['declined']=={'player/castRayAndGetNormal':1}
assert next(q for q in windows if q['at']==contact['n'])['declined']==upper['declined']
assert held['active']==[106,106]and held['demand']==held['queryRefused']==0
assert held['fullIndexes']==2 and held['stepBuilds']==held['explicit']==1
assert held['localWhy']==dict(periodic=1)and held['newlyActivated']==4
assert held['solverSteps']==held['solverRestored']==held['controllers']==120
assert strict['intervalSteps']==204 and strict['samples']==35 and strict['fullIndexes']==4
assert not cross['fullIndexes']and not cross['guardFallbacks']and not cross['bypass']
assert cross['queries']==753 and cross['intervalSteps']==cross['solverRestored']==6
assert all(sum(q[k] for q in windows)==total[kk] for k,kk in [
 ('indexes','fullIndexes'),('stepBuilds','stepBuilds'),('explicit','explicit'),('queries','queries'),('unmaskedNew','newlyActivated'),
 ('restored','solverRestored'),('bypass','bypass'),('woken','woken'),('guardFallback','guardFallbacks'),('dn','intervalSteps')])
for k in ('intervalSteps','queries','fullIndexes','controllers','woken','retired','sealedChanges','localReads','demand','stepBuilds','explicit','queryRefused','solverSteps','solverRestored','bypass','guardFallbacks','newlyActivated'):
 assert sum(s[k]for s in sections.values())==total[k]
def compact(w):
 return dict(step=w['n'],ms=w['ms'],key=w['key'],kind=w['kind'],pointer=w['id'],x=w['x'],y=w['y'],trusted=w['trusted'])
def view(a,b):
 return dict(seconds=(b['n']-a['n'])/60,steps=b['n']-a['n'],netXZ=round(dist(point(a),point(b)),6),
             north=round(a['p'][2]-b['p'][2],6),pathXZ=round(length(band(a,b)),6))
def keyed(v):return tuple(int(c//32) for c in point(v))
edges=[dict(a=a['n'],b=b['n'],cells=[keyed(a),keyed(b)],n=[a['colliders'],b['colliders']],changed=delta(a,b,'local','explicit'),
            demand=delta(a,b,'local','demand'),fallback=b['sealed']['fallback'])for a,b in pairwise(frames)if keyed(a)!=keyed(b)or a['colliders']!=b['colliders']]
touchLag=[]
for t in tags('contact')+[one('brakeRequest')]:
 k=t.get('key','stick')
 target=next(d for d in touch if d['key']==k and d['kind']in ['pointerdown','pointermove']and d['ms']>=t['ms'] and d['x']==t['x'] and d['y']==t['y'])
 touchLag.append(dict(key=k,kind=target['kind'],request=t['n'],arrived=target['n'],stepLag=target['n']-t['n'],logMs=target['ms']-t['ms']))
if '--windows' in sys.argv:
 for w in windows:print(json.dumps(w,separators=(',',':')))
 sys.exit()
result=dict(status='PASS in the recorded single meadow session only',source=m['qaSource'],web=m['web'],
 launch='Original P1 Driving QA openWorld; fresh temporary HOME; natural meadow spawn, no map or save actions',browser=opened['browser'],
 seconds=lease['elapsedS'],trustedTouchEvents=len(touch),inputs=[compact(v) for v in touch],touchLogLags=touchLag,mapHops=0,loaded=opened['files'],
 chronologicalSHA=stream['sha256'],formerStrict=o['previousStrict'],displaySamples=len(frames),
 observedStepSpan=[frames[0]['n'],frames[-1]['n']],maxSampleGap=max(b['n']-a['n']for a,b in pairwise(frames)),
 largestXZSampleM=round(max(dist(point(a),point(b)) for a,b in pairwise(frames)),5),
 largest3DSampleM=round(max(dist(a['p'],b['p']) for a,b in pairwise(frames)),5),
 peakIntervalSpeed=round(max(speed(a,b)for a,b in pairwise(frames)),5),
 peakForwardSpeed=round(max(forwardSpeed(a,b)for a,b in pairwise(forward)),5),
 safety=dict(highFixed=True,avatarCapsule=True,health=100,bufferCount=2,receiverClosed=True,vehicles=5,lifts=2,railPhase='walk',active=total['active'],sealedTotal=7784,
             minSurveyAGL=round(min(agl(v)for v in frames),4),corridorX=extent(frames,lambda v:v['p'][0]),corridorZ=extent(frames,lambda v:v['p'][2])),
 milestones={k:snap(v)for k,v in milestones.items()},
 target=dict(metres=o['targetMetres'],anchor='trusted stick pointerdown at rest in Z',crossingWindow=[before['n'],after['n']],
             shortOf=view(push,before),beyond=view(push,after),pendingInput=view(after,brake),netToActualTurn=view(push,brake),window=cross),
 notices=[{k:v[k]for k in ('n','text')}for v in tags('notice')],forwardHeld=held,launchToFirstContact=upper,launchTo204Steps=strict,windowsWithLatchedFallback=rollbacks,fullFrames=full,cellEdges=edges,
 sections=sections,wholeObserved=total,changeWindows=changes,finalCumulative={k:frames[-1][k]for k in ['sealed','solver','guard','local','query56']},
 closed=one('closed'),limits=['Cloud software rasterization; no device, Android, Windows or hardware FPS comparison.',
 'Old 57.1 samples lack player coordinates and input timestamps. Same meadow type and direction intent only.',
 'The 204-step interval is a duration check beginning at the new R down. The old interval also contains idle.',
 'Cumulative fallback counters and sampled poses. No per-step contact or branch tracing between display samples.',
 'No claim about other regions, energy exhaustion, long sessions, all movement, or hardware performance.'])
print(json.dumps(result,ensure_ascii=False,indent=1))
