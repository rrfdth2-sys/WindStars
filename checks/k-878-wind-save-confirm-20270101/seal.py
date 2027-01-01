"""Seal only test receipts and hashes, after browser exit. No save payloads or browser archive."""
from pathlib import Path
import hashlib,json,lzma,sys,re,subprocess
if not __debug__:raise SystemExit('checks required')
sha=lambda b:hashlib.sha256(b).hexdigest()
here=Path(__file__).resolve().parent
work,prior,seed,base=map(Path,sys.argv[1:])
assert work==Path('/tmp')/'ws-k-878-wind-save-confirm-20270101'/'accept'
assert prior==Path('/tmp')/'ws-k-878-wind-save-transfer-20270101'/'probe'
assert work.resolve()==work and prior.resolve()==prior
lease=json.loads((work/'lease.json').read_bytes())
assert 'exit'in lease and lease['driver']==sha((here/'confirm.mjs').read_bytes())and lease['check']==sha((here/'run.py').read_bytes())
assert lease['manifest']==sha((base/'SHA256SUMS').read_bytes())=='4ea27df7679bdd345947c740f588b19715b4466e3d3302844a3b59673f7af89b'
assert subprocess.check_output([sys.executable,'-B',base/'check-export.py',seed])==(base/'exported.json').read_bytes()
p=json.loads((base/'identity.json').read_bytes())
old=json.loads((base/'sealed.json').read_bytes())
assert lease['oldExport']==old['exported']
def rows(b,key):
 prefix=b'_https://appassets.androidplatform.net\0\1windstars.mirror-perf.127k.windstars.u01-g-m02-unified-copy-v2.'
 values=[]
 for m in re.finditer(re.escape(prefix+key.encode()),b):
  i=m.end();n=b[i];i+=1
  if n>=128:
   assert b[i]<128;n=n%128+b[i]*128;i+=1
  assert b[i]==1 and n>1
  payload=b[i+1:i+n]
  assert len(payload)==n-1
  v=json.loads(payload)
  q=dict(offset=m.start(),sha=sha(payload),bytes=len(payload))
  if key=='wind-stars-v1':
   q.update(found=v['found'],opened=v['open'])
  else:
   q.update(visitCount=len(v['visits']),starCount=len(v['stars']),quests=len(v['quests']),items=len(v['items']),hour=v['clock']['hour'])
   if v['position']and v['position']['region']=='windstars.base.site.meadow':
    a=v['position']['xyz'];q.update(layer=v['position']['layer'],xz=[a[0],a[2]+115],heightLocal=a[1])
   q.update(stars=v['stars'],visits=v['visits'],unlocked=v['unlocked'],prefsSHA=sha(json.dumps(v['prefs'],separators=(',',':')).encode()),layer=v['position']['layer'] if v['position']else None)
  values.append(q)
 return values
def disk():
 d=prior/'receiver/.local/share/WindStars'/p['newProfile']/'Profile'
 assert not any(d.glob('Singleton*'))and d.resolve()==d
 db=d/'Default/Local Storage/leveldb'
 j=db/'000003.log'
 assert list(db.glob('*.log'))==[j]and not list(db.glob('*.ldb'))and j.resolve()==j and j.stat().st_size<64000
 blob=j.read_bytes()
 checkpoints=[lease['receiverBefore']]+[r['final']for r in lease['processes']if 'final'in r]
 assert all(sha(blob[:f['bytes']])==f['sha']for f in checkpoints)
 result=dict(checkpoints=checkpoints,finalBytes=len(blob),finalSHA=sha(blob))
 for label,key in zip(('main','mirror','backup','pre2'),('windstars.save.2','wind-stars-v1','windstars.backup.import','windstars.backup.pre2')):
  result[label]=rows(blob,key)
 return result
def check(b):
 assert not re.search(rb'libfile_|/(?:workspace|home|Users|tmp)/|WindStars-save-[0-9a-f]{32}|["]payload["]:|file_[0-9a-f]{24,}',b)
pending={'lease.json':(work/'lease.json').read_bytes()}
check(pending['lease.json'])
report={'originalExportVerifiedAgain':True,'streams':{}}
for run in lease['processes']:
 n=run['stage'];f=work/(n+'.jsonl')
 if not f.exists():continue
 b=f.read_bytes();check(b)
 stats=dict(bytes=len(b),sha=sha(b),records=len(b.splitlines()))
 for r in b.splitlines():json.loads(r)
 blob=lzma.compress(b)
 pending[n+'.jsonl.xz']=blob
 stats['xz']=sha(blob);report['streams'][n]=stats
if lease['processes']and all(x.get('unlocked')for x in lease['processes']):
 report['disk']=disk()
pending['sealed.json']=(json.dumps(report,indent=1)+'\n').encode()
check(pending['sealed.json'])
for name,b in pending.items():
 with (here/name).open('xb')as f:f.write(b)
