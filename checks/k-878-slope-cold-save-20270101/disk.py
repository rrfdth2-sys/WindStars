"""Only in the closed, prior Linux Chromium test namespace. Emit fingerprints and horizontal positions, no save data."""
import json,hashlib
from pathlib import Path
def sha(b):return hashlib.sha256(b).hexdigest()
pref='windstars.mirror-perf.127k.windstars.u01-g-m02-unified-copy-v2.'
keys=[pref+'windstars.save.2',pref+'wind-stars-v1','windstars.u01-g-copy-v2.wayfinding.1']
def read(key,b):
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
def view(row):
 _,digest,obj=row
 pos=obj['position']
 assert obj['worldId']=='windstars'and obj['saveSchemaVersion']==2 and pos['region']=='windstars.base.site.meadow'
 # src/land.ts sites[0], src/world/world.ts locate & restore. Absolute Y is surface-checked during boot.
 return dict(primary=digest,xz=[pos['xyz'][0],115+pos['xyz'][2]],layer=pos['layer'],yaw=pos['yaw'],high=obj['prefs']['quality']==2 and not obj['prefs']['adaptive'],flow=obj['clock']['flow'],
   counts=[len(obj[k])for k in ('stars','visits','items','quests')])
def disk(root,expect=None):
 assert root.resolve()==root and root.is_dir()
 assert not any(root.glob('Singleton*'))
 db=root/'Default/Local Storage/leveldb'
 assert [p.name for p in db.glob('*.log')]==['000003.log']and not list(db.glob('*.ldb'))
 b=(db/'000003.log').read_bytes()
 assert sha(b[:9342])=='10c5d0c5e6d45307bb4821ce755f04ea59accad15ad7e318abab5b166c56cb86'
 start=9342 if expect is None else expect['bytes']
 assert len(b)>=start and (len(b)==start if expect is None else sha(b[:start])==expect['sha256'])
 rows=[read(k,b)for k in keys]
 base=next(q for q in reversed(rows[0])if q[0]<start)
 def detail(row):
  pos=row[2]['position']
  return dict(**view(row),changes=diff(base[2],row[2]),deltaRelativeY=pos['xyz'][1]-base[2]['position']['xyz'][1],deltaGameSeconds=((row[2]['clock']['hour']-base[2]['clock']['hour'])%24)*60)
 final=rows[0][-1]
 return dict(sha256=sha(b),bytes=len(b),prefixBytes=start,prefixSHA256=sha(b[:start]),keysSHA=[sha(k.encode())for k in keys],fingerprints=[q[-1][1]for q in rows],latest=detail(final),
  writes=[sum(q[0]>=start for q in records)for records in rows],appended=[detail(q)for q in rows[0]if q[0]>=start])
