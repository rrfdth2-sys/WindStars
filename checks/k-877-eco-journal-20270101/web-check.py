"""Independent offline verification for this 2-launch real Web trace. Reads evidence, never a browser profile."""
from pathlib import Path
import hashlib,json,math
if not __debug__:raise SystemExit('enable assertions')
p=Path(__file__).resolve().parent
def sha(k):return hashlib.sha256((p/k).read_bytes()).hexdigest()
def load(k):return json.loads((p/k).read_bytes())
b=load('build.json');c=load('launcher.json');lease=load('lease.json')
assert lease['attempts']==1 and lease['started'] and lease['exclusive'] and lease['exit']==0
assert lease['candidate']==b['manifest']==c['web'] and lease['driver']==sha('smoke.mjs') and lease['build']==sha('launcher.json')
events=list(map(json.loads,(p/'smoke.jsonl').read_bytes().splitlines()))
assert all(a['ms']<=z['ms']for a,z in zip(events,events[1:]))
assert not any(x['tag'] in ('observerFailure','hold','closeIssue')for x in events)
def pick(k,rows=events):return [x for x in rows if x['tag']==k]
def one(k,rows=events):
 x,=pick(k,rows)
 return x
def dist(x,y):return math.hypot(x[0]-y[0],x[2]-y[2])
assert [r['tag']for r in events if r['tag'] in ('boot','opened','world','closed')]==['boot','opened','world','closed']*2
cut=events.index(pick('boot')[1])
first,second=events[:cut],events[cut:]
out=[]
for idx,rows in enumerate([first,second],1):
 boot=one('boot',rows);opened=one('opened',rows);cfg=one('config',rows);world=one('world',rows);close=one('closed',rows)
 assert boot['opening']==close['opening']==world['opening']==idx and boot['empty']==opened['fresh']==(idx==1)
 assert boot['source']==b['source'] and boot['web']==b['manifest'] and boot['main']==b['indexSHA']
 assert boot['launcher']==c['launcher']and boot['profile']==c['profile'] and opened['entry']
 assert all(z['freshPath']and z['onlyExpected']and not z['exportsMade']for z in [opened,close])
 assert close['closed']and close['disconnected'] and all(not close[k]for k in ('filePicker','nav','download','observerFailure','loadedErrors'))
 assert cfg['loadedScript']=='./'+b['index'] and 'SwiftShader'in cfg['renderer'] and cfg['coarse'] and cfg['screen']==[844,390,1]
 f=pick('frame',rows)
 assert f[0]['p']==world['p'] and f[0]['n']==world['n']
 assert all(a['n']<=z['n']<=a['n']+6 for a,z in zip(f,f[1:]))
 for z in f:
  assert z['ground']and z['capsule']=='true'and not z['busy']and z['health']=='100%' and z['quality']==2 and not z['adaptive']
  assert z['ready']and z['webgl']and min(z['drawn'])>0 and z['viewport']==[844,390,844,390,1]
  assert z['guard']==[7784,5,2]and z['actor']==[65,28] and z['closeBoth']and z['buffers']==[True,True]
  assert z['solver']==[z['n'],z['n'],0]and not z['unsafe']
 q=pick('input',rows)
 assert all(i['trusted'] and i['hit']for i in q)
 taps=[r for r in q if r['device']=='touch']
 keys=[r for r in q if r['device']=='keyboard']
 assert len(taps)+len(keys)==len(q)
 expected=['L+1','site-3','wayNavigate','◇沿金环看偃松','wayNavigate','?冰蓝星花']if idx==1 else['wayNavigate','◇重访风栖坡']
 assert len(taps)==3*len(expected)==3*len(pick('target',rows))
 for i,(name,target)in enumerate(zip(expected,pick('target',rows))):
  group=taps[i*3:i*3+3]
  assert not target['disabled']and [e['event'] for e in group]==['pointerdown','pointerup','click']
  assert all(e['control'].startswith(name)and [e['x'],e['y']]==target['p']for e in group)
 wants='MMWMSM'if idx==1 else'MM'
 assert [(e['control'],e['event'])for e in keys]==[('Key'+k,d)for k in wants for d in ('keydown','keyup')]
 assert [x['key']for x in pick('keyupSent',rows)]==(['w','s'] if idx==1 else [])
 out.append(dict(opening=idx,steps=[f[0]['n'],f[-1]['n']],samples=len(f),inputEvents=len(q),touchTaps=len(expected),keys=wants,browser=opened['browser'],onlyIsolatedProfile=True,closedAndDisconnected=True))
A,B=map(lambda e:pick('frame',e),(first,second))
assert A[0]['level'].startswith('L0')and dist(A[0]['p'],[0,0,115])<.13
assert all(z['level'].startswith('L+1')for z in A if z['n']>=55) and all(z['level'].startswith('L+1')for z in B)
assert len([1 for x,y in zip(A,A[1:])if dist(x['p'],y['p'])>1])==1
leg=pick('leg',first);assert [e['key']for e in leg]==['w','s']
for x,limit in zip(leg,(.96,1.08)):
 q=[m for m in A if x['from']<=m['n']<=x['to']and not m['open']]
 assert q[0]['n']==x['from']<x['releasedAt']<x['to']==q[-1]['n']and x['ground']
 assert 3.5<x['distance']<6.4 and abs(x['distance']-dist(q[0]['p'],q[-1]['p']))<1e-8
 assert x['remaining']<limit and q[-1]['anim']=='idle'
earned=one('earned')
badge='已收录 · 风写在松梢'
assert any(x['n']==earned['observed']and'答题'in x['hint']for x in A)
assert any(x['n']==earned['n']and x['hint']==badge and x['p']==earned['p']for x in A)
assert any('向西南穿过金环'in x['hint']for x in B)
panels=pick('panel')
assert [q['heading']for q in panels]==['星落山峰 · 风栖坡','松梢向哪一簇花偏？',badge]
assert all(z['expanded']for z in panels)and '重访风栖坡'in panels[-1]['buttons'][0]
v=pick('save')
assert [q['stage']for q in v]==['landed','quiz','earned','cold','revisit']
prefix='windstars.mirror-perf.127k.windstars.u01-g-m02-unified-copy-v2.'
wanted=sorted([prefix+'windstars.save.2',prefix+'wind-stars-v1','windstars.u01-g-copy-v2.wayfinding.1'])
for i,q in enumerate(v):
 assert q['keys']==wanted and q['schema']==2 and q['mirror']==load('protocol.json')['oldMirrorSHA']
 assert q['layer']=='L+1'and q['region']=='windstars.base.site.starfall'
 assert q['visits']==['windstars.base.trail.summit']+(['windstars.base.journal.windward']if i>=2 else [])
 assert q['quests']==q['stars']==q['items']==[] and q['unlocked']==['windstars.base.site.meadow','windstars.base.site.starfall']
x,y,z=v[2]['offset']
assert dist([130+x,0,-142+z],B[0]['p'])<1e-6 and dist(v[2]['offset'],v[3]['offset'])<1e-6
assert dist(earned['p'],B[0]['p'])<.25
done=one('complete',second)
assert done['trusted']and done['coldMenu']and done['revisitedStartOnly']
print(json.dumps(dict(scope='Chromium WebGL SwiftShader, real touch for menus and keyboard M/W/S. Sampled frames only.',traceSHA=sha('smoke.jsonl'),openings=out,firstBadgeAt=min(m['n']for m in A if m['hint']==badge),confirmedAt=earned['n'],sumOfTwoLegDisplacementsXZ=sum(z['distance']for z in leg),horizontalReloadDifferenceFromSaved=dist([130+x,0,-142+z],B[0]['p']),oldMirrorUnchanged=True,progressFieldsMatch=True,wholeSlotIdentical=v[2]['sha']==v[3]['sha'],coldMenu=badge,revisit='start and active hint only; full second completion in CPU B2',allSampledFramesGrounded=True,fullWebSecondCompletion='NOT RUN',hardware='NOT RUN'),ensure_ascii=False,indent=1))
