"""Offline, fail closed. Recompute from real browser events and actual frame-end samples, without starting a renderer."""
import sys,json,lzma,hashlib,math,itertools,collections
from pathlib import Path
if not __debug__:raise SystemExit('enable assertions')
here=Path(__file__).resolve().parent
def load(name):return json.loads((here/name).read_bytes())
def sha(b):return hashlib.sha256(b).hexdigest()
stream=load('stream.json')
lease=load('lease.json')
game=load('identity.json')
binary=(here/'touch.jsonl.xz').read_bytes()
assert sha(binary)==stream['archiveSHA256'] and len(binary)==stream['compressedBytes']
assert sha((here/'lease.json').read_bytes())==stream['leaseSHA256']
raw=lzma.decompress(binary)
assert sha(raw)==stream['streamSHA256'] and len(raw)==stream['unpackedBytes']
log=list(map(json.loads,raw.splitlines()))
assert len(log)==stream['rows']and all(a['ms']<=b['ms']for a,b in zip(log,log[1:]))
def many(tag):return [r for r in log if r['tag']==tag]
def one(tag):
 rows=many(tag)
 assert len(rows)==1,tag
 return rows[0]
def dist(a,b):return math.dist(a['p'][::2],b['p'][::2])
def angle(a,b):return math.atan2(b['p'][0]-a['p'][0],a['p'][2]-b['p'][2])
def phases(values):return [k for k,g in itertools.groupby(values)]
def point(f):return dict(n=f['n'],p=f['p'])
def move(a,b):return dict(start=point(a),end=point(b),horizontal=dist(a,b),directionDeg=math.degrees(angle(a,b)))
assert lease['attempts']==1 and lease['started'] and lease['exclusive']
assert lease['driver']==sha((here/'smoke.mjs').read_bytes())
assert lease['source']==game['source']==one('boot')['source']=='94a55e144e25a955e7b8ee03349955dfe90514923c164a205b6e9fb9b6b83735'
assert lease['candidate']==one('boot')['web']=='aa1a9a9b84ff0e7544be667bb69db53a90ce922565bc8abbad2a937077ad07da'
assert game['launcher']==lease['launcher']==one('boot')['launcher'] and game['actor']==lease['hero']
assert game['cmd']==lease['cmd'] and game['skinJoints']==[65] and len(game['animations'])==28
assert game['runtime']==17 and game['web']==101 and game['allFileBytesMatchZIP']==123
assert one('boot')['empty'] and one('boot')['opening']==1
assert one('opened')['entry']and one('opened')['fresh']and one('opened')['freshPath']and one('opened')['onlyExpected']
config=one('config')
assert config['coarse']and config['screen']==[844,390,1]and 'SwiftShader'in config['renderer']
assert config['loadedScript']=='./assets/index-Df_dUvcW.js'
assert one('boot')['main']=='19f05932955c5624dabc542789c3a6f3f5353cb83d9d6b1b5f48f066a65a4f67'
frames=many('frame')
events=many('input')
assert all(a['n']<=b['n'] and a['time']<=b['time'] for a,b in zip(frames,frames[1:]))
assert all(f['actor']==[65,28]and f['ready']and f['quality']==2 and not f['adaptive'] and f['viewport']==[844,390,844,390,1] and f['webgl'] and min(f['drawn'])>0 for f in frames)
assert all(f['phase']=='walk'and f['capsule']=='true'and f['level'].startswith('L0') and not f['busy']and not f['coach']and not f['ui']['visible'] and f['health']=='100%'for f in frames)
assert all(f['solver']==[f['n'],f['n'],0]and f['guard']==[7784,5,2]and not f['unsafe']and f['buffers']==[True,True]and f['closeBoth'] for f in frames)
assert all(f['mine'][0]=='m02.ridge-tide'and abs(f['mine'][1]-1.8)<1e-8 and f['mine'][2]==0 for f in frames)
assert math.dist(one('world')['p'][::2],[0,115])<.13
assert one('world')['ground']

# Match each physical contact by its actual trusted pointer ID, independently of command timing.
downs=[e for e in events if e['event']=='pointerdown']
ups=[e for e in events if e['event']=='pointerup']
def matched(d):
 group=[r for r in events if r['event']!='click'and r['id']==d['id']]
 assert group[0]==d and group[-1]['event']=='pointerup'
 assert all(r['event']=='pointermove' for r in group[1:-1])
 assert all(r['control']==d['control']and r['primary']==d['primary'] and r['time']>=d['time'] for r in group)
 return group
def pointer(d):
 g=matched(d)
 return dict(key=d['control'],id=d['id'],primary=d['primary'],press=d['n'],release=g[-1]['n'],
  start=[d['x'],d['y']],end=[g[-1]['x'],g[-1]['y']],moves=len(g)-2)
def frame(n,open_=False):
 return next(f for f in frames if f['n']==n and f['open']==open_)
def interval(a,b):return [f for f in frames if a<=f['n']<=b]
def neutral(f):return not f['axis']and f['anim']=='idle'and f['ground']and not f['open']
assert all(e['trusted']and e['device']=='touch'and e['hit']for e in events)
assert all(e['event']in ('pointerdown','pointermove','pointerup','click')for e in events)
assert len({d['id']for d in downs})==len(downs)==len(ups)
assert [d['control']for d in downs]==['world','stick','jump','world','stick','dodge','settings','close','stick']
contacts=list(map(pointer,downs))
for n in (0,3):
 w=contacts[n]
 assert w['moves']>=1 and w['end'][0]-w['start'][0]==(72 if n==0 else -144)and w['end'][1]==w['start'][1]
 assert max(dist(frame(w['press']),q)for q in interval(w['press'],w['release']))<.04
for n in (1,4):
 assert downs[n]['primary']and not downs[n+1]['primary']
 assert downs[n]['time']<downs[n+1]['time']<=matched(downs[n])[-1]['time']
 assert matched(downs[n])[-1]['stamp']==matched(downs[n+1])[-1]['stamp']
assert [e['control']for e in events if e['event']=='click'and e['control'] in ('settings','close')]==['settings','close']
assert all(e['open']==(e['control']=='close')for e in events)
assert all(r['anim'] not in {'flight','glide','hit','plunge','charge','slash1','climb','swim'} for r in frames)
surfaces=many('surface')
assert [s['stage']for s in surfaces]==['spawn','after-dodge','settings','back-to-world']
def hit(b):return b['visible'] and b['owns'] and b['alpha']>0 and not b['disabled']
for s in surfaces:
 assert s['modal']==(s['stage']=='settings')
 if s['modal']:
  assert s['title']=='世界设置' and hit(s['buttons']['close']) and s['buttons']['close']['under']
 for key in ('settings','map','stick','run','jump','attack','dodge'):
  b=s['buttons'][key]
  assert not b['owns'] if s['modal']else hit(b)
menu=[q for q in frames if q['open']]
assert all(not f['axis']and f['anim']=='idle'and f['ground']for f in menu)

# Compare directions using the actual ground vectors following each drag. This is not a readout of camera orientation.
lanes=[]
for j,(name,i,aim)in enumerate([('jump',1,.36),('dodge',4,-.36),('',8,math.pi-.36)]):
 p,s,e,r=[many(k)[j]for k in ('press','stride','settle','rest')]
 assert p['key']==s['key']==r['key']==name
 start,take,end,quiet=map(lambda x:frame(x['n']),(p,s,e,r))
 assert all(a['p']==b['p'] for a,b in zip((start,take,end,quiet),(p,s,e,r)))
 assert all(neutral(x) for x in (start,end,quiet))
 assert take['ground'] and take['axis'] and 1.10<=dist(start,take)<3.5 and abs(angle(start,take)-aim)<.12
 assert abs(math.atan2(math.sin(take['controlYaw']+aim),math.cos(take['controlYaw']+aim)))<.25 or name==''
 assert abs(take['modelYaw']-take['controlYaw'])<.01
 assert contacts[i]['press']>=start['n'] and contacts[i]['press']<take['n']<=contacts[i]['release']
 quietWindow=interval(end['n'],quiet['n'])
 drift=max(dist(end,q) for q in quietWindow)
 assert quiet['n']-end['n']>=24 and drift<.05 and all(neutral(x)for x in quietWindow)
 stage=interval(start['n'],quiet['n'])
 assert any(x['anim']=='run'and x['axis']for x in stage)
 lane=dict(button=name or 'reverse',run=move(start,take),expectedDeg=math.degrees(aim),
  ending=point(quiet),order=phases(x['anim']for x in stage),poseOrder=phases(x['pose']for x in stage),
  neutralSteps=quiet['n']-end['n'],drift=drift,stickRelease=contacts[i]['release'],
  ungroundedAt=[x['n']for x in stage if not x['ground']])
 if name:
  command=contacts[i+1]
  prior=frame(command['press'])
  assert prior['axis'] and prior['ground'] and take['n']<=prior['n']<=end['n']
  active=interval(prior['n']+1,end['n'])
  first=next(f for f in active if f['anim']==name)
  assert any(f['pose']==name for f in active)
  lane.update(beforeSkill=point(prior),pressedAt=prior['n'],firstMotion=point(first),displacement=move(prior,end),
              approachThroughInput=move(frame(contacts[i]['press']),prior),beforeModelYawDeg=math.degrees(prior['modelYaw']),
              beforeControlYawDeg=math.degrees(prior['controlYaw']),inputToFirstFrameSteps=first['n']-prior['n'],
              stopped=point(end),energyLowPercent=min(float(q['energy'].strip('%'))for q in active))
  if name=='jump':
   jumping=next(f for f in active if not f['ground']and f['anim']=='jump')
   landing=next(f for f in active if f['n']>jumping['n'] and f['ground'])
   apex=max(interval(jumping['n'],landing['n']),key=lambda f:f['p'][1])
   lane.update(firstAir=point(jumping),sampleApex=point(apex),gain=apex['p'][1]-prior['p'][1],
    firstGroundAfter=point(landing),stepsAirToGround=landing['n']-jumping['n'])
   assert lane['gain']>1 and any(f['anim']=='fall' for f in active)
  else:
   assert dist(prior,end)>2.3 and abs(angle(prior,end)+.36)<.13
   assert lane['energyLowPercent']<92
 lanes.append(lane)
otherAir=[f['n']for f in frames if not f['ground'] and not lanes[0]['firstAir']['n']<=f['n']<lanes[0]['firstGroundAfter']['n']]
assert not otherAir,'ground lost outside intentional jump: '+str(otherAir)
mask=interval(lanes[1]['ending']['n'],lanes[2]['run']['start']['n'])
assert len(mask)>=2 and all(f['ground'] and f['anim']=='idle'and not f['axis'] for f in mask)
shift=max(dist(mask[0],x)for x in mask)
assert shift<.05
assert lease['exit']==0 and not any(many(k) for k in ['hold','closeIssue','observerFailure'])
end=one('closed')
assert end['closed']and end['disconnected']and end['onlyExpected'] and not any(end[k]for k in ('nav','loadedErrors','exportsMade','filePicker','download','observerFailure'))
check=one('complete')
assert check['inputs']==len(events)and check['samples']==len(frames)

summary=dict(result='PASS',scope='one real high Web session from natural spawn, Chromium touch emulation, SwiftShader',
 source=lease['source'],web=lease['candidate'],player=game['player'],driver=lease['driver'],browser=one('opened')['browser'],
 softwareOnly=True,elapsedS=lease['elapsedS'],touchEvents=len(events),touchContacts=contacts,trustedAndHit=all(e['trusted'] and e['hit']for e in events),
 deliveries=[dict(key=d['control'],id=d['id'],n=d['n'],delayToListenerMs=d['time']-d['stamp'])for d in events if d['event']in ('pointerdown','pointerup')],
 screen=config['screen'],first=point(frames[0]),last=point(frames[-1]),observations=len(frames),
 stepGaps=dict(collections.Counter(b['n']-a['n']for a,b in zip(frames,frames[1:]))),
 samplesOnly=True,uniqueAnimations=list(dict.fromkeys(q['anim']for q in frames)),uniquePoses=list(dict.fromkeys(q['pose']for q in frames)),
 actor=frames[-1]['actor'],touchStages=lanes,otherAir=otherAir,
 menu=dict(title=surfaces[2]['title'],observedFrameSteps=[q['n']for q in menu],maxIdleMotion=shift,
   centers={s['stage']:{k:[b['x'],b['y'],b['owns']]for k,b in s['buttons'].items()}for s in surfaces}),
 highFixed=True,allWalkMode=True,totalColliders=sorted(set(q['colliders']for q in frames)),
 activeRange=[min(q['active']for q in frames),max(q['active']for q in frames)],guards=frames[-1]['guard'],
 bothBuffers=True,observedFallback=False,finalSolver=frames[-1]['solver'],cleanExit=True,
 limits=['No hardware or human feel test','No rail ride or map opening','No claim on unsampled steps or all 28 animations',
 'Controller headings inferred from movement, no camera pixel readback','Earlier 0.073 m strict ground failure unchanged'])
print(json.dumps(summary,indent=1,ensure_ascii=False))
