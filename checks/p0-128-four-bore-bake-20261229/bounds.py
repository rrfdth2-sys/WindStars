"""Offline envelope diagnostic only. No game updates, rays or physics simulation."""
import hashlib,math,json,struct,sys
from pathlib import Path
assert __debug__
src=Path(sys.argv[1]).read_bytes()
root=Path(sys.argv[2])
pack=(root/'private.bore.json').read_bytes()
assert hashlib.sha256(src).hexdigest()=='33c3546382de0fc80de75d4b37e500555c8a88d14a4898dff21b6969fe6b0868'
assert hashlib.sha256(pack).hexdigest()=='83845db35ba53f1f2a84b6fb1586c8b085ac32d381c2ca75b13f24043cced4a9'
parts={p['id']:p for s in json.loads(src)['sections']for group in s['partGroups']for p in group}
def f(x):return struct.unpack('<f',struct.pack('<f',x))[0]
def shape(p):
 v=list(map(f,p['positions']))
 o=[sum(x/(len(v)//3)for x in v[j::3])for j in range(3)]
 return [f(f(x-o[i%3])+f(o[i%3]))for i,x in enumerate(v)]
def extent(v):
 dims=[max(v[i::3])-min(v[i::3])for i in range(3)]
 return {'boxVolumeM3':math.prod(dims),'boxLongestM':max(dims),'diagonalM':math.hypot(*dims)}
def aggregate(xs):
 return dict(count=len(xs),boxSumM3=sum(r['boxVolumeM3']for r in xs),
  longestM=max(r['boxLongestM']for r in xs),largestDiagonalM=max(r['diagonalM']for r in xs))
blobs=json.loads(pack)
census={}
for key in ['left','right','crown','all']:
 chosen=[b for b in blobs if key=='all'or '.'+key+'.'in b['id']]
 a=aggregate([extent(shape(parts[id]))for b in chosen for id in b['parts']])
 b=aggregate([extent(q['vertices'])for q in chosen])
 census[key]={'stock':a,'baked':b,'sumRatio':b['boxSumM3']/a['boxSumM3']}
with (root/'bounds.json').open('x')as fp:json.dump(census,fp,indent=1);fp.write('\n')
print(census['all'])
