"""Read-only comparison of the one synthetic test namespace. Never export the values."""
import json,sys,hashlib
from pathlib import Path
if not __debug__:raise SystemExit('assertions required')
db=Path(sys.argv[1]).resolve()
assert db==Path('/tmp')/'ws-k-878-seated-return-20270101'/'web'/'.local/share/WindStars/R8-63-127K-South-Foothill-20270101/Profile/Default/Local Storage/leveldb'
assert not any(db.parents[2].glob('Singleton*'))
def sha(b):return hashlib.sha256(b).hexdigest()
b=(db/'000003.log').read_bytes()
assert len(b)==9342 and sha(b[:6525])=='bb04f6935b6adac4c80ab55649de432b322fcdf15948cc48e83266eab218d87b'
pref='windstars.mirror-perf.127k.windstars.u01-g-m02-unified-copy-v2.'
keys=[pref+'windstars.save.2',pref+'wind-stars-v1','windstars.u01-g-copy-v2.wayfinding.1']
def read(key):
 k=b'_https://appassets.androidplatform.net\0\1'+key.encode()
 records=[]
 i=0
 while (j:=b.find(k,i))!=-1:
  i=j+len(k)
  n=b[i];i+=1
  if n>127:
   assert b[i]<128;n=n%128+b[i]*128;i+=1
  assert b[i]==1
  raw=b[i+1:i+n];assert len(raw)==n-1
  records.append((j,[n-1,sha(raw)],json.loads(raw)))
  i+=n
 return records
def diff(a,d,field=''):
 if type(a)==type(d)==dict and set(a)==set(d):
  return [item for k in sorted(a)for item in diff(a[k],d[k],(field+'.'if field else '')+k)]
 return []if a==d else [field]
rows=[read(k)for k in keys]
before=[next(q for q in reversed(r) if q[0]<6525)for r in rows]
added=[q for q in rows[0] if q[0]>=6525]
assert sha(b)=='10c5d0c5e6d45307bb4821ce755f04ea59accad15ad7e318abab5b166c56cb86'
assert len(added)==4 and [len(r)for r in rows[1:]]==[1,1]
meta=[dict(bytesAndSHA=q[1],changesFromOriginal=diff(before[0][2],q[2]),layer=q[2]['position']['layer'],relativePositionDelta=[y-x for x,y in zip(before[0][2]['position']['xyz'],q[2]['position']['xyz'])])for q in added]
assert [v['changesFromOriginal']for v in meta]==[['clock.hour','position.xyz']]*3+[['clock.hour','position.layer','position.xyz']]
assert [q[1]for q in before[1:]]==[r[-1][1]for r in rows[1:]]
print(json.dumps(dict(scope='isolated natural QA station save, pre-certified prefix and closed file only, field-name differences and deltas, no save payload',beforeSHA=sha(b[:6525]),afterSHA=sha(b),bytes=[6525,len(b)],keysSHA=[sha(k.encode())for k in keys],before=[v[1]for v in before],after=[r[-1][1]for r in rows],writes=[sum(q[0]>=6525 for q in r)for r in rows],primary=meta),indent=1))
