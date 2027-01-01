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
assert o['previous']=='4367ee01bc31bfe2602e09d470be22d75ccee8f4'and o['closed']
assert o['manifest']=='c995621166ec0b0928b511c36632c6a6b5935e3bf356c7cb73e35bbd0c29fc64'
assert o['priorTrace']=='16776a51a0064f162128ca4da11ddd7c9abb1670d1793261088dcc45ec5e5fe4'
assert o['singleLogSHA']=='24cd7e7f1801a3b15bb7716be4b6502470b165c0c4b32acd143b069709471224'
assert o['previousStrict']==dict(visit='cef8e16',step=92,strictEveryGrounded='FAIL',settlingM=.073311)
assert o['island']==[-72,40,-86] and o['radius']==9 and o['yaw']==0
assert m['web']=='61871e5a08240f0b2014306e0e886a54e9c8dc8874f5b91cf5b6464734653d3e'==lease['candidate']
assert m['qaSource']=='906370fc1e32ea02dfb4cc3952fe2e159cd37da4e4099956779bed46de560c95'
assert m['drySource']=='34267cc88a3c14bd32276e876be7d350b503556814c215638df50d0540e6d145'
assert m['archive']=='6bdf95e59194e58b904df7e1d4355356fa6d8f6b3cadf911c34e581199a955af'
assert m['count']==101 and m['art']==70 and o['versions']['@dimforge/rapier3d-compat']=='0.17.3'
assert obj('earlier.json')['at']==o['previous']
if '--prior' in sys.argv:
 prev=Path(sys.argv[sys.argv.index('--prior')+1])
 manifest=(prev/'SHA256SUMS').read_bytes()
 assert sha(manifest)==o['manifest']
 for line in manifest.decode().splitlines():
  h,name=line.split('  ')
  assert name==Path(name).name and sha((prev/name).read_bytes())==h
 prior=lzma.decompress((prev/'cold.jsonl.xz').read_bytes())
 assert sha(prior)==o['priorTrace']
 rows=list(map(json.loads,prior.splitlines()))
 assert rows[-1]['closed'] and rows[-1]['disconnected']
 end=[r['main']for r in rows if r['tag']=='saved'][-1]
 assert end['xz']==o['savedXZ'] and end['sha256']==o['lastV2']
 assert json.loads((prev/'after.json').read_bytes())['afterDigest']==o['singleLogSHA']
 assert json.loads((prev/'origin.json').read_bytes())['info']==m
if '--history' in sys.argv:
 root=Path(sys.argv[sys.argv.index('--history')+1])
 for ref in obj('earlier.json')['priorFlight']:
  name=Path(ref['path'])
  assert name.parts[0]=='checks'and '..'not in name.parts
  buf=root.joinpath(*name.parts[1:]).read_bytes()
  assert hashlib.sha1(b'blob '+str(len(buf)).encode()+b'\x00'+buf).hexdigest()==ref['blob']
  if name.suffix=='.json':
   track=json.loads(buf)
   assert track['web']==ref['web']!=m['web'] and track['input']==ref['method']
   assert track['segments'][-3:]==ref['stages'] and track['fallback']==ref['fallback']
assert sha(read('lease.json'))==stream['lease']and sha(read('origin.json'))==lease['build']and sha(read('wing.mjs'))==lease['driver']
assert lease['attempts']==1 and lease['exclusive']and lease['started']
xz=read('wing.jsonl.xz');raw=lzma.decompress(xz)
assert sha(xz)==stream['compressedSHA256']and len(xz)==stream['compressedBytes']
assert sha(raw)==stream['sha256']and len(raw)==stream['bytes']and raw.endswith(b'\n')
events=list(map(json.loads,raw.splitlines()))
assert len(events)==stream['events']and all(a['ms']<=b['ms']for a,b in pairwise(events))
def tags(k):return [e for e in events if e['tag']==k]
def one(k):q,=tags(k);return q
def point(v):return [v['p'][0],v['p'][2]]
def radius(v):return dist(point(v),[-72,-86])
def length(rows):return sum(dist(point(a),point(b))for a,b in pairwise(rows))
def chain(rows,k):return [x for x,_ in groupby(v[k]for v in rows)]
def rg(data):return [min(data),max(data)]
def extent(rows,fn):return rg(list(map(fn,rows)))
def snap(v):return dict(step=v['n'],p=v['p'],radius=round(radius(v),4),anim=v['anim'],pose=v['pose'],
 grounded=v['ground'],wingPct=v['wingPct'],energyPct=v['energyPct'],active=v['sealed']['active'],registered=v['colliders'])
frames=tags('frame')
byN={v['n']:v for v in frames}
def at(k):return byN[one(k)['n']]
def band(a,b):return [v for v in frames if a['n']<=v['n']<=b['n']]
def resting(v):return v['ground']and v['anim']=='idle'and v['stick'][4]and not v['axis']and abs(v['p'][1]-40)<.16
start,opened,ready=map(one,['start','opened','ready'])
assert start['priorTrace']==o['priorTrace']and start['singleLogSHA']==o['singleLogSHA']
assert not start['fresh']and start['high']and start['web']==m['web']and start['source']==m['qaSource']
assert start['profile']==m['profile']and start['launcher']==m['launcher']
assert opened['entry']and not opened['fresh']and opened['css']and opened['profileOnly']and opened['browser']==o['oldVersion']
assert ready['gl']and ready['ready']=='1'and ready['coarse']and ready['multi']>=1 and ready['css']
assert not any(tags(k)for k in ('keyboard','runtime','navigations','hold','reload','pick','map','atlas','choose'))
assert lease['exit']==0 and lease['elapsedS']<1320
assert events[-1]==one('closed')and events[-2]==one('complete')
assert all(not q[k] for q in events[-2:]for k in ('errors','navigations','filesChosen','downloads'))
assert all(events[-1][k]for k in ('closed','disconnected','expectedOnly'))and not events[-1]['exportsMade']
assert len(frames)==len(byN)==60 and len(events)==94
assert list(byN)==list(range(36,391,6))
assert sha(raw)=='f6223013cb2144cae3a73c5ec8cc6430a7c424761fcc2c5f6b056d35d08166f4'
historical,current=obj('r571.json'),obj('lineage.json')
assert historical['fallbackFrames']==23 and historical['samples']==34
assert [r['active']for r in historical['transition']]==[106,7784]
assert [r['ownerSteps']for r in historical['transition']]==[414,420]
assert historical['fallback']==['out-of-domain-or-motion']
assert current['drySource']==m['drySource']and current['web']==m['web']
assert current['matchingHunks']==sum(v['hunks']for v in current['uniquePostimages'].values())==15
assert 'VITE_WS_PRIVATE_P0_FORGE_58'in current['enabled']
for k,v in current['uniquePostimages'].items():
 if k in o['sources']:assert o['sources'][k]==v['sha256']
assert all(0<b['n']-a['n']<=6 for a,b in pairwise(frames))
assert all(len(v['p'])==3 and all(map(isfinite,v['p'])) for v in frames)
startPoint=at('readyOnIsland')
assert resting(startPoint)and dist(point(startPoint),o['savedXZ'])<.15 and radius(startPoint)<1.8
assert all(v['quality']==2 and not v['adaptive']and v['size']==[800,400]for v in frames)
assert all(v['level'].startswith('L+1')and 39.82<=v['p'][1]<47.5 and radius(v)<7 for v in frames)
assert all(v['hp']=='100%'and v['phase']=='walk'and not v['busy']and v['cap']and not v['dialog'] for v in frames)
assert all(v['bones']==65 and v['clips']==28 for v in frames)
assert all(v['closed']==[True]*6 and v['sealed']['buffers']==[True,True] for v in frames)
assert all(v['guard']['vehicles']==5 and v['guard']['lifts']==2 and v['bodies']==v['guard']['bodies']==627 for v in frames)
assert all(0<v['sealed']['active']<=v['sealed']['total']==v['guard']['owned']==7784<v['colliders'] for v in frames)
assert all(0<v['wingPct']<=100 and 0<v['energyPct']<=100 for v in frames)
# No per-step assertion between samples. Disallow discontinuous position changes and unobserved segments.
assert max(dist(a['p'],b['p']) for a,b in pairwise(frames))<1.5
assert max(dist(point(a),point(b))for a,b in pairwise(frames))<.75
touch=tags('touch')
assert all(e['trusted']and e['touch']=='touch'and e['key']==e['under']and not e['dialog']for e in touch)
groups=[]
for i,seq in groupby(touch,key=lambda e:e['id']):
 group=list(seq)
 assert [q['kind']for q in group]==['pointerdown','pointerup','click']
 assert len({(q['key'],q['x'],q['y'])for q in group})==1
 groups.append(group)
assert len({g[0]['id']for g in groups})==len(groups)==4
downs=[g[0]for g in groups];ups=[g[1]for g in groups]
assert [v['key']for v in downs]==['jump','R','R','stick']
assert [v['selector']for v in tags('tap')]==['#jump','#R','#R']and all(q['enabled']for q in tags('tap'))
assert [v['name']for v in tags('tap')[1:]]==['龙翼巡游','龙翼巡游']
for q,down in zip(tags('tap')+[one('stick')],downs,strict=True):
 assert q['ms']<=down['ms'] and (q['x'],q['y'])==(down['x'],down['y'])
for q in downs+ups:
 v=byN[q['n']]
 assert dist(v['p'],q['p'])<.001 and v['ground']==q['ground']
 rect=v[{'jump':'jumpBox','R':'rBox','stick':'stick'}[q['key']]]
 assert rect[4]and abs(q['x']-rect[0])<rect[2]/2 and abs(q['y']-rect[1])<rect[3]/2
jump,launch,fold,walk=map(lambda e:byN[e['n']],downs)
assert all(resting(v)for v in (jump,launch,walk))
assert not fold['ground']and fold['anim']=='flight'and fold['buttons']['r']=='收翼'
assert downs[0]['buttons']['jump']=='跃'and downs[1]['buttons']['r']=='' and downs[2]['buttons']['r']=='收翼'
assert downs[3]['buttons']['jump']=='跃' and downs[3]['buttons']['run']=='奔跑'
assert all(not v['axis']for v in band(frames[0],walk))
jumpAir,jumpGround,jumpRest,powered,preFold,glide,contact,land,released,finish=map(at,
 ['jumpAir','jumpContact','jumpRest','powered','beforeFold','folded','wingContact','wingRest','walkRelease','walkRest'])
assert jump['n']<jumpAir['n']<jumpGround['n']<jumpRest['n']<=launch['n']<powered['n']<preFold['n']<=fold['n']
assert fold['n']<glide['n']<contact['n']<land['n']<=walk['n']<released['n']<=ups[-1]['n']<finish['n']
assert all(resting(v)for v in (jumpRest,land,finish))
assert all(q['ground']for q in [jumpGround,contact])and all(not q['ground']for q in [jumpAir,powered,preFold,glide])
assert jumpAir['anim']==jumpAir['pose']=='jump'
assert powered['anim']=='flight' and powered['pose']=='takeoff'
assert glide['anim']==glide['pose']=='glide'
assert all('land'in (q['anim'],q['pose']) for q in (jumpGround,contact))
assert chain(frames,'ground')==[True,False,True,False,True]
jumpFrames=band(jump,launch);flightFrames=band(launch,fold);foldFrames=band(fold,contact)
airFrames=band(powered,fold);glideFrames=[v for v in band(glide,contact)if not v['ground']]
assert [v for v in frames if not v['ground']]==band(jumpAir,jumpGround)[:-1]+airFrames+glideFrames
assert len(airFrames)>=3 and len(glideFrames)>=3
assert all(v['buttons']==dict(jump='升',run='俯冲',r='收翼')and v['anim']=='flight' and v['pose']in ('takeoff','pull-up','flight') for v in airFrames)
assert all(v['anim']=='glide' and v['pose']in ('glide','dive','approach') and v['buttons']['jump']=='跃' and v['buttons']['run']=='奔跑' for v in glideFrames)
assert all(0<float(v['buttons']['r'])<=4 for v in glideFrames)
assert all(v['wingPct']==100 and v['energyPct']==100 for v in jumpFrames)
assert chain(airFrames,'pose')==['takeoff','pull-up','flight']
assert all(b['wingPct']<a['wingPct']for a,b in pairwise(flightFrames))
assert abs(launch['wingPct']-fold['wingPct']-.09*(fold['n']-launch['n']))<.01
assert all(abs(v['wingPct']-min(100,fold['wingPct']+.08*(v['n']-fold['n'])))<.01 for v in glideFrames)
assert all(abs(v['energyPct']-(fold['energyPct']-(v['n']-fold['n'])/12))<.01 for v in glideFrames)
assert all(b['wingPct']>=a['wingPct']and b['energyPct']<a['energyPct']for a,b in pairwise(glideFrames))
assert contact['wingPct']>fold['wingPct']and finish['energyPct']>min(v['energyPct']for v in glideFrames)
assert len(tags('notice'))>=1 and len([v for v in tags('notice')if '龙翼巡游'in v['text']])==1
assert not any('龙翼已充能'in v['text'] or '星光'in v['text'] for v in tags('notice'))
def top(rows):return max(rows,key=lambda v:v['p'][1])
jumpPeak=top(jumpFrames);flightPeak=top(band(launch,contact))
assert jumpPeak['p'][1]-jump['p'][1]>1.5 and length(jumpFrames)<.1
assert fold['p'][1]-launch['p'][1]>2.25 and flightPeak['p'][1]-contact['p'][1]>2.25
assert glideFrames[-1]['p'][1]<glide['p'][1] and length(glideFrames)>.1
assert all(abs(v['p'][1]-40.012)<.08 for v in frames if v['ground'])
walked=band(walk,finish)
assert all(v['ground']for v in walked) and length(walked)>1.35 and dist(point(walk),point(finish))>1.35
assert any(v['axis'] and v['anim']in ('start','run','walk')for v in walked)
assert all(v['ground']for v in band(contact,frames[-1]))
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
  xzMetres=round(length(seg),5),rise=round(b['p'][1]-a['p'][1],5),sampledY=extent(seg,lambda v:v['p'][1]),
  wingPct=extent(seg,lambda v:v['wingPct']),energyPct=extent(seg,lambda v:v['energyPct']),
  active=extent(seg,lambda v:v['sealed']['active']),registered=extent(seg,lambda v:v['colliders']),
  queries=n('sealed','queries'),fullIndexes=n('sealed','fullIndexes'),controllers=n('sealed','controllers'),
  woken=n('sealed','wokenHandles'),retired=n('sealed','retiredHandles'),sealedChanges=n('sealed','changes'),
  localReads=n('local','reads'),demand=n('local','demand'),stepBuilds=n('local','stepBuilds'),explicit=n('local','explicit'),
  localWhy=why(a,b,'local','why'),queryRefused=n('query56','refused'),declined=why(a,b,'query56','declined'),
  newlyActivated=n('solver','activated'),masked=extent(seg,lambda v:v['solver']['masked']),solverSteps=n('solver','steps'),solverRestored=n('solver','restored'),bypass=n('solver','bypass'),
  guardFallbacks=n('guard','fallbacks'),firstSealedReason=a['sealed']['fallback'],lastSealedReason=b['sealed']['fallback'])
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
changes=[]
for a,b in pairwise(frames):
 if (a['local']['why'],a['query56']['declined'],a['sealed']['active'],a['sealed']['fallback'],a['solver']['bypass'],a['solver']['activated'])!=(
      b['local']['why'],b['query56']['declined'],b['sealed']['active'],b['sealed']['fallback'],b['solver']['bypass'],b['solver']['activated']):
  changes.append(dict(after=a['n'],at=b['n'],anim=b['anim'],pose=b['pose'],ground=b['ground'],height=b['p'][1],
    active=b['sealed']['active'],solverNew=delta(a,b,'solver','activated'),why=why(a,b,'local','why'),declined=why(a,b,'query56','declined'),
    sealedReason=b['sealed']['fallback'],guardReason=b['guard']['reason'],bypass=b['solver']['bypass']))
sections={
 'beforeInput':counters(frames[0],jump),
 'ordinaryJumpToContact':counters(jump,jumpGround),
 'groundBeforeLaunch':counters(jumpGround,launch),
 'launchToFold':counters(launch,fold),
 'foldToContact':counters(fold,contact),
 'landingRecovery':counters(contact,walk),
 'stickWalk':counters(walk,finish),
 'afterWalk':counters(finish,frames[-1])}
total=counters(frames[0],frames[-1])
upper=counters(launch,contact)
for k in ('intervalSteps','queries','fullIndexes','controllers','woken','retired','sealedChanges','localReads','demand','stepBuilds','explicit','queryRefused','solverSteps','solverRestored','bypass','guardFallbacks','newlyActivated'):
 assert sum(s[k]for s in sections.values())==total[k]
assert all(v['sealed']['active']==106 and v['sealed']['changes']==0 and v['colliders']==19659 for v in frames)
assert [s['demand']for s in sections.values()]==[0,1,0,0,1,0,8,0]
assert chain(glideFrames,'pose')==['glide','dive','approach']
assert all(v['solver']['invalidated']==0 for v in frames)
assert not rollbacks and not full and not total['woken']and not total['retired']
assert all(v['solver']['steps']==v['solver']['restored'] and not v['solver']['bypass'] for v in frames)
assert all(v['guard']['fallbacks']==0 and not v['guard']['reason']and v['sealed']['fallback']==''for v in frames)
assert all(v['sealed']['fullIndexes']==v['local']['stepBuilds']+v['local']['explicit']+1 for v in frames)
assert all(v['solver']['masked']>0 and v['solver']['masked']==v['solver']['remaining'] for v in frames)
assert all(v['guard']['checks']==v['n']+1 and v['guard']['plans']+v['guard']['covered']==v['guard']['checks']for v in frames)
assert upper['demand']==upper['queryRefused']==1 and upper['stepBuilds']==2 and upper['fullIndexes']==3
assert upper['localWhy']==dict(periodic=2,castRayAndGetNormal=1)and upper['declined']=={'player/castRayAndGetNormal':1}
assert upper['newlyActivated']==0 and upper['sealedChanges']==0
assert sections['ordinaryJumpToContact']['newlyActivated']==8
for q in (jumpGround,contact):
 r=[v for v in changes if v['at']==q['n']]
 assert len(r)==1 and r[0]['ground']and r[0]['why']=={'castRayAndGetNormal':1}and r[0]['declined']=={'player/castRayAndGetNormal':1}
result=dict(status='PASS on the short in-place takeoff, fold-to-glide, landing and walking path only',source=m['qaSource'],web=m['web'],
 launch='P1 Driving QA openWorld, original offline app; retained temporary QA profile, no teleport',browser=opened['browser'],
 seconds=lease['elapsedS'],trustedTouchEvents=len(touch),pointerDowns=downs,tapTargets=tags('tap'),mapHops=0,loaded=opened['files'],
 chronologicalSHA=stream['sha256'],formerStrict=o['previousStrict'],displaySamples=len(frames),
 observedStepSpan=[frames[0]['n'],frames[-1]['n']],maxSampleGap=max(b['n']-a['n']for a,b in pairwise(frames)),
 largestXZSampleM=round(max(dist(point(a),point(b)) for a,b in pairwise(frames)),5),
 largest3DSampleM=round(max(dist(a['p'],b['p']) for a,b in pairwise(frames)),5),
 peakRadiusM=round(max(map(radius,frames)),5),minCentreToRimM=round(9-max(map(radius,frames)),5),
 jumpPeakAboveLaunchM=round(jumpPeak['p'][1]-jump['p'][1],5),
 wingPeakAboveLaunchM=round(flightPeak['p'][1]-launch['p'][1],5),
 launchToLandingXZ=round(dist(point(launch),point(contact)),5),maxDistanceToCentreDuringFlight=round(max(map(radius,band(launch,contact))),5),
 poses=chain(frames,'pose'),actions=chain(frames,'anim'),markers={name:snap(v)for name,v in [
 ('start',startPoint),('jumpDown',jump),('jumpPeak',jumpPeak),('jumpContact',jumpGround),('launchDown',launch),('power',powered),
 ('foldDown',fold),('glide',glide),('wingPeak',flightPeak),('wingContact',contact),('afterLanding',land),('stickDown',walk),('walkRest',finish)]},
 guarded=dict(sealedOwned=7784,vehicles=5,lifts=2,buffers=2,bodies=627,bodyCollider=True,receiverClosed=True,
  fullFallbackSamples=rollbacks,entireSetActiveSamples=full),
 sections=sections,wingIncludingLanding=upper,wholeObserved=total,changeWindows=changes,
 finalCumulative={k:frames[-1][k]for k in ('sealed','solver','guard','local','query56')},closed=events[-1],
 limits=['software rendering only; not Android, Windows or hardware timing','short path above this platform only',
 'no sustained forward flight, other regions, depletion, combat or rail trip','no unobserved per-step contact assertions',
 'no re-test of the previous teleport or persistent rewards'])
print(json.dumps(result,ensure_ascii=False,indent=1))
