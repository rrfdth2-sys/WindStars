"""Post-test integrity checks on the same anonymous temporary fixture. Publish the digests, never a file, path, or player profile."""
from pathlib import Path
import os,hashlib,json
if not __debug__:raise SystemExit('enable assertions')
def digest(b):return hashlib.sha256(b).hexdigest()
def sha(p):return digest(p.read_bytes())
def load(p):return json.loads(p.read_bytes())
def lines(p):return [json.loads(x)for x in p.read_bytes().splitlines()]
def compact(x):return json.dumps(x,ensure_ascii=False,separators=(',',':')).encode()
def area(p):assert p.is_dir()and not p.is_symlink()and p.resolve()==p and p.stat().st_uid==os.getuid()
def regular(p):assert p.is_file()and not p.is_symlink()and p.resolve()==p and p.stat().st_uid==os.getuid()
def fingerprint(root):
 area(root)
 row=[]
 for p in sorted(root.iterdir()):
  regular(p)
  st=p.stat()
  row.append([p.name,st.st_ino,st.st_mtime_ns,st.st_size,sha(p)])
 return digest(compact(row))
base=Path('/tmp')/'ws-877-journal-desktop-20270101'
work=base/'bridge'
profile=Path('/tmp')/'ws-877-eco-journal-20270101'/'web/.local/share/WindStars/R8-63-127K-Eco-Journal-20270101/Profile'
def verify():
 proc=load(work/'processes.json')
 assert proc['closedAll']and proc['afterColdClose']==proc['afterSourceClose']
 for app in [profile,work/'blank/Profile']:
  area(app)
  assert not os.path.lexists(app/'SingletonLock')
 assert fingerprint(profile/'Default/Local Storage/leveldb')==proc['afterColdClose']['sourceBucket']
 roots=[work/(k+'-download')/'Downloads/WindStars/Desktop-DryBank-P1'for k in ['source','target']]
 assert fingerprint(roots[0])==proc['afterColdClose']['output']
 out=[]
 for root,n in zip(roots,[1,2]):
  area(root)
  q=sorted(root.iterdir())
  assert len(q)==n
  for f in q:regular(f)
  out.extend(q)
 assert len({(p.stat().st_dev,p.stat().st_ino)for p in out})==3 and len({p.name for p in out})==3
 first,prev,second=out
 assert all(p.name.startswith('WindStars-save-')for p in (first,second))
 assert prev.name.startswith('WindStars-previous-')
 assert first.read_bytes()==second.read_bytes()
 for p in out:
  value=load(p)
  assert p.read_bytes()==compact(value)and value['kind']=='windstars-save'
  assert digest(value['payload'].encode())==value['sha256']
 a,b,c=[load(p)for p in out]
 assert a==c
 assert a['sha256']==load(work/'source-check.json')['oldReceipt']
 assert b['sha256']==next(x for x in lines(work/'restore.jsonl')if x['tag']=='state'and x['which']=='before-confirm')['main']['sha']
 assert proc['afterColdClose']['file']==sha(first)
 assert load(base/'corrected/cpu.json')['identicalFile']==sha(second)
 print(json.dumps(dict(profilesClosed=True,sourceBucketUnchanged=True,sourceExportUnchanged=True,
  distinctOutputFiles=3,compareBytes=True,first=sha(first),second=sha(second),previous=sha(prev),
  mainLength=len(a['payload'].encode()),backupLength=len(b['payload'].encode()),fields=len(json.loads(a['payload'])),allCanonical=True),indent=1))
if __name__=='__main__':verify()
