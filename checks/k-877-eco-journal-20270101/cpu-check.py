"""Recheck the public, redacted per-process event logs. No game, storage or service access."""
from pathlib import Path
import hashlib,json,sys,math
if not __debug__:raise SystemExit('no optimization')
here=Path(__file__).resolve().parent
def load(p):return json.loads((here/p).read_bytes())
def h(n):return hashlib.sha256((here/n).read_bytes()).hexdigest()
def line(n):return list(map(json.loads,(here/n).read_text().splitlines()))
src=load('source.json');build=load('build.json');launch=load('launcher.json');proto=load('protocol.json')
assert src['source']==build['source']==launch['source']
assert launch['web']==build['manifest'] and not launch['memoryOverlay']
assert build['sourceFiles']==877 and len(src['changed'])==8 and src['unchanged']==869
assert build['pins']==103 and build['storage']==30 and build['rejected']==6
assert build['identicalAssets']==70 and build['entries']==101 and build['chunks']==build['reachable']==29
assert h('journal.patch')==src['patchSHA'] and src['reverseVerified']==src['oldSource']
assert src['duplicateRefused']
title='星落山峰 · 风栖坡'
badge='已收录 · 风写在松梢'
journal='windstars.base.journal.windward'
trail='windstars.base.trail.summit'
base='windstars.mirror-perf.127k.windstars.u01-g-m02-unified-copy-v2.'
nav='windstars.u01-g-copy-v2.wayfinding.1'
keys=sorted([base+'wind-stars-v1',base+'windstars.save.2',nav])
def xz(p,q):return math.hypot(p[0]-q[0],p[2]-q[2])
def filtered(log,k):return [r for r in log if r['event']==k]
def single(log,k):
 a,=filtered(log,k)
 return a
def values(v):return [v.get(k) for k in ['keys','stars','unlocked','items','quests','mirror']]
def status(label):
 log=line(label+'.jsonl')
 old=label.startswith('A')
 fresh=label in ['A1','B1']
 revisit=label=='B2'
 start=single(log,'startup')
 assert start['mode']==label
 if old:
  assert start['pin']['source']==src['oldSource']and start['pin']['manifest']==src['oldWeb']
 else:
  assert start['pin']['source']==src['source']and start['pin']['manifest']==build['manifest'] and start['pin']['indexSHA']==build['indexSHA']
 if label=='A1':
  assert start['pin']['driver']=='238bcc3739d65649b7bf92480244882cdf8fa0898f7137fbe31a9495b2f3f1e0'
  assert log[-1]['event']=='failure' and log[-1]['call']=='native.mjs:201:9'
  end=single(log,'before-exit')['storage']
 else:
  assert start['pin']['driver']==h('native.mjs')and log[-1]['event']=='exit'
  end=single(log,'exit')['storage']
 assert end['keys']==keys and end['quality']==2
 assert end['visits']==([trail]if old else [trail,journal])
 assert end['layer']=='L+1' and math.hypot(end['xyz'][0],end['xyz'][2])<1.08
 assert end['mirror']==proto['oldMirrorSHA']
 samples=filtered(log,'sample')
 assert all(a['n']<b['n'] for a,b in zip(samples,samples[1:]))
 assert all(f['locked']and f['buffers']==[True,True]and f['vehicles']==5 and f['lifts']==2 and f['q']==2 and not f['busy'] and not f['fallback'] and not f['bypass']and f['restored']==f['steps']==f['n'] and f['bones']==65 and f['clips']==28 for f in samples)
 assert all(a['n']<=b['n']for a,b in zip(log,log[1:]))
 controls=[a['control']for a in filtered(log,'button')]
 menus=filtered(log,'panel')
 assert menus[0]['heading']==(badge if revisit else title)
 assert ('重访风栖坡' if revisit else '沿金环看偃松')in menus[0]['buttons'][0]
 if fresh:
  assert start['storage']==dict(keys=[]) and controls[:3]==['map','L+1','site-3'] and controls.count('site-3')==1
  assert xz(samples[0]['p'],[0,0,115])<.10
  assert single(log,'cancelled')['storage']['visits']==[trail]
 else:
  assert 'site-3'not in controls and start['storage']['region']=='windstars.base.site.starfall'
  a=start['storage']['xyz']
  assert xz(samples[0]['p'],[130+a[0],0,-142+a[2]])<.25
 result=dict(log=h(label+'.jsonl'),frames=len(samples),stepRange=[samples[0]['n'],samples[-1]['n']],airSamples=[f['n']for f in samples if not f['ground']],start=menus[0]['heading'],final=menus[-1]['heading'],exitDigest=end['sha'],visits=end['visits'])
 if label=='A2':
  assert not filtered(log,'walk') and single(log,'old-reset')['storage']['visits']==[trail]
 else:
  if label=='B1':assert single(log,'wrong-answer')['storage']['visits']==[trail]
  before=single(log,'before-return')['storage']
  finish=single(log,'completion');after=finish['storage']
  assert before['visits']==([trail,journal] if revisit else[trail])
  assert after['visits']==end['visits'] and values(before)==values(after)==values(end)
  assert finish['text']==('再访 · 风写在松梢'if revisit else badge)
  assert (after['sha']==before['sha'])==(old or revisit)
  assert menus[-1]['heading']==badge and '重访风栖坡'in menus[-1]['buttons'][0]
  assert '冰蓝星花'in controls
  events=[a for a in log if a['event'] in ['keydown','keyup']]
  assert [(k['event'],k['code'])for k in events]==[('keydown','KeyW'),('keyup','KeyW'),('keydown','KeyS'),('keyup','KeyS')]
  assert all(k['trusted']==False for k in events)
  walks=filtered(log,'walk')
  assert len(walks)==2 and all(m['path']>4.5 and m['remaining']<.90 for m in walks)
  for m in walks:
   k=next(t for t in events if t['event']=='keydown'and t['code']==m['code'])
   points=[s['p'] for s in samples if k['n']<=s['n']<=m['n']]
   assert abs(sum(xz(a,b)for a,b in zip(points,points[1:]))-m['path'])<1e-7
   assert all(s['ground']for s in samples if k['n']<=s['n']<=m['n'])
  result.update(roundTripXZ=sum(m['path']for m in walks),returnMessage=finish['text'],confirmationSample=finish['n'])
 if label=='A1':result['status']='Observed old UI, terminal host assertion failed on previously unlisted wayfinding key. Not a clean exit PASS.'
 return result,start['storage'],end
data={mode:status(mode)for mode in ['A1','A2','B1','B2','B3']}
for first,second in [('B1','B2'),('A2','B3')]:assert data[first][2]==data[second][1]
assert values(data['A1'][2])==values(data['A2'][1]) and data['A1'][2]['xyz']==data['A2'][1]['xyz'] and data['A1'][2]['visits']==data['A2'][1]['visits']
a,b=line('offset-check.jsonl')
assert a['n']==b['n']==0 and b['event']=='failure' and b['call']=='native.mjs:126:19'
# Earlier reader reported relative XYZ but did not yet report region. Every logged field and the raw digest must match.
assert 'region' not in a['storage'] and {**a['storage'],'region':'windstars.base.site.starfall'}==data['A2'][1]
assert a['pin']['driver']=='a4bf406eec83c622fe1ee21f01b065a3233c3b1bfbdb2cf7baf1494869fc662f'
assert proto['naturalSHA']==data['B2'][2]['sha']==proto['restoredSHA']
assert all(proto[k]for k in ['samePayload','oldParserAccepts','oldV2EmptyList','legacyEmptyVisits','pagehideAfterRestorePrevented','wrongChecksumBlocked','readOnlySource','fullListRefused'])
assert set(proto['invalidCopyRejected'])=={'broken','missing-list','unsupported-schema','invalid-id','duplicate'}
assert len(proto['unitOnly'])==5 and all(r['saveCalls']==1 and r['revisit'].startswith('再访') and '未确认保存'in r['quota'] for r in proto['unitOnly'])
print(json.dumps(dict(host='Node 24 Web Storage and real CPU game controls, Three list only, no trusted browser input',oldObservedReset=True,oldExitAssertion='FAIL: retained',firstOffsetAssertion='FAIL before loading a world: retained',newColdExactSlot=True,oldToNewSameTestSlot=True,noAutomaticRetroactiveAward=True,repeatKeptOne=True,protocolRoundTrip=True,runs={k:v[0]for k,v in data.items()}),ensure_ascii=False,indent=1))
