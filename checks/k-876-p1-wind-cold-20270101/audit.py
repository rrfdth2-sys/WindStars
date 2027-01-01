"""Offline review of a single session. Preserve failed and absent checks as separate results."""
from pathlib import Path
from itertools import pairwise,groupby
from math import dist
import json,hashlib,lzma,re,sys
if not __debug__:raise SystemExit('enable assertions')
here=Path(__file__).resolve().parent
def sha(b):return hashlib.sha256(b).hexdigest()
def raw(k):return (here/k).read_bytes()
def obj(k):return json.loads(raw(k))
origin,scope,lease=obj('origin.json'),obj('stream.json'),obj('lease.json')
meta=origin['info']
assert origin['previous']=='cef8e16630c57ab81fd26d35ee2c19ce06b09f66'
assert origin['manifest']=='339f15ff38afc24043fe3835e9066819360aa55f4f6dcc1f66beab870c68fc87'
assert origin['oldTrace']=='a36f7f850001ad3c955ead68aac2ef6537e87484aaf49b641319b064b2707b58'
assert origin['oldExit']=='074f649197564bbdf35cbabf496ae1b84649bfdb0ffa88123991fc0785e563ee'
assert origin['v2']['sha256']=='2ab33aba0281b2026e22a109a9f13fc7d8b0078b22f410db0acf34a98ad9ba17'
assert origin['mirror']['sha256']=='390450f75a1dbb1fe7a67618522014da580c39247c9376126fc2fa2014791c83'
assert origin['singleLogSHA']=='77a2313a413f72684446cd633095b31513943a49eb06edecffce5ecb490af923'
assert all(origin[k]for k in ('wasFresh','wasClosed','wasDisconnected','onlyExpectedFolder','noSingleton','noBackup','sealedBeforeClose'))
assert origin['previousN']==506 and origin['singleLogBytes']==4056 and origin['xzError']<.15
priorStrict={'visit':'cef8e16','step':92,'strictEveryGrounded':'FAIL','settlingM':.073311}
if '--prior' in sys.argv:
 prior=Path(sys.argv[sys.argv.index('--prior')+1])
 priorChecks=(prior/'SHA256SUMS').read_bytes()
 assert sha(priorChecks)==origin['manifest']
 for line in priorChecks.decode().splitlines():
  digest,name=line.split('  ')
  assert Path(name).name==name and sha((prior/name).read_bytes())==digest
 assert json.loads((prior/'identity.json').read_bytes())==meta
 older=lzma.decompress((prior/'island.jsonl.xz').read_bytes())
 assert sha(older)==origin['oldTrace'] and sha((prior/'lease.json').read_bytes())==origin['oldExit']
 old=[json.loads(b)for b in older.splitlines()]
 assert old[0]['fresh'] and old[-1]['closed'] and old[-1]['disconnected']
 s=[r for r in old if r['tag']=='saved'][-1]
 assert s['main']==origin['v2'] and s['legacy']==origin['mirror'] and s['n']==origin['previousN']
 last=[r for r in old if r['tag']=='frame'][-1]
 assert last['n']==s['n'] and last['p']==origin['lastAvatar']
 oldReport=json.loads((prior/'summary.json').read_bytes())
 assert oldReport['strictEveryGrounded']=='FAIL'and oldReport['observedLandingDeltaM']==priorStrict['settlingM']
 assert [v['n']for v in oldReport['offGround']]==[priorStrict['step']]
assert meta['web']=='61871e5a08240f0b2014306e0e886a54e9c8dc8874f5b91cf5b6464734653d3e' and meta['web']==lease['candidate']
assert meta['qaSource']=='906370fc1e32ea02dfb4cc3952fe2e159cd37da4e4099956779bed46de560c95'
assert meta['archive']=='6bdf95e59194e58b904df7e1d4355356fa6d8f6b3cadf911c34e581199a955af'
assert meta['base']=='a9e4a211a48fcca73199523e6539434be4a6cc77'and meta['count']==101 and meta['art']==70
assert sha(raw('cold.mjs'))==lease['driver']and sha(raw('origin.json'))==lease['build']
assert lease['started']and lease['exclusive']and lease['attempts']==1 and sha(raw('lease.json'))==scope['lease']
xz=raw('cold.jsonl.xz')
assert sha(xz)==scope['compressedSHA256']and len(xz)==scope['compressedBytes']
src=lzma.decompress(xz)
assert len(src)==scope['bytes']and sha(src)==scope['sha256']and src.endswith(b'\n')
events=[json.loads(b)for b in src.splitlines()]
assert len(events)==scope['events']
assert [e['ms']for e in events]==sorted(e['ms']for e in events)
def tags(k):return [e for e in events if e['tag']==k]
def one(k):v,=tags(k);return v
def pos(r):return (r['p'][0],r['p'][2])
def radius(v):return dist(pos(v),(-72,-86))
def ring(v):return dist(v['p'],(-72,40,-86))
def trace(a,b):return [v for v in frames if a['n']<=v['n']<=b['n']]
def length(v):return sum(dist(pos(a),pos(b))for a,b in pairwise(v))
def usable(v):return (v['quality']==2 and not v['adaptive'] and not v['unsafe']and v['hp']=='100%'
 and v['size']==[800,400]and v['buffers']==[True,True]and v['closed']==[True]*6
 and v['guard']==[7784,5,2] and v['solver']==[v['n'],v['n'],0]and not v['busy']and v['cap']and v['phase']=='walk')
def rested(v):return usable(v) and v['ground'] and not v['dialog'] and not v['axis']and v['anim']=='idle'and v['stick'][4]
def brief(v):return dict(n=v['n'],ms=v['ms'],p=v['p'],ground=v['ground'],horizontal=round(radius(v),4),toStop=round(ring(v),4),count=v['reward'])
def card(v,j):return v['visible']and v['hit']and v['layer']=='L0'and v['open']and '循星之旅'in v['text'] and (str(j)+' / 7')in v['text']
def progress(q,j):
 return(q['key']=='v2'and q['version']==2 and q['open']==['windstars.base.site.meadow']and q['stars']==[star]*j and q['visits']==[visit]*j and q['quests']==q['items']==0)
def mirror(v,j):
 return v['key']=='mirror'and v['open']==[0]and v['found']==[29]*j and v['sha256']==sha(json.dumps(dict(open=[0],found=[29]*j),separators=(',',':')).encode())
star='windstars.base.star.030';visit='windstars.base.trail.wind'
start=one('start')
assert start['oldTrace']==origin['oldTrace'] and start['singleLogSHA']==origin['singleLogSHA']
assert not start['fresh']and start['high']and start['source']==meta['qaSource']and start['launcher']==meta['launcher']and start['web']==meta['web']and start['profile']==meta['profile']
frames=tags('frame');byN={e['n']:e for e in frames}
def checkpoint(k):return byN[one(k)['n']]
assert len(frames)==len(byN)and all(b['n']>a['n']for a,b in pairwise(frames))
touch=tags('touch')
notices=tags('notice');saves=tags('saved');writes=tags('write');cards=tags('journey')
result=dict(web=meta['web'],source=meta['qaSource'],raw=scope['sha256'],seconds=lease['elapsedS'],entry='one cold boot of the retained QA profile, Linux Chromium WebGL2, 800x400 high, software rendering',displaySamples=len(frames),touchEvents=len(touch))
opened=one('opened');ready=one('ready')
assert opened['browser']==origin['oldVersion'] and opened['entry'] and not opened['fresh'] and opened['profileOnly']and opened['css'] and opened['browser']=='158.0.8127.0'
assert ready['ready']=='1'and ready['coarse']and ready['multi']>=1 and ready['gl']and ready['css']
assert not any(tags(k)for k in ('navigation','runtime','keyboard','removed'))
assert all(usable(v) for v in frames)
assert all(e['trusted']and e['touch']=='touch'and e['kind'] in ('pointerdown','pointerup','click')for e in touch)
def control(k):return 'map'if k=='radar'else k
assert all(control(e['key'])==control(e['under'])for e in touch)
trueEvents=[]
for x in touch:
 if x['key']!=x['under']:
  assert x['kind']=='pointerup'and x['key']=='map'and x['under']=='radar'
  trueEvents.append(dict(n=x['n'],event=x['kind'],target=x['key'],elementFromPoint=x['under']))
pairs=[]
for i,g in groupby(touch,key=lambda e:e['id']):
 taps=list(g)
 assert [t['kind']for t in taps]in (['pointerdown','pointerup','click'],['pointerdown','pointerup'])
 assert len({(control(t['key']),t['x'],t['y'])for t in taps})==1
 if len(taps)<3:assert taps[0]['key']=='stick'
 pairs.append(taps)
assert len(pairs)==len({v[0]['id']for v in pairs})
inputs=[control(g[0]['key'])for g in pairs]
assert inputs==['map','L0','close','stick','stick','map','L0']
assert not any(tags(k) for k in ('pick','touchdown','fresh','meadow'))
assert all(t['enabled']for t in tags('tap'))
assert all((k['x'],k['y'])==(g[0]['x'],g[0]['y'])for k,g in zip(tags('tap'),[s for s in pairs if s[0]['key']not in ('atlas','stick')],strict=True))
assert all((q['x'],q['y'])==(g[0]['x'],g[0]['y'])for q,g in zip(tags('stick'),[s for s in pairs if s[0]['key']=='stick'],strict=True))
assert len(touch)==21 and len(frames)==60 and len(events)==111
assert all(r['kind']=='click'for r in (p[-1]for p in pairs))
assert len(cards)==2 and [v['stage']for v in cards]==['restored','revisit']
assert all(card(v,1)and '流灯茶棚'in v['text'] for v in cards)
assert [q['layer']for q in tags('chart')]==['L+1','L+1']
assert len(frames)>10 and all(v['level'].startswith('L+1') and radius(v)<8.5 and abs(v['p'][1]-40)<.16 for v in frames)
assert all(v['reward']=='1' and v['limit']=='/ 30' for v in frames)
assert all(v['hud']and v['wing']=='100%' for v in frames)
assert all(v['anim']in ('idle','run','brake','start','turn','walk')for v in frames)
assert all(t['ground']and not t['dialog']for t in touch if t['key']=='stick')
assert [v['leg']for v in tags('stick')]==['leave','return']
assert all(t['trusted']and t['ground']for t in touch)
assert one('onAttach')['n']==frames[0]['n']
assert not [v for v in [one('onAttach'),*notices]if re.search('渡风台|龙翼已充能|星光\\s*\\+1|群星归位|观景点解锁',v['text'])]
assert [q['stage']for q in saves]==['beforeInput','restored','outside','backOnFoot','revisit']
assert saves[0]['ms']<touch[0]['ms']<=saves[1]['ms']<=cards[0]['ms']<=pairs[2][0]['ms']
assert pairs[3][1]['ms']<=saves[2]['ms']<=pairs[4][0]['ms']<pairs[4][1]['ms']<=saves[3]['ms']
assert saves[3]['ms']<=pairs[5][0]['ms']<=saves[4]['ms']<=cards[1]['ms']
assert progress(origin['v2'],1) and mirror(origin['mirror'],1)
fields=dict(unlocked=origin['v2']['open'],visits=[visit],stars=[star],quests=[],items=[])
def digest(v):return sha(json.dumps(v,separators=(',',':')).encode())
assert list(fields)==origin['rewardKeys'] and digest(list(fields.values()))==origin['rewardSHA']
assert {k:digest(v) for k,v in fields.items()}==origin['fieldSHA']
def equivalent(v):
 assert progress(v,1) and v['layer']=='L+1' and v['region']==origin['v2']['region']
 assert v['fieldSHA']==origin['fieldSHA'] and v['rewardSHA']==origin['rewardSHA']
 assert v['stableSHA']==origin['stableSHA'] and v['yaw']==0 and dist(v['xz'],[-72,-86])<8.5
for q in saves:
 assert q['legacy']==origin['mirror'] and not q['backup'] and not q['pre2'] and q['count']=='1'
 equivalent(q['main'])
v2=[v for v in writes if v['key']=='v2']
assert len(v2)==len(writes) and v2
for v in writes:equivalent(v)
# Game initialization saves before the observer attaches. Anchor at the first readable snapshot,
# then require every observed update to extend the in-session chain. No time/position equality assumed.
state=None
for e in events:
 if e['tag']=='saved':
  if state is None:state=e['main']['sha256']
  assert state==e['main']['sha256']
 elif e['tag']=='write':
  if state is not None:assert state==e['before']
  assert e['before'] is not None and e['before']!=e['sha256']
  state=e['sha256']
assert saves[0]['main']['xz']==origin['savedXZ']
assert dist(pos(frames[0]),origin['savedXZ'])<.15 and dist(pos(frames[0]),pos({'p':origin['lastAvatar']}))<.15
assert all(radius(v)<1.8 and ring(v)<6 for v in frames if v['n']<=pairs[3][0]['n'])
gaps=[(a['n'],b['n'])for a,b in pairwise(frames) if b['n']-a['n']>6]
offGround=[v for v in frames if not v['ground']]
peak=max(dist(pos(a),pos(b))for a,b in pairwise(frames))
assert peak<.49 and not gaps and not offGround
assert all(abs(v['p'][1]-frames[0]['p'][1])<.08 for v in frames)
# Use the same 3D six-metre visit and 1.8 m horizontal star (with vertical tolerance) as in the game.
def insideStar(v):return radius(v)<1.8 and abs(v['p'][1]-41.16)<3
def states(run,fn):return [flag for flag,_ in groupby(map(fn,run))]
assert states(frames,insideStar)==[True,False,True]
assert states(frames,lambda v:ring(v)<=6)==[True,False,True]
restored,resume,outside,back=map(checkpoint,['restored','resume','leave-rest','return-rest'])
assert all(rested(q)for q in (restored,resume,outside,back))
assert all(insideStar(q)and ring(q)<6 for q in (restored,resume,back))
assert ring(outside)>6 and 6<radius(outside)<8.5 and not insideStar(outside)
assert dist(pos(frames[0]),pos(restored))<.15 and dist(pos(restored),pos(resume))<.15
assert restored['n']<=cards[0]['n']<resume['n']<=pairs[3][0]['n']
assert pairs[3][1]['n']<outside['n']<=pairs[4][0]['n'] and pairs[4][1]['n']<back['n']<=cards[1]['n']
assert all(radius(v)>6 for v in trace(outside, pairs[4][0]))
assert all(insideStar(v)for v in trace(back,frames[-1]))
post=obj('after.json')
assert post['prefixByteExact'] and post['priorDigest']==origin['singleLogSHA']and post['priorBytes']==origin['singleLogBytes']
assert post['afterBytes']==post['priorBytes']+post['appendBytes']==5605
assert post['afterDigest']=='24cd7e7f1801a3b15bb7716be4b6502470b165c0c4b32acd143b069709471224'
assert post['appendDigest']=='ca0635bde3f2d774735371c1ac3cb50950892dee4652014feca8b44b3988603e'
assert post['v2Append']==[q['sha256']for q in v2] and post['v2Append'][-1]==saves[-1]['main']['sha256']
assert len(post['v2Append'])==2 and not post['mirrorKeyAppend']and not post['backupKeyFound']
assert post['rewardDigest']==origin['rewardSHA']and post['stableDigest']==origin['stableSHA']
assert post['logStillSingle']and post['noSingleton']
legs=[]
for index,name,a,b,sign in ((3,'leave',resume,outside,1),(4,'return',outside,back,-1)):
 down,up=pairs[index][:2]
 cur=trace(a,b)
 ask=one(name+'-release')
 assert a['n']<=down['n']<ask['n']<=up['n']<b['n'] and b['n']-ask['n']>=12
 assert b['p'][2]*sign-a['p'][2]*sign>5 and length(cur)>5
 assert any(v['axis']and v['anim']in ('run','walk','start')for v in cur)
 assert all(not v['dialog'] and v['ground'] for v in cur)
 assert down['n']in byN and up['n']in byN and rested(byN[down['n']])
 assert all(dist(t['p'],byN[t['n']]['p'])<.001 for t in (down,up))
 legs.append(dict(leg=name,first=a['n'],last=b['n'],down=down['n'],releaseRequest=ask['n'],pointerup=up['n'],
  releaseToUpSteps=up['n']-ask['n'],releaseToUpLogMs=up['ms']-ask['ms'],
  samples=len(cur),chordsM=round(length(cur),4),maxRadiusM=round(max(map(radius,cur)),4),
  start=brief(a),finish=brief(b)))
arrive=trace(outside,back)
view=next(v for v in arrive if ring(v)<=6)
starIn=next(v for v in arrive if insideStar(v))
assert view['n']<starIn['n']<=back['n'] and view['ground'] and starIn['ground']
complete=one('complete');closed=one('closed')
assert lease['exit']==0 and not tags('hold') and lease['elapsedS']<1320
assert all(not q[k]for q in (complete,closed)for k in ('filesChosen','downloads','navigations','errors'))
assert closed['closed']and closed['disconnected']and closed['expectedOnly']and not closed['exportsMade']
assert complete['revisit']and complete['files']==opened['files']
result.update(status='PASS: cold resume and one re-entry by walking, same authenticated QA slot',
 previous=origin['previous'],afterExit=post,retainedSlot=dict(v2=origin['v2']['sha256'],compat=origin['mirror']['sha256'],oldTrace=origin['oldTrace']),
 browser=opened['browser'],fresh=opened['fresh'],ready=ready,loaded=opened['files'],
 beforeInput=brief(restored),firstObserved=brief(frames[0]),lastObserved=brief(frames[-1]),
 priorSavedToFirstXZMetres=round(dist(origin['savedXZ'],pos(frames[0])),6),
 priorFinalToFirstXZMetres=round(dist(pos({'p':origin['lastAvatar']}),pos(frames[0])),6),
 inputControls=inputs,trustedEvents=len(touch),mapCapture=trueEvents,mapHops=0,
 journey=cards,hud='1 / 30',visit=visit,star=star,compat=origin['mirror'],
 firstVisitRadiusReEntry=brief(view),firstStarRadiusReEntry=brief(starIn),
 priorStrict=priorStrict,strictEveryGroundedThisRun='PASS',maxChordM=round(peak,6),maxStepGap=max(b['n']-a['n']for a,b in pairwise(frames)),
 strictSixStepGap='PASS',allGuardSamplesPassed=True,legs=legs,walkIntervalSteps=back['n']-resume['n'],observedWalkXZMetres=round(length(trace(resume,back)),4),
 snapshots=[dict(stage=v['stage'],n=v['n'],v2=v['main']['sha256'])for v in saves],
 observedV2Updates=len(v2),observedMirrorUpdates=0,observedRewardNotices=0,
 v2MainSHAChanges=origin['v2']['sha256']!=saves[0]['main']['sha256'],rewardSHA=origin['rewardSHA'],stableSHA=origin['stableSHA'],
 sameFields='unlocked, visits, stars, quests, items, plus exact non-clock/non-position fields. Whole V2 can change.',
 closed=closed,notRun=['pre-observer events during browser launch','cold boot after this run','per-physics-step contacts between display samples',
 'wing refill from a non-full amount','user data or cross-profile migration','other sites, transport and all seven stops','Windows hardware, Android or device FPS'])
print(json.dumps(result,ensure_ascii=False,indent=1))
