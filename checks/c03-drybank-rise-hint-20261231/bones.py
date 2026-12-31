"""Compare unrounded local transforms from a separate bounded probe. Keep all local poses private."""
from pathlib import Path
import math,hashlib,sys,json
assert __debug__
def report(short,poses):
 def sha(b):return hashlib.sha256(b).hexdigest()
 groups=[];receipts={}
 for tag in 'AB':
  b=(poses/tag/'raw.jsonl').read_bytes()
  assert (short/tag/'raw.jsonl').read_bytes().startswith(b)
  rows=list(map(json.loads,b.splitlines()))
  assert rows[-1][1:3]==['returned-to-shallow',147]
  raw=(poses/tag/'full.jsonl').read_bytes()
  data=list(map(json.loads,raw.splitlines()))
  assert [r[0]for r in data]==[n for n in range(1,148)if n!=13]
  assert all(len(vals)==650 and all(map(math.isfinite,vals))for i,t,acc,vals in data)
  groups.append(data)
  receipts[tag]=dict(prefixMatch=True,prefixSha=sha(b),privateObservationSha=sha(raw),samples=len(data))
 def unit(q):
  length=math.hypot(*q)
  assert .98<length<1.02
  return [v/length for v in q]
 def angle(a,b):
  u,v=unit(a),unit(b)
  d=min(math.dist(u,v),math.dist(u,[-n for n in v]))
  return 4*math.asin(min(1,d/2))
 pairs=[];delta=[];carry=[];prev=None;changed=0
 for (i,t,x,a),(j,s,y,b)in zip(*groups,strict=True):
  assert i==j
  if prev and i!=14:delta.append(abs((t-prev[0])-(s-prev[1])))
  carry.append(abs(x-y));prev=t,s
  for n in range(0,650,10):
   left=a[n:n+10];right=b[n:n+10]
   changed+=int(left!=right)
   pairs.append((math.dist(left[:3],right[:3]),angle(left[3:7],right[3:7]),math.dist(left[7:],right[7:]),i,n//10))
 def extreme(n):
  r=max(pairs,key=lambda t:t[n]);return dict(value=r[n],step=r[3],bone=r[4])
 return dict(probe='Separate normal-boot prefix. No inference for later unrounded poses.',through=147,receipts=receipts,
   pairs=len(pairs),unequal=changed,translation=extreme(0),rotationRad=extreme(1),scale=extreme(2),
   maxRafIncrementDifferenceMs=max(delta),maxResidualAccumulatorDifferenceSeconds=max(carry))
if __name__=='__main__':print(json.dumps(report(*map(Path,sys.argv[1:])),indent=1))
