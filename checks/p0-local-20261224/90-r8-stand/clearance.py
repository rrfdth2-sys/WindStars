"""Rebuild the X bounds from the recorded grid crossing and deltas, then check f32 shape and instance consistency."""
from audit import D, read, f32
import struct,math
geo=read(D/'geometry.json');stand=read(D/'stand.json')
# 3610 is a seated-physics step. The next kinematic target and stream see the same input X.
start=f32(geo['events'][2]['xBoundaryDelta']-64)+64-sum(q['delta'][0] for q in stand if q['step']<=3610)
centres=[start];sweep=[];rays=[]
for t in stand[:-1]:
 x=centres[-1];centres.append(x+t['delta'][0])
 sweep.extend(x+q[0] for q in t['sweep'])
 rays.extend(x+t[k][0] for k in ('origin','standOrigin','benchOrigin'))
 # Recompute both surface and floor origins from all 25 independent offsets.
assert len(centres)==26 and len(sweep)==50
assert all(f32(x-64)==x-64 for x in centres)
assert len({x+t['standOrigin'][0] for x,t in zip(centres,stand[:-1])})==1
assert len({x+t['benchOrigin'][0] for x,t in zip(centres,stand[:-1])})==1
assert min(sweep)<min(rays)<=max(rays)<max(sweep)
floorX=start+stand[0]['standOrigin'][0]
end=f32(floorX-64)+64
assert min(sweep)<end-geo['capsule']['r']<end+geo['capsule']['r']<max(sweep)
def interval(x):
 assert f32(x)==x and x>0
 i=struct.unpack('I',struct.pack('f',x))[0]
 return [(x+struct.unpack('f',struct.pack('I',i+j))[0])/2 for j in (-1,1)]
def overlaps(a,b):return max(a[0],b[0])<=min(a[1],b[1])
terrain=[];proxies=[]
for side in ('added','gone'):
 for q in geo[side]:
  if q['type']=='Cylinder':
   tree=q['owners'][0].startswith('plants[')
   scale=[r/(.34 if tree else .8) for r in interval(q['r'])]
   root=interval(q['matrixRootY'])
   expectedHeight=[s*2.5 if tree else (1+.78*s)/2 for s in scale]
   expectedY=[y+.1+2.5*s if tree else y+.30*s+(.78*s-1)/2 for y,s in zip(root,scale,strict=True)]
   assert overlaps(expectedHeight,interval(q['h'])) and overlaps(expectedY,interval(q['relative'][1]))
   x=q['relative'][0];lo=x-q['r'];hi=x+q['r'];kind=proxies
  elif q['type']=='HeightField':
   x=q['relative'][0];lo=x-q['scale'][0]/2;hi=x+q['scale'][0]/2;kind=terrain
  else:
   lo,hi=q['extent'][0];kind=terrain
  assert hi<min(sweep) if side=='added' else lo>max(sweep)
  kind.append(max(lo-max(sweep),min(sweep)-hi))
assert len(terrain)==6 and len(proxies)==35
print('All 41 streamed pieces outside 25 swept X intervals. Relative X range:',min(sweep),max(sweep))
print('Smallest X gaps (m), terrain and blockers:',min(terrain),min(proxies))
print('Root height, cylinder half-height and centre consistent within f32 rounding intervals for 35 cylinders')
