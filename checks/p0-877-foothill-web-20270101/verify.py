"""Read-only audit from this directory and the parent contact proof. Does not start Chromium."""
import sys,math,base64,lzma,hashlib,json
from pathlib import Path
if not __debug__:raise SystemExit('assertions required')
d=Path(__file__).resolve().parent
source=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else d.parent/'p0-877-foothill-contact-20270101'
def sha(b):return hashlib.sha256(b).hexdigest()
def load(p):return json.loads(p.read_bytes())
def get(n):return load(d/n)
def unpack(path,entry):
 stream=base64.b64decode(b''.join((path/k).read_bytes().strip()for k in entry['parts']),validate=True)
 raw=lzma.decompress(stream)
 assert len(raw)==entry['bytes'] and sha(raw)==entry.get('sha256',entry.get('SHA256'))
 if 'lines'in entry:assert len(raw.splitlines())==entry['lines']
 return raw
def one(seq):
 assert len(seq)==1,len(seq)
 return seq[0]
def compact(v):return json.dumps(v,ensure_ascii=False,separators=(',',':')).encode()
def rounded(n):return round(n,6)
patch=(source/'dock.patch').read_bytes()
apply,build,launcher,original,fixture,lease=[get(k+'.json')for k in ['apply','rebuilt','launch','old-launcher','fixture','lease']]
A,B=apply['base'],apply['source']
assert A==original['source']==build['stock']=='94a55e144e25a955e7b8ee03349955dfe90514923c164a205b6e9fb9b6b83735'
assert B==launcher['source']==build['candidate']=='60324d9f6141d3f3eec49150504e12092735899e57c7536342d22e2b51e68041'
assert original['web']==build['stockWeb']=='aa1a9a9b84ff0e7544be667bb69db53a90ce922565bc8abbad2a937077ad07da'
assert launcher['web']==build['candidateWeb']==lease['candidate']=='4599d12e3a3eeb3afeca38e49fab5e29e6da3d33bab5d6d58dc8f2110919608f'
assert apply['bytes']==len(patch)==18159 and apply['patchSHA256']==sha(patch)=='10116cb538a20012d0530961a5e332644dcd4c45935ffbf154fcfc4d19636f40'
assert apply['events']==[[['--check'],0,A],[[],0,B],[['--check'],1,B],[['--reverse','--check'],0,B],[['--reverse'],0,A],[['--check'],0,A],[[],0,B]]
assert apply['length']==878 and apply['guideUnchanged'] and apply['guide']=='e1c219cc4a6a180c7b00ec0d2046325b088803dabc1b6ed50c9014ffc34aa495'
assert apply['dependencies']['count']==3234 and apply['dependencies']['sha256']=='162b6e7be36782b8cf0e84a5006477e6e27b25a296b0e5e51491da0b1d2a4b0f'
s=load(source/'dock-source.json')
assert s['patch']==sha(patch) and s['candidate']==B and s['stock']==s['reversed']==A and len(s['changed'])==9
assert [v[6:] for v in patch.decode().splitlines()if v.startswith('+++ b/')]==list(s['changed'])
assert all(build[k]==v for k,v in load(source/'postflight.json').items())
assert [build[k]for k in ['art','entries','pins','checks','rejects','untouched']]==[70,101,105,30,6,869]
assert all(build[k]for k in ['originalReverified','typechecked','unchangedFlags','unchangedDependencies','guideInBuiltJS'])
for k in ['cmd','port','chromium','directFiles','webFiles','art','runtime','css','memoryOverlay']:assert original[k]==launcher[k]
assert launcher['restoredLauncher']==original['launcher'] and launcher['profile']!=original['profile'] and launcher['indexSHA']==build['testIndexSHA']
assert not launcher['memoryOverlay'] and launcher['directFiles']==121
assert lease['started'] and lease['attempts']==1 and lease['exclusive']
for k,f in [('driver','touch.mjs'),('lane','lane.mjs'),('fixture','fixture.json'),('build','launch.json')]:assert sha((d/f).read_bytes())==lease[k]
history=load(source/'raw.json')['native']
traces=json.loads(unpack(source,history))
for k,v in fixture['receipts'].items():assert sha(traces[k].encode())==history['sha'][k]==v
old=json.loads(traces['live/hop.json']);fixed=json.loads(traces['dock/hop-repair.json'])
assert old['stalled'] and not fixed['stalled'] and old['spot']==fixed['spot']==fixture['data']['position']['xyz']==json.loads(traces['live/straight.json'])['landingProbeAfter']
assert old['end']==fixture['originalEnd'] and abs(old['end'][0]-4.98)<1e-6
stall=old['steps'][175][3]
assert old['last']==325 and all(v[3]==stall for v in old['steps'][175:old['last']])
assert fixed['steps'][174][3]==old['steps'][174][3] and fixed['steps'][175][4]>5 and fixed['steps'][213][4]>8
assert abs(fixture['aim']-(fixture['data']['position']['yaw']+.005*old['actions'][0][2]))<1e-10
raw=compact(fixture['data'])
assert sha(raw)==fixture['payload']
envelope=compact(dict(kind='windstars-save',payload=raw.decode(),sha256=sha(raw)))
assert sha(envelope)==fixture['envelope'] and len(envelope)==fixture['bytes']
evidence={k:unpack(d,v)for k,v in get('evidence.json').items()}
first=get('menu.lease.json')
assert first['attempts']==1 and first['exclusive'] and first['started'] and first['exit']==1
assert all(first[k]==lease[k] for k in ['candidate','lane','fixture','build'])
assert first['driver']==sha((d/'initial.mjs').read_bytes())
beforeCode=(d/'initial.mjs').read_text();afterCode=(d/'touch.mjs').read_text()
assert beforeCode.split('async function drive()')[1]==afterCode.split('async function drive()')[1]
assert beforeCode.split('async function tap(')[0]==afterCode.split('async function tap(')[0]
assert beforeCode.split('async function heldStart(')[1].split('async function loadFixture()')[0]==afterCode.split('async function heldStart(')[1].split('async function loadFixture()')[0]
initial=[json.loads(v)for v in evidence['menu.record'].splitlines()]
err=one([r for r in initial if r['kind']=='halt'])
assert 'filechooser'in err['why'] and '70000ms'in err['why']
late=one([r for r in initial if r.get('type')=='click' and r['key']=='importSave'])
assert late['trusted'] and late['ms']>err['ms']
assert initial[-1]['kind']=='close' and initial[-1]['navigations']==initial[-1]['pickers']==initial[-1]['frames']==0
assert initial[-1]['originalWeb']and not initial[-1]['launcherErrors'] and not initial[-1]['down']
assert not any(r['kind']=='frame'or r['kind']=='import-offer'or r['doc']!=1 for r in initial)
rows=[json.loads(line)for line in evidence['record'].splitlines()]
def group(k):return [x for x in rows if x['kind']==k]
def event(k):return one(group(k))
assert event('opening')['source']==B and event('opening')['web']==launcher['web'] and event('opening')['profileFresh']
assert all(x['ms']<=y['ms'] for x,y in zip(rows,rows[1:]))
close=event('close')
assert close['originalWeb'] and not close['down'] and close['observations']==len(group('pointer')) and close['frames']==len(group('frame'))
frames=group('frame')
contacts=[r for r in group('pointer')if r['type']in ['pointerdown','pointerup','pointercancel']]
real=[r for r in contacts if r['doc']==2]
assert all(r['trusted'] and r['device']=='touch' for r in contacts)
result=dict(firstMenuAttempt=dict(held=True,elapsed=first['elapsedS'],lateClickMs=late['ms']-err['ms'],imports=0),source=B,web=launcher['web'],patch=sha(patch),bytes=len(patch),previousNativeStop=stall,previousNativeRepeated=150,
            webElapsedSeconds=lease['elapsedS'],trustedTouch=len(contacts),restoredTouches=len(real),frames=len(frames),leaseExit=lease['exit'])
spawn=event('spawn')
assert spawn['fresh'] and spawn['coarse'] and spawn['high'] and spawn['webgl'] and spawn['script'].endswith(launcher['index'])
assert spawn['css']==spawn['canvas']==[844,390] and spawn['spawn']['actor']==[65,28] and spawn['spawn']['ground']
assert math.dist([spawn['spawn']['p'][i] for i in (0,2)],[0,115])<.2
result.update(spawn=dict(n=spawn['spawn']['n'],ms=spawn['ms'],draw=spawn['spawn']['draw'],browser=spawn['version'],gpu=spawn['renderer']))
def observed():
 checked=[]
 for r in frames:
  n=r['n']
  flags={
  'world':r['doc']==2 and r['webgl'] and r['ready'] and r['high'] and r['screen']==[844,390,844,390,1] and min(r['draw'])>0,
  'player':r['cap'] and not r['busy'] and not r['dialog'] and r['health']==100 and r['actor']==[65,28],
  'physics':r['bodies']==627 and r['guard']==[7784,5,2,608] and r['solver']==[n,n,0] and n>0 and not r['failure'],
  'locks':r['buffers']==[True,True] and r['layers'] and r['bounds']==[True]*6}
  checked.extend([n,k]for k,v in flags.items()if not v)
 return checked
def sample(name):
 r=one([x for x in group('sample')if x['name']==name])
 x=one([a for a in frames if a['n']==r['n']])
 assert all(r[k]==x[k]for k in ['n','d','p','lateral','height','ground','anim','axis','draw'])
 return x
def small(x):return [x['n'],rounded(x['d']),rounded(x['lateral']),rounded(x['height']),x['ground'],x['anim']]
assert lease['exit']==1 and not group('completed') and not group('route-audit')
assert event('halt')['why']=='not grounded close to rail' and event('halt')['n']==192
assert close['navigations']==close['pickers']==1 and close['downloads']==0
assert close['issues']==[event('halt')['why']] and not close['launcherErrors'] and not close['observeError']
assert not observed() and all(x['ride']=='walk' and x['colliders']==19339 for x in frames)
assert len(frames)==27 and [x['n']for x in frames]==list(range(36,193,6))
assert [v['selector']for v in group('tap')]==['#settings','#content > summary','#importSave','#previewPack [data-action="confirm"]']
assert event('import-offer')['sha256']==fixture['envelope'] and '恢复并重启'in event('import-offer')['preview']
assert event('restored-world')['script']==spawn['script'] and event('restored-world')['renderer']==spawn['renderer']
assert [x['key']for x in contacts if x['doc']==1 and x['type']=='pointerdown']==['settings','SUMMARY','importSave','confirm']
assert not any(r['type']=='pointercancel' for r in contacts)
assert [(x['n'],x['type'],x['key']) for x in real]==[(66,'pointerdown','stick'),(66,'pointerdown','jump'),(114,'pointerup','stick'),(114,'pointerup','jump')]
assert all(x['underneath']==x['key'] and x['pointer']==y['pointer'] for x,y in zip(real[:2],real[2:]))
assert real[0]['pointer']!=real[1]['pointer'] and len(group('contact-request'))==1
dry,air,land=[sample(k)for k in ['dry','air','land']]
assert dry['ground'] and dry['lateral']>.3 and dry['height']<-.1 and math.dist(dry['p'],old['spot'])<.16
assert not air['ground'] and any(x['anim']=='jump'and not x['ground'] for x in frames)
assert event('release-request')['n']==air['n']==96 and air['n']-real[0]['n']==30
up=real[2]
assert up['n']-air['n']==18
nativeAir=old['steps'][47]
assert nativeAir[3][::2]==air['p'][::2]
nativeLand=old['steps'][137]
assert nativeLand[7] and nativeLand[5]<.16
assert all(v['axis'] for v in frames if 66<v['n']<=114) and all(not v['axis'] for v in frames if v['n']>114)
assert [x['n']for x in frames if not x['ground']]==list(range(72,151,6))
settled=[v for v in frames if v['n']>=156]
assert all(v['ground'] and v['p']==land['p'] for v in settled)
assert all(v['anim']=='idle'for v in settled if v['n']>=174)
assert land['ground'] and not land['axis'] and 1<land['d']<4.25 and abs(land['height'])<.09
assert land['lateral']>=.16 and land['lateral']<.194 and max(v['d'] for v in frames)<4.98
assert 'land.lateral<.16' in afterCode and not group('observerFault')
result.update(decision='HOLD / landing outside original lateral corridor',crossing='NOT RUN',gameRestore=True,
              pickup=event('import-offer')['bytes'],dry=small(dry),air=small(air),firstLanding=small(settled[0]),last=small(land),
              input={'pressed':real[0]['n'],'requestRelease':air['n'],'released':up['n'],'extraSteps':up['n']-air['n'],
                     'requestToPointerUpMs':up['ms']-event('release-request')['ms'],'heldSteps':up['n']-real[0]['n']},
              nativeReference={'xzAt30HeldSteps':nativeAir[3][::2],'groundAtReleasePlus90':nativeLand[4:8]},
              drawRange=[[min(v['draw'][j] for v in frames),max(v['draw'][j] for v in frames)] for j in (0,1)],
              stableGroundSamples=len(settled),bodyGuardedFrames=len(frames),blockedBy='lateral only, not airborne',directGameplayEdits=0)

# Isolated diagnostic fallback uses the older 877 capture. It is NOT a second product patch.
prev=Path(sys.argv[2]).resolve() if len(sys.argv)>2 else d.parent/'p0-877-fixed-presentation-20270101'
trace=get('seat-evidence.json')
seat=json.loads(unpack(d,trace['observations']))
for item in ['seat-observe.py','seat-negative.mjs','seat-check.json','seat-run.log','seat-err.log']:
 assert sha((d/item).read_bytes())==trace[item]
oldIndex=load(prev/'raw.json')['detail.json']
assert seat['origin']==oldIndex['SHA256']=='6d8e99db51c3ce1bae1f92c189ebc0051a791244ec066856aab1a2e81aa65138'
oldSession=json.loads(unpack(prev,oldIndex))
assert seat['frameSha']==oldSession['frameSha'] and seat['inputSha']==oldSession['inputSha'] and seat['sameTrace']
assert seat['manifest']==oldSession['pin']['observed']=='b571493a29fe120239530cf64058295e7b2cf7554e58e7fbf815bd73e974c9e1'
assert len(seat['files'])==7 and seat['files']['physics.ts']==s['changed']['src/physics.ts'][0]
allReads=seat['reads']
assert len(allReads)==168
assert all(a['readout']==[True]*4 for a in allReads)
for x in allReads:
 assert [(q[0],q[1],q[3],q[4],q[5])for q in x['queries']]==[
  ('castRayAndGetNormal',True,False,.17,False),('castRayAndGetNormal',True,False,.16,False),
  ('intersectionWithShape',True,False,None,False),('intersectionWithShape',True,False,None,False)]
 assert x['demand']==x['full']==len(x['reason'])==len(x['stop'])
bad=[r for r in allReads if r['full']]
assert [r['n'] for r in bad]==[*range(946,972),*range(988,1013)]
end=one([r for r in bad if r['n']==971])['stop'][0][9]
lengths={.16:[],.17:[]}
for r in bad:
 assert r is next(i for i in allReads if i['n']==r['n'])
 q=one(r['stop'])
 assert q[:8]==['castRayAndGetNormal',True,False,r['age'],False,False,False,False]
 assert r['reason']==[['castRayAndGetNormal',r['age'],False,True]]
 assert not r['actorEnabled'] and r['age']==(17 if r['n']==988 else 1) and not r['endAge']
 assert q[8]!=q[9] and q[10:12]==[False,True]
 assert q[12]==r['queries'][r['reads']-1][4]
 # Reconstruct the first ray's origin for this fixed dock from its fully seated capsule.
 # Seat surface -> pelvis +.052 -> foot -.50 -> capsule center +.86. Origin is surface +.12.
 x,y,z=q[8]
 dst=math.hypot(x-end[0],z-end[2],max(0,abs(end[1]-.292-y)-.56))
 lengths[q[12]].append(dst)
 assert (dst<.28)==(q[12]==.16)
assert len(lengths[.17])==29 and len(lengths[.16])==22
assert [r['n']for r in bad if r['stop'][0][-1]==.17]==[*range(946,962),*range(1000,1013)]
assert [r['n']for r in bad if r['stop'][0][-1]==.16]==[*range(962,972),*range(988,1000)]
tests=get('seat-check.json')
assert tests['version']=='0.17.3' and len(tests['rows'])==16
for mode in ['original','isolated-disabled-exclude']:
 cases={r['kind']:r for r in tests['rows']if r['mode']==mode}
 assert len(cases)==8
 for k,v in cases.items():
  fail=mode!='original' and k.startswith('early')
  assert v['reference']==[True,True,not k.endswith('stand'),not k.endswith('torso')]
  assert v['mismatch']==fail
  assert v['live']==([True]*4 if fail else v['reference'])
  if fail:assert v['builds']==0
 assert cases['empty']['builds']==int(mode=='original')
result.update(seat=dict(originalSource=load(prev/'identity.json')['source'],web=seat['manifest'],sameSevenStockSources=True,
  inputMatch=True,frameDigestMatch=True,inspected=len(allReads),fourQueriesEach=True,completeRebuilds=len(bad),standingUp=25,sittingDown=26,seated=0,
  queryLengthCounts={str(k):len(l) for k,l in lengths.items()},firstRayOlderAxisDistances={str(k):[rounded(min(l)),rounded(max(l))] for k,l in lengths.items()},
  movingDisabledActor=51,explicitInvalidationsAtDemand=0,negativeGate='REJECT / early-stand and early-torso',timedABA='NOT RUN'))
edge=get('edge-query.json')
assert edge['web']==launcher['web'] and edge['rail']==load(source/'pins-dock.json')['B']['steel']
assert edge['raw']==sha(evidence['record']) and edge['version']=='0.17.3'
assert [edge[k]for k in ['moving','heads','items']]==[192,64,979]
assert [x['n']for x in edge['observations']]==[36,96,150,156,192]
for q in edge['observations']:
 x=one([r for r in frames if r['n']==q['n']])
 assert q['p']==x['p'] and q['ground']==x['ground']
 if q['n']<156:
  assert not q['near'] and not q['below']
 else:
  nearest=q['near'][0]
  assert nearest['label']==q['below']['label']=='m02.s43.carrier.1.0.19.24'
  assert abs(nearest['gap']-.012)<.0001 and nearest['up']>.85 and 0<q['below']['drop']<.015
result['isolatedGeometryOnly']=dict(closest=nearest,verticalDrop=q['below']['drop'],browserContactIdentity='not exposed')
print(json.dumps(result,ensure_ascii=False,indent=1))
