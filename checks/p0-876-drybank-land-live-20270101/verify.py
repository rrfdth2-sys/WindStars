"""Replay a single observed Chromium session. Neither WebGL nor a native world is invoked."""
from pathlib import Path
import json,base64,gzip,hashlib,sys,math,re
if not __debug__:raise RuntimeError('assertions required')
root=Path(__file__).resolve().parent
prev=root.parent/'p0-876-drybank-land-web-20270101'
native=root.parent/'p0-876-drybank-land-20270101'
stock=Path(sys.argv[1]) if len(sys.argv)>1 else root.parent/'c03-drybank-shore-web-20261231'
sha=lambda b:hashlib.sha256(b).hexdigest()
read=lambda path:json.loads(path.read_bytes())
unpack=lambda file:gzip.decompress(base64.decodebytes(file.read_bytes()))
L=read(root/'lease.json')
payload=json.loads(unpack(root/'session.gz.b64'))
assert set(payload)=={'meta.json','web.jsonl','driver.log'}
for k,(length,digest) in read(root/'raw.json').items():
    b=payload[k].encode()
    assert len(b)==length and sha(b)==digest
    assert not re.search(r'/(workspace|home|mnt|tmp)/|file:///|libfile[_-]|PRIVATE KEY|gh[pous]_',payload[k])
meta=json.loads(payload['meta.json'])
assert sha(payload['web.jsonl'].encode())==meta['rawHash']
rows=list(map(json.loads,payload['web.jsonl'].splitlines()))
kind=lambda name:[v for v in rows if v['kind']==name]
def exactly(seq):
    items=list(seq)
    assert len(items)==1
    return items[0]
one=lambda k:exactly(kind(k))
r=lambda x:round(x,3)
delta=read(prev/'delta.json')
proof=read(prev/'integrity.json')
bundle=read(prev/'private-bundle.json')
assert L['attempts']==1 and L['exclusive'] and L['ran'] and L['released']
assert L['driver']==sha((prev/'game.mjs').read_bytes()) and L['integrity']==sha((prev/'integrity.json').read_bytes())
assert L['launcher']==proof['terrain']['launcher']
assert delta['delta']==bundle['files']['Terrain.delta.json'] and bundle['files']['terrain.mjs']==sha((prev/'terrain.mjs').read_bytes())
assert proof['changed']==[delta['target']] and proof['equalFiles']==100
assert meta['flags']==proof['terrain'] and meta['flags']['servedEntries']==1
js=one('loadedJS')
assert js['sha']==delta['candidate']==meta['flags']['served'] and js['bytes']==delta['candidateBytes']
assert not kind('paused') and not kind('missingBrowserSource')
assert [v['tag']for v in kind('armed')]==['begin','tile','end']
assert sorted(v['tag']for v in kind('resolved'))==['begin','end','tile']
assert meta['opened'] and meta['fresh'] and meta['pages']==1 and meta['seen']==89
setup=meta['setup']
assert setup['webgl2'] and 'SwiftShader' in setup['renderer'] and setup['size']==[844,390] and setup['viewport']==[844,390,1]
assert setup['quality']==2 and not setup['adaptive'] and not setup['loading']
assert one('loading')['at']<one('dom')['at']<one('ready')['at'] and one('dom')['loading'] and not one('ready')['loading']
assert one('ready')['at']==meta['navReady'] and one('ready')['quality']==2
old=read(stock/'build.json')
oldMeta=read(stock/'meta.json')
tape=unpack(stock/'web.jsonl.gz.b64.00')
assert sha(tape)==oldMeta['hash']=='b0426f9ca60acbfd6620e372824960d11d7c6b7f210f9fe2831a4b3ea0358403'
assert old['web']==oldMeta['expected']==meta['flags']['manifest'] and old['launcher']==L['launcher']
assert oldMeta['version']==meta['version'] and oldMeta['fresh'] and oldMeta['pages']==1
prior=list(map(json.loads,tape.splitlines()))
source=json.loads(unpack(native/'runs.gz.b64'))
references=[json.loads(v)for k,v in source.items()if not k.endswith('session')]
assert len(references)==6 and {v['plan'] for v in references}=={delta['original'],delta['candidate']}
assert all(v['manifest']==meta['flags']['manifest'] for v in references)
terrain=references[0]['terrain']
assert all(v['terrain']==terrain for v in references)
assert terrain['edges']==11888 and not terrain['filledOpenings'] and terrain['openings']==529
begin,t0,t9,end=meta['notes']
assert [item['tag'] for item in meta['notes']]==['begin','tile','tile','end']
for v,item in zip(kind('witness'),meta['notes'],strict=True):
    assert all(v[k]==value for k,value in item.items())
assert begin['t']<t0['t']<t9['t']<end['t']<meta['navReady']
for tab,n in [(t0,-5),(t9,4)]:
    assert tab['east']==tab['north']==n and tab['bank']=='Float64Array'
    assert tab['bytes']==25992 and tab['finite']==3233
assert end['count']-begin['count']==123
shape=end['shape']
assert all(shape[k]==terrain[k] for k in ['base','outer','cuts','stone','high','low','extra'])
assert shape['shared']==100
for note,key in [(begin,'before'),(end,'after')]:
    assert all(v['gear'][key]==[note[q]for q in ['seed','openings','colliders','bodies']]for v in references)
frames=kind('frame')
check=all(f['step']==f['restored']==f['solved'] and not f['guardFallback'] and not f['bypass'] and
    f['pins']==[True,True] and f['safe'] and f['bodies']==627 and f['vehicles']==5 and f['lifts']==2 and
    f['bones']==65 and f['clips']==28 and f['sealed']==7784 and f['alive']==100 and f['active']>0 and
    f['quality']==2 and not f['adaptive'] and not f['loading'] and f['size']==[844,390]for f in frames)
assert check and frames and all(b['step']>a['step'] for a,b in zip(frames,frames[1:]))
birth=frames[0]
assert birth['level'].startswith('L0') and birth['grounded'] and birth['anim']=='idle' and math.hypot(birth['p'][0],birth['p'][2]-115)<.05
get=lambda s:exactly(x for x in frames if x['step']==s)
keys='p anim grounded busy level renderer quality adaptive size dialog safe pins active solved restored bypass colliders bodies'.split()
alias={'route':'guide','alive':'hp','guardFallback':'guard'}
pairs=[]
for oldFrame in [v for v in prior if v['kind']=='frame']:
    if oldFrame['step']>66:break
    b=get(oldFrame['step'])
    assert all(oldFrame[k]==b[k] for k in keys) and all(oldFrame[v]==b[k] for k,v in alias.items())
    pairs.append([b['step'],b['renderer']['calls'],b['renderer']['triangles'],b['route']])
assert [v[0]for v in pairs]==[54,60,66]
keysDown=kind('input')
early=exactly(v for v in keysDown if v['type']=='keydown' and v['key']=='KeyM')
openMenu=exactly(v for v in kind('menu')if v['open'])
assert openMenu['title'].startswith('自由传送')
menuView=exactly(v for v in kind('menuWindow')if v['open']and v['current'])
tap=exactly(v for v in kind('tap')if v['selector']=='#site-6')
assert '碧峡栈道' in tap['text']
contact=[v for v in keysDown if v['key']=='site-6']
assert [v['type'] for v in contact]==['pointerdown','pointerup','click']
assert all(v['device']=='touch'for v in contact)
assert all(v['trusted'] for v in keysDown)
click=contact[-1]
menuClose=exactly(v for v in kind('menu') if not v['open'])
assert early['stamp']<=early['received']<=openMenu['updated']<=menuView['next']<=click['stamp']<=click['received']<=menuClose['updated']
air=next(f for f in frames if f['step']>click['step'])
land=next(f for f in frames if f['step']>click['step']and f['grounded'])
assert land['step']==meta['landing']['step'] and get(meta['settled']['step'])['grounded']
assert air['step']==68 and not air['grounded'] and air['anim']=='air'
assert land['step']==74 and land['anim']=='idle' and land['level'].startswith('L0') and not land['dialog']
actualGround=[v for v in frames if v['step']>=land['step']]
witness=[f for n in references for f in n['frames']if f['stage']=='ravine-settled']
assert len(witness)==3 and all(v['grounded'] and v['support']['standing'] for v in witness)
distance=max(math.dist(land['p'],v['p'])for v in witness)
assert distance<.05 and all(land['colliders']==v['colliders'] for v in witness)
perf=kind('perf')
def worst(k,before,metric='duration'):
    window=[p for p in perf if p['type']==k and p['start']<before and metric in p]
    if not window:return None
    q=max(window,key=lambda v:v[metric])
    return {k:r(q[k])for k in ('start','duration','blocked','renderStart') if k in q}
ready=meta['navReady']
task=worst('longtask',ready)
host=exactly(v for v in perf if v['type']=='longtask' and v['start']<=begin['t'] and v['start']+v['duration']>=end['t'])
assert host['start']+host['duration']<task['start']
firstInput=exactly(x for x in perf if x['type']=='first-input')
assert firstInput['start']==early['stamp']
timing={'unit':'ms','loadingMutation':r(one('loading')['at']),'domContentLoaded':r(one('dom')['at']),
 'fcp':r(exactly(v for v in perf if v['name']=='first-contentful-paint')['start']),
 'terrainStart':r(begin['t']),'terrainEnd':r(end['t']),'terrainWindow':r(end['t']-begin['t']),
 'terrainContainingTask':[r(host['start']),host['duration']],'longestStartedPreReady':task,
 'afterTerrainToLongestTaskStart':r(task['start']-end['t']),
 'longestLoafStartedPreReady':worst('long-animation-frame',ready),'ready':r(ready),
 'readyToFirstObservedFrame':r(birth['at']-ready),'firstObservedFrame':r(birth['at']),'firstStep':birth['step'],
 'hostLaunchMs':meta['launchMs'],'mapKey':r(early['stamp']),'mapDispatch':r(early['received']),
 'menuMutation':r(openMenu['updated']),'menuTwoRaf':r(menuView['next']),
 'mapEventToOpen':r(openMenu['updated']-early['stamp']),'mapListenerToOpen':r(openMenu['updated']-early['received']),
 'mapEventToTwoRaf':r(menuView['next']-early['stamp']),'firstInputEventDuration':firstInput['duration'],
 'tapStamp':r(click['stamp']),'tapToClose':r(menuClose['updated']-click['stamp']),
 'tapToFirstObservedNear':r(air['at']-click['stamp']),'tapToFirstObservedGround':r(land['at']-click['stamp']),
 'firstNearToGround':r(land['at']-air['at'])}
def coords(f):
    return {k:f[k]for k in ['step','p','anim','grounded','level','route','renderer','colliders','active']}
def span(a,b):
    sim=(b['step']-a['step'])/60
    delta=(b['at']-a['at'])/1000
    return dict(fromStep=a['step'],toStep=b['step'],simulatedSeconds=round(sim,6),elapsedSeconds=round(delta,6),ratio=round(sim/delta,6))
summary={'origin':{'previous':proof['before'],'changed':proof['changed'],'loaded':js['sha'],'bytes':js['bytes'],
 'browser':meta['version'],'seen':meta['seen'],'setup':setup},
 'terrain':{'begin':begin,'tiles':[t0,t9],'end':end,'matchesArchivedCounts':True,
 'previousNativeOnly':{'n':len(references),'hash':terrain['digest'],'boundaryCoordinates':terrain['edges'],
   'sealedOffOpenings':terrain['filledOpenings'],'landingsChecked':len(witness)}},
 'historicalBirthComparison':{'sha':'d1c3662d4ce9423d95e098c406f0881d143a9af9','raw':oldMeta['hash'],
 'fields':keys+list(alias),'pairs':pairs,'performanceComparable':False},
 'timing':timing,'loadingText':one('loading')['text'],
 'frames':{'observations':len(frames),'checksAllSamples':check,'first':coords(birth),'air':coords(air),
 'firstGround':coords(land),'settled':coords(get(meta['settled']['step'])),
 'initialDropMetres':round(air['p'][1]-land['p'][1],6),'nativeMaxDistanceMetres':distance,
 'spawnSpan':span(birth,get(click['step'])),'wholeObservedSpanIncludingReadback':span(birth,frames[-1]),
 'jsHeapSamples':sorted({f['heap']for f in frames}),'active':sorted({f['active']for f in frames}),
 'colliders':sorted({f['colliders']for f in frames}),'groundLossAfterLanding':[v['step']for v in actualGround if not v['grounded']]},
 'input':{'trusted':len(keysDown),'device':click['device'],'tap':tap,'flags':{'mDownUp':[v['type']for v in keysDown if v['key']=='KeyM']==['keydown','keyup'],
 'lockReleased':L['released'],'fresh':meta['fresh']}},
 'captures':meta['shots'],'screenshotFailure':meta.get('shotError'),
 'session':{'elapsedS':L['elapsedS'],'closed':meta['closed'],'noHeldKeys':not meta['held'],'stage':meta['stage'],
 'errors':meta['errors'],'launcherErrors':meta['launcherErrors'],'exit':L['code'],'retired':L['tempRetired']}}
assert summary['input']['flags']['mDownUp']
assert not meta['shots'] and meta.get('shotError')=='timeout snapshot'
assert not kind('screenshot') and not any(v['key']=='KeyW' for v in keysDown) and 'walk' not in meta
assert not meta['held'] and not meta['launcherErrors'] and L['tempRetired']
assert meta['pageClosed'] and meta['closed'] and not meta['errors'] and not L['exit'] and not L['code']
assert L['stockAfter']==proof['before']
assert not summary['frames']['groundLossAfterLanding']
assert all(not v['busy'] and v['anim']=='idle' and v['route']==land['route'] for v in actualGround)
assert all(v['route']==birth['route'] for v in frames if v['step']<=66)
summary['frames']['afterLandingCount']=len(actualGround)
summary['frames']['settledYRange']=[min(v['p'][1] for v in actualGround),max(v['p'][1] for v in actualGround)]
summary['frames']['lastObserved']=coords(frames[-1])
summary['session']['pageClose']=meta.get('pageClosed')
summary['session']['shutdownIssues']={k:meta[k] for k in ['pageError','closeError'] if k in meta}
stages={v['stage']:v['wall']for v in kind('stage')}
summary['timing']['captureStageWallMs']=stages['complete']-stages['screenshot']
summary['gates']={'verifiedEntry':True,'terrainCounts':True,'bankFirstLast':True,'matchedCommonStockSteps':len(pairs),
  'trustedMapAndLanding':True,'protectionOnObservedSteps':check,'screenshot':'TIMEOUT',
  'renderedSeamAndHUDAppearance':'NOT VERIFIED','walkAfterLanding':'NOT RUN',
  'newStockWebAB':'NOT RUN','hardware':'NOT RUN','release':'HOLD / OFF'}
# Locate the nearest 52 m tile edge at this observed stop, without inferring that it is in view.
x,y,z=land['p']
cx=math.floor(x/52)*52+26
cz=math.floor(z/52)*52+26
sides=[(abs(x-cx+26),cx-52,cz,'x',cx-26),(abs(x-cx-26),cx+52,cz,'x',cx+26),
 (abs(z-cz+26),cx,cz-52,'z',cz-26),(abs(z-cz-26),cx,cz+52,'z',cz+26)]
gap,otherX,otherZ,axis,edge=min(sides)
adjacent=[exactly(v for v in terrain['hashes'] if v[:2]==[a,b])for a,b in [(cx,cz),(otherX,otherZ)]]
for v in references:
    assert all(pair in v['terrain']['hashes'] for pair in adjacent)
assert not any(w['support']['unsafeAirAccepted'] for w in witness)
summary['terrain']['priorNativeEdgeOnly']={'axis':axis,'coordinate':edge,'distanceFromStop':gap,
 'adjacentCenterAndLodDigests':adjacent,'surfaceReferenceY':witness[0]['support']['floor'],
 'cameraCoverage':'unknown','screenshotPixels':None}
assert all(v['safe'] and v['active']==106 for v in frames)
assert all(v['grounded'] and v['level'].startswith('L0') for v in frames if v!=air)
assert land['route']=='✧ 流灯茶棚　84 m'
assert len(frames)==17 and len(keysDown)==5 and len(rows)==162
summary['timing']['firstInputProcessingMs']=r(firstInput['processingEnd']-firstInput['processingStart'])
summary['timing']['firstInputQueueMs']=r(firstInput['processingStart']-firstInput['start'])
summary['timing']['tapEventDuration']=exactly(v for v in perf if v['type']=='event' and v['name']=='click' and v['start']==click['stamp'])['duration']
assert meta['shotError']=='timeout snapshot' and summary['timing']['captureStageWallMs']>=105000
print(json.dumps(summary,ensure_ascii=False,indent=1))
