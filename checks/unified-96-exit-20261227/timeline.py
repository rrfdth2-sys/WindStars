"""Read the immutable production journey. Milestones and extra support evidence only.
spatial.py is required separately for the full membership and retirement proof.
"""
import json,sys,hashlib,math
from collections import Counter
from pathlib import Path
if not __debug__:raise RuntimeError('assertions required')
d=Path(sys.argv[1]);h=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
w=json.loads((d/'web.json').read_text());anchors={q['name']:q for q in w['events']}
assert w['web']=='c16f9b67457dad59685f276dfc8d808086eacafcf01af9d2230f3d2b188ce83a'
assert w['driver']=='e12bab545123e1230bca33406eaa0944f557ad6f831908787fb2e4af8330b2d0'
assert w['monitorHash']=='2585fce150eaa03ecb90e7ca627ddebdb74039d94c35b53b19e1e9044dc12c39'
assert w['legacyHash']=='07dcc64e264fdb35126eb840c3df696edf4ed2ccd4fa71e0dc7cca0a7e5bfc01'
assert w['input']=='Window keyboard movement, Playwright pointer clicks and held Space' and w['origin']=='M02-48 isolated exterior V2'
assert h(Path(__file__).parent/'journey.mjs')==w['driver']
assert '490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6' in (Path(__file__).parent/'journey.mjs').read_text()
assert w['fresh'] and anchors['start']['offline'] and anchors['start']['receiver'] and anchors['start']['cannotCall']
assert abs(w['occupiedM']-37.478579698670934)<1e-8
for n in 'arrived open inside-refused seated space-clear outbound east inbound back standing plate-refused closed return-gate down world exterior'.split():
 assert n in anchors,n
for r in w['events']:
 if r['name'] in ['reload','end']:continue
 assert r['quality']==2 and r['bones']==65 and r['clips']==28 and r['oldKeys']==8 and r['buffers']==[True,True]
 assert r['vehicles']==5 and r['lifts']==2 and r['draw']>0 and r['triangles']>0 and r['sampledSteps']==r['sampledSolves']
 assert not any(r[k]for k in ['failure','revokes','refused','fallback'])
 if r['tick']<=anchors['return-gate']['tick']:assert r['active']==106 and r['bad']==0
 if r['phase'] in ['outbound','east','inbound']:
  assert r['lock'] and r['activeCabin'] and r['members']==16 and not r['canStand'] and not r['door'] and not r['capsule']
assert anchors['east']['canReturn'] and anchors['east']['speed']==0 and not anchors['east']['canDeploy']
assert anchors['back']['released']==1 and anchors['back']['door'] and anchors['back']['legs']==3 and anchors['standing']['capsule']
assert anchors['inside-refused']['blocked']==1 and anchors['plate-refused']['blocked']==2 and anchors['plate-refused']['door']
assert not anchors['closed']['fixed'] and not anchors['closed']['door'] and anchors['closed']['ground']
assert anchors['down']['active']==1164 and not anchors['down']['hidden'] and anchors['down']['bad']==4 and anchors['down']['steps']==78
assert anchors['world']['ground'] and anchors['world']['hidden'] and anchors['world']['active']==106 and anchors['world']['steps']==156
A=[json.loads(s)for s in (d/'segments.jsonl').read_text().splitlines()]
S=[q for a in A for q in a['steps']]
F=[q for a in A for q in a['frames']]
assert [s['n'] for s in S]==list(range(S[0]['n'],S[-1]['n']+1))
assert not any(a['errors']for a in A)
assert all(s['old']==8 and s['ground'] and s['computed'] and s['capsule'] and not s['wall'] and not s['mismatch'] and not s['invalid']and s['quality']==2 and s['active']==s['real']<7784 and s['receiver']for s in S)
assert all(s['phase']=='docked'and s['coach']==['walk',False,False,True,s['coach'][4],False,0,3,2,True] and not s['coach'][4] for s in S)
assert all(s['active']==106 and s['ground'] and s['hidden'] for s in S if s['n']>=anchors['world']['tick'])
assert all(f['ground'] and f['hidden']and not f['visible'] and f['display']=='none'and f['controls']==0 and f['old']==8 for f in F if f['tick']>=anchors['world']['tick'])
casts=[(s['n'],*t) for s in S for t in s.get('terrain',[])]
assert all(t[-2:] == (True,False) and math.isfinite(t[2]) and math.isfinite(t[3]) for t in casts)
end=[t for t in casts if t[0]>=anchors['world']['tick']]
s=w.get('stats')
if s:
 assert s['steps']==s['solves'] and s['frames']==s['legacyFrames']==sum(s['phases'].values()) and s['minQuality']==2 and s['legacy']==8
 assert s['bad']==s['strictNon106'] and s['activeMin']==106 and s['activeMax']==1164 and s['airFrames']==s['climbFrames']==s['fallbacks']==0
 assert s['lockedFrames']==sum(s['phases'][x]for x in ('outbound','east','inbound'))
 for key in ['clicks','presses']:
  assert s[key]==[[v,True]for v in 'passenger deploy retract sit vista vista depart return stand retract retract'.split()]
 assert w['errors']==[] and not w['original106']['passed'] and w['original106']['bad']==s['bad']
 assert s['strictNon106']==sum(f['active']!=106 for f in F)
if w.get('error'):
 assert w.get('limited') and 'bounded Web prefix' in w['error']
remaining=[e for e in ['quiet','reload']if e not in anchors]
def extremes(a,k):return [min(q[k]for q in a),max(q[k]for q in a)]if a else None
print(json.dumps(dict(scope='Actual controls up to exterior, plus observed support samples. No synthetic continuation. See separate spatial audit for membership.',
 status='OBSERVED_THROUGH_EXTERIOR' if remaining else 'OBSERVED_THROUGH_RELOAD',completionPending=remaining,
 raw=h(d/'web.json'),ledger=h(d/'segments.jsonl'),registry=h(d/'registry.json'),limit=w.get('limited',False),error=w.get('error'),stats=s,
 strict106=w.get('original106'),occupiedM=w['occupiedM'],assets=w.get('assets'),pageErrors=w.get('errors'),
 timeline=[{k:v for k,v in r.items()if k in ['name','tick','active','bad','ground','frames','hidden','blocked','lock','oldKeys','quality','phase','steps','waited']}for r in w['events']if r['name'].split('-')[-1].isdigit()==False],
 measured=dict(first=S[0]['n'],last=S[-1]['n'],steps=len(S),frames=len(F),firstHidden=next(r['n']for r in S if r['hidden']),
 firstInvisibleFrame=next(r['tick']for r in F if not r['visible']),enabledMismatch=0,controllerUngrounded=0,legacyKeyChanges=0,
 activeSteps=dict(Counter(x['active']for x in S)),postWorldSteps=sum(x['n']>=anchors['world']['tick'] for x in S),
 terrainCastHits=len(casts),terrainGroups=dict(Counter(q[1]for q in casts)),terrainShapes=dict(Counter(q[4]for q in casts)),
 outsideHits=len(end),outsideGapM=extremes(end,2),outsideNormalY=extremes(end,3),
 lastControllerNormals=[round(q[1],6)for q in S[-1]['hits']],lastControllerKinds=[q[4]for q in S[-1]['hits']]),images=w.get('images',[])),indent=2))
