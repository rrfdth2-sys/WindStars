"""Cross-check every occupied, pre-draw observation against the matching
post-draw cuboid. Reject changes to standing, exit or other observations."""
from pathlib import Path
import json,math,sys,collections
from verify import sha
assert __debug__
def source(d):
 for p in sorted(d.glob('steps-*.local.jsonl')):
  with p.open('rb')as f:
   for line in f:yield json.loads(line)
def roof(event,p,foot):
 # A vertical ray at the rider's real x/z should meet the local +Y face
 # of the 2.40 x .72 x 1.30 shell. Rotate (0,1,0) into world coordinates.
 x,y,z,w=event['rot']
 nx,ny,nz=2*(x*y-z*w),1-2*(x*x+z*z),2*(y*z+x*w)
 assert ny>.98 and foot[2:]==[None,1]
 a,b,c=event['body']
 depth=.36
 h=b+(depth-nx*(p[0]-a)-nz*(p[2]-c))/ny
 # Bound the in-plane offset by the shorter half-width.
 offset=math.dist(event['body'],[p[0],h,p[2]])
 assert offset<.65 and abs(h-foot[0])<1e-5 and abs(ny-foot[1])<1e-6
 return [abs(h-foot[0]),abs(ny-foot[1]),offset]
def run(dest,a,b):
 files=[(d/'post.local.jsonl').read_bytes()for d in (a,b)]
 assert files[0]==files[1]
 post={p['n']:p for p in map(json.loads,files[0].splitlines())}
 assert len(post)==10528 and all(p['live']for p in post.values())
 count=live=movement=0;peak=0.;first=None;old=None;diffs=collections.Counter()
 height=normal=0.;changed=collections.Counter();checks=[];edges=[];last=None;pending=None
 for i,(r,q)in enumerate(zip(source(a),source(b),strict=True),1):
  assert i==q['n']==r['n']
  count+=1
  for v in (r,q):del v['time'],v['fullIndexes']
  if pending:
   # Baseline reaches this very same shell and sensed occupancy at the
   # next pre-draw read. Reject any change to actuator or authorization.
   assert r['tide']['z']==pending[0] and r['tide']['call']['position']==pending[1]
   pending=None
  if r['tide']['mounted'] and i in post:
   l,h=r['tide']['z'],q['tide']['z']
   if l!=h:
    assert last and last==l and i in (20045,20448)
    assert q['tide']['phase']=='ride' and post[i]['segment']=='reverse-to-switch'
    assert q['tide']['train'][1]<-1 and not q['enabled']
    for state,entering in [(l,i==20448),(h,i==20045)]:
     assert state==dict(selected='west',pending=None,authorized=True,stage='dock',denied=0,
       real=dict(moving=False,locked='west',seated='west',occupied=entering,proved=True))
    edges.append(dict(n=i,baseline=l['real']['occupied'],candidate=h['real']['occupied'],
       s=q['tide']['train'][0],v=q['tide']['train'][1],westLockedAndProved=True))
    pending=(h,q['tide']['call']['position'])
    r['tide']['z']=h
   last=h
   assert q['tide']['mounted'] and old
   def pos(v):
    p=v['tide']['call'].pop('position');return [p[k]for k in 'xyz']
   before,after=pos(r),pos(q)
   assert before==old and after==post[i]['body'],(i,before,old,after,post[i]['body'])
   live+=1
   if before!=after:
    movement+=1
    if first is None:first=i
    peak=max(peak,math.dist(before,after))
    diffs[post[i]['segment']]+=1
   if r['tide']['foot']!=q['tide']['foot']:
    assert i-1 in post and before!=after
    for step,row in ((i-1,r),(i,q)):
     t=row['tide']
     assert not row['enabled'] and not t['capsule'] and t['busy'] and t['phase']=='ride'
     checks.append(roof(post[step],t['p'],t['foot']))
    f,g=[v['tide'].pop('foot')for v in (r,q)]
    height=max(height,abs(f[0]-g[0]));normal=max(normal,abs(f[1]-g[1]))
    changed[post[i]['segment']]+=1
  assert r==q,(i,[k for k in r if r[k]!=q[k]])
  old=post[i]['body']if i in post else list(r['tide']['call']['position'].values())if r['tide']['call']else None
 assert not pending and [e["n"]for e in edges]==[20045,20448]
 assert count==20897 and movement>9000 and .019<peak<.021
 assert 0<height<.021 and 0<normal<.001
 out=dict(rows=count,post=len(post),postHash=sha(files[0]),pairedMounted=live,changes=movement,bySegment=diffs,
   first=first,maxM=peak,originalReadsPrevious=live,candidateReadsCurrent=live,otherDifferences=0,preDrawWestEdges=edges,
   occupiedProbe=dict(steps=sum(changed.values()),segments=changed,heightChangeMaxM=height,normalYChangeMax=normal,
    rayChecks=len(checks),maxPlaneResidualM=max(v[0]for v in checks),maxNormalResidual=max(v[1]for v in checks),
    maxDistanceToCenterM=max(v[2]for v in checks)))
 print(out)
 dest.write_text(json.dumps(out,indent=1)+'\n')
if __name__=='__main__':run(*map(Path,sys.argv[1:]))
