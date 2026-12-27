"""Verify archived M02-65 steps and bound separation from the changed civil geometry.
This checks spatial overlap, not query ordering or a new through journey.
"""
from pathlib import Path
import math,json,sys,gzip,hashlib,collections
from census import census,roles,owners
assert __debug__
asset,old=map(Path,sys.argv[1:3])
sha=lambda data:hashlib.sha256(data).hexdigest()
census(asset)
# Bound every part of all 19 sections, including the retained ends.
# All band vertices are source vertices. The enclosing box contains all their
# triangles by convexity. Expand it to cover Float32 rebasing and rounding.
sp=[p['positions'] for s in json.loads(asset.read_bytes())['sections'] if s['id'] in owners for g in s['partGroups'] for p in g if p['role'] in roles]
lo=[min(min(v[i::3]) for v in sp)-.01 for i in range(3)]
hi=[max(max(v[i::3]) for v in sp)+.01 for i in range(3)]
def clearance(p):return math.hypot(*(max(0,lo[i]-x,x-hi[i]) for i,x in enumerate(p)))
m=json.loads((old/'run.json').read_bytes())
assert m['source']=='c904e5237d2bdf7475369a4d2f63e4f299c8aaa3604ed359727206854fd96513' and m['captured']==20897
raw=hashlib.sha256();n=0;mins={};count=collections.Counter()
def consider(tag,p):
 assert len(p)==3 and all(map(math.isfinite,p))
 count[tag]+=1
 mins[tag]=min(clearance(p),mins.get(tag,math.inf))
for name,size,length,packed,flat in m['chunks']:
 assert name==f'steps-{1+n:05d}.jsonl.gz'
 b=(old/name).read_bytes();assert len(b)==length and sha(b)==packed
 data=gzip.decompress(b);raw.update(data);assert sha(data)==flat and len(data.splitlines())==size
 for row in map(json.loads,data.splitlines()):
  n+=1
  assert row['n']==row['solves']==row['steps']==n and row['active']==106
  assert row['buffers']==[True,True] and row['vehicles']==5 and row['lifts']==2 and row['legacyCount']==8 and not row['fallback'] and not row['guardFallbacks']
  t=row['t'];consider('player',t['p'])
  q=t['l'] or {}
  if row['post']:
   pos=row['post']['body']
   consider('post',pos)
   if abs(q.get('dy',0))>1e-8:
    assert t['mounted']
    consider('loadedMovingLift',pos)
  elif t['call']:
   pos=[t['call']['position'][k] for k in 'xyz']
   consider('first',pos)
   if abs(q.get('dy',0))>1e-8:
    assert t['calling']
    consider('emptyMovingLift',pos)
assert raw.hexdigest()==m['projectionSha256']=='e196b29f8edb33c2845580926a45650e54bec18ab2270a36e7e3404ae2b7f206'
assert n==20897 and min(mins.values())>100 and count['emptyMovingLift']>0 and count['loadedMovingLift']>0
print(json.dumps(dict(archive='2412ce5cc15a064be2ea2cd1ca270ff5950f2c5b',scope='archived overlap only',digest=raw.hexdigest(),chunks=len(m['chunks']),ticks=n,counts=count,minimumSeparationM=mins),indent=2))
