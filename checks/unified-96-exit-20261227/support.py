"""Physical support at the station exit, from actual enabled heightfield ray tests and controller hits."""
from pathlib import Path
import json,math,hashlib,sys
if not __debug__:raise RuntimeError("assertions required")
d,source=map(Path,sys.argv[1:3])
p=source/'src/physics.ts'
h=hashlib.sha256(p.read_bytes()).hexdigest()
assert h=='e01b862a1ed54a67ec2bceabf92f138a50aa686a14ae970ff0e0add41790f00a'
assert all(x in p.read_text()for x in ['C.capsule(0.56, 0.3)','createCharacterController(0.012)','setMaxSlopeClimbAngle(0.88)'])
segments=d/'segments.jsonl'
steps=[x for rec in segments.read_text().splitlines()for x in json.loads(rec)['steps']]
events={e['name']:e for e in json.loads((d/'web.json').read_text())['events']}
world=events['world']['tick'];outside=[s for s in steps if s['n']>=world]
assert len(outside)>=150 and all(len(s['terrain'])==1 for s in steps)
normalGap=[];vertical=[];impact=[];normal=[];keys=set()
for s in outside:
 cell,dy,ny,shape,enabled,owned=s['terrain'][0]
 assert shape==7 and enabled and not owned and ny>math.cos(.88)
 assert s['capsule'] and s['ground'] and s['computed'] and not s['wall'] and s['hidden'] and s['active']==106
 # On a planar facet, project the bottom sphere centre onto the normal, then subtract radius.
 gap=(dy+.3)*ny-.3
 assert abs(gap-.012)<.0015
 normalGap.append(gap);vertical.append(dy);normal.append(ny);keys.add(cell)
 matches=[k for k in s['hits']if k[4]==7 and k[5]==cell and k[2] and not k[3] and abs(k[1]-ny)<.004]
 if matches:impact.append(s['n'])
assert len(keys)==1 and len(impact)>0 and outside[-1]['n'] in impact
def bounds(a):return [min(a),max(a)]
print(json.dumps(dict(status='PASS_STATION_EXTERIOR_SUPPORT',physicsSourceSHA=h,ledger=hashlib.sha256(segments.read_bytes()).hexdigest(),
 rayHits=len(steps),outsideRange=[world,outside[-1]['n']],outsideSteps=len(outside),heightfield=sorted(keys),controllerMatchingHeightfield=len(impact),normalY=bounds(normal),verticalGapM=bounds(vertical),
 projectedNormalGapM=bounds(normalGap),expectedOffsetM=.012,maxAbsErrorM=max(abs(v-.012)for v in normalGap)),indent=2))
