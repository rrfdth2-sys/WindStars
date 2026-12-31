"""Read private per-step bone locals, write only paired error statistics and digests."""
import json,hashlib,math,sys
from pathlib import Path
assert __debug__
d=Path(sys.argv[1]);h=lambda b:hashlib.sha256(b).hexdigest()
logs={};poses={};sig={}
for a in 'AC':
 p=d/('pose-clear-'+a);m=json.loads((p/'native.json').read_bytes())
 b=(p/'raw.jsonl').read_bytes()
 assert m['fixed']==m['frames']==678 and m['hash']==h(b)=='19a79636d9fff597563886c03cc009f0d282721c84eb3ba98ac14d98d1fd858f'
 raw=(p/'local-poses.jsonl').read_bytes().splitlines()
 assert h(b''.join(raw))==m['poseDigest']
 poses[a]=list(map(json.loads,raw));sig[a]=m['poseDigest']
 assert len(raw)==678 and all(len(z)==650 and all(math.isfinite(t)for t in z) for z in poses[a])
 logs[a]=m['hash']
def angle(left,right):
 u,v=math.hypot(*left),math.hypot(*right)
 assert u>.9 and v>.9
 a=[x/u for x in left];b=[x/v for x in right]
 return 4*math.asin(min(1,min(math.dist(a,b),math.dist(a,[-t for t in b]))/2))
rows=[]
for i,(a,b)in enumerate(zip(poses['A'],poses['C'],strict=True),1):
 def mx(fn):
  value,idx=max((fn(a[n:n+10],b[n:n+10]),n//10)for n in range(0,650,10))
  return [value,i,idx]
 rows.append([mx(lambda u,v:math.dist(u[:3],v[:3])),mx(lambda u,v:angle(u[3:7],v[3:7])),mx(lambda u,v:math.dist(u[7:],v[7:]))])
print(json.dumps(dict(clearEventsAndStates=logs,poseDigest=sig,paired=678*65,units='[error, fixed step (1-based), bone index (0-based)]. Local transforms only. Quaternion sign invariant.',maxTranslation=max(r[0]for r in rows),maxRadians=max(r[1]for r in rows),maxScale=max(r[2]for r in rows),source='one separate repeat per arm, same clocks as host, not the earlier pair'),indent=1))
