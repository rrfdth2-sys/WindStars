"""Read only the authorized M02-63 compiled return asset and emit aggregate counts."""
from pathlib import Path
import json,hashlib,collections,struct,sys
assert __debug__
roles=set('founded-bed embedded-rock-sill-and-wall physical-crown founded-railway-bed continuous-truss-bearing rock-lining-wall solid-portal-crown through-deck continuous-supported-stringer continuous-deck underdeck-beam rail-deck continuous-underdeck-bearing continuous-embedded-foundation continuous-founded-rail-bed flared-sill-supported-sealed-wall embedded-side-backing supported-closed-crown rail-seat real-rock-anchored-cut-retaining-wall rock-cut-bearing-raft solid-cut-gutter-invert solid-cut-gutter-west-rim solid-cut-gutter-east-rim continuous-bearing-stringer carriage-deck bridge-girder'.split())
owners=set('jade-buffer-bore subgap-closure deep-hollow supported-fold dry-approach stone.311-span west-valley center-dry-outlet center-ridge-retained-prefix north-first-batch-0 north-first-batch-1 north-first-batch-2 north-first-batch-3 north-pine-0 north-pine-1 north-s68-100-real-gap north-fern-bridge north-high-bridge north-rev3-trestle'.split())
heads={'running-head','run-head','rail-head'}
prism=[0,1,2,0,2,3,4,6,5,4,7,6,0,4,5,0,5,1,1,5,6,1,6,2,2,6,7,2,7,3,3,7,4,3,4,0]
def census(src):
 b=src.read_bytes()
 sha=hashlib.sha256(b).hexdigest()
 assert sha=='33c3546382de0fc80de75d4b37e500555c8a88d14a4898dff21b6969fe6b0868'
 d=json.loads(b)
 assert d['routeGrant']==False and not d['linkIds'] and len(d['sections'])==30
 caps=set(d['physicalCaps'])
 assert len(caps)==22
 slots=[];seen=set();tot=collections.Counter();picked=collections.Counter();tri=0;chains=0
 for s in d['sections']:
  allp=sum(s['partGroups'],[])
  for p in allp:
   assert p['id'] not in seen
   seen.add(p['id']);tot[p['role']]+=1;tri+=len(p['indices'])//3
  a=[p for p in allp if s['id'] in owners and p['role'] in roles]
  assert all(len(p['positions'])==24 and p['indices']==prism and p['id'] not in caps and p['role'] not in heads for p in a)
  def key(p,k):return (p['role'],struct.pack('<12f',*p['positions'][12*k:12*k+12]))
  start={key(p,0):p for p in a};end={key(p,1):p for p in a}
  assert len(start)==len(end)==len(a)
  runs=[]
  for p in a:
   if key(p,0) in end:continue
   seq=[p]
   while key(seq[-1],1) in start:
    seq.append(start[key(seq[-1],1)])
    assert len(seq)<=len(a)
   runs.append(seq)
  assert sum(map(len,runs))==len(a)
  ordinary=[p for r in runs if len(r)>=5 for p in r[1:-1]]
  picked.update(p['role'] for p in ordinary);chains+=len(runs)
  slots.append(dict(section=s['id'],source=len(allp),heads=sum(p['role'] in heads for p in allp),caps=sum(p['id'] in caps for p in allp),runs=len(runs),eligible=len(ordinary)))
 assert caps<=seen and len(seen)==6439 and tri==79908 and sum(picked.values())==3337
 return dict(base='54946666744e73fb7a04f08e4ecc4f8946621537',source='c904e5237d2bdf7475369a4d2f63e4f299c8aaa3604ed359727206854fd96513',asset=sha,metres=d['geoLengthM'],sourceCount=len(seen),sourceTriangles=tri,heads=sum(tot[k] for k in heads),caps=len(caps),eligible=sum(picked.values()),chains=chains,preserved=len(seen)-sum(picked.values()),bySection=slots,allRoles=tot,eligibleRoles=picked)
if __name__=='__main__':print(json.dumps(census(Path(sys.argv[1])),sort_keys=True,indent=2))
