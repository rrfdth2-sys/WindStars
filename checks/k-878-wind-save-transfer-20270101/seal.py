"""Offline fingerprints only for the two isolated, closed test profiles used by run.py."""
from pathlib import Path
import hashlib,json,lzma,os,re,sys
if not __debug__:raise SystemExit('checks required')
sha=lambda b:hashlib.sha256(b).hexdigest()
here=Path(__file__).resolve().parent
p=json.loads((here/'identity.json').read_bytes())
work,seed,src,prior=map(Path,sys.argv[1:])
assert work==Path('/tmp')/'ws-k-878-wind-save-transfer-20270101'/'probe'
assert seed==Path('/tmp/drybank-p1-wind-island-20270101/game')
lease=json.loads((work/'lease.json').read_bytes())
assert 'exit' in lease and lease['identity']==sha((here/'identity.json').read_bytes())
assert lease['driver']==sha((here/'transfer.mjs').read_bytes())
assert lease['attempts']==1 and lease['exclusive']
inspect=json.loads((prior/'origin.json').read_bytes())['info']['inspect']
same={}
for file in ('src/core/save.ts','src/core/u01-v2-copy.ts','src/main.ts'):
 same[file]=sha((src/file).read_bytes())
 assert same[file]==inspect[file]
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
  values.append(q)
 return values
def disk(home,name,old):
 d=home/'.local/share/WindStars'/name/'Profile'
 assert not any(d.glob('Singleton*')) and d==d.resolve()
 store=d/'Default/Local Storage/leveldb'
 f=store/'000003.log'
 assert not f.is_symlink()and f.is_file()and f.stat().st_size<64000
 assert list(store.glob('*.log'))==[f]and not list(store.glob('*.ldb'))
 b=f.read_bytes();base=7154 if old else 0
 if old:assert sha(b[:base])==p['oldDisk']
 data=dict(bytes=len(b),sha=sha(b),previousBytes=base,previousHash=sha(b[:base])if old else None)
 for label,key in zip(('main','mirror','backup','pre2'),('windstars.save.2','wind-stars-v1','windstars.backup.import','windstars.backup.pre2')):
  r=rows(b,key)
  data[label]=[v for v in r if v['offset']>=base]
  if r:data[label+'Last']=r[-1]
 return data
def out(file,b):
 assert not re.search(rb'libfile_|/(?:workspace|home|Users|tmp)/|WindStars-save-[0-9a-f]{32}|["]payload["]:|file_[0-9a-f]{24,}',b)
 with (here/file).open('xb') as f:f.write(b)
out('lease.json',(work/'lease.json').read_bytes())
report={'unchangedSourceFiles':same,'streams':{}}
for run in lease['sessions']:
 n=run['stage'];f=work/(n+'.jsonl')
 if not f.exists():continue
 b=f.read_bytes();stats=dict(bytes=len(b),sha=sha(b),records=len(b.splitlines()))
 for r in b.splitlines():json.loads(r)
 assert not re.search(rb'libfile_|/(?:workspace|home|Users|tmp)/|WindStars-save-[0-9a-f]{32}|["]payload["]:|file_[0-9a-f]{24,}',b)
 blob=lzma.compress(b)
 with (here/(n+'.jsonl.xz')).open('xb')as fp:fp.write(blob)
 stats['xz']=sha(blob);report['streams'][n]=stats
if lease['sessions'] and all(x.get('unlocked')for x in lease['sessions']):
 report['sender']=disk(seed,p['oldProfile'],True)
 if len(lease['sessions'])>1:report['receiver']=disk(work/'receiver',p['newProfile'],False)
 download=seed/'.local/share/WindStars'/p['oldProfile']/'Downloads/WindStars/Desktop-DryBank-P1'
 if download.exists():
  z,=download.glob('WindStars-save-*.json')
  assert z.is_file() and z==z.resolve()
  b=z.read_bytes();data=json.loads(b)
  assert data['kind']=='windstars-save' and sha(data['payload'].encode())==data['sha256']
  report['exported']={'sha':sha(b),'bytes':len(b),'nameSHA':sha(z.name.encode()),'mainSHA':data['sha256']}
out('sealed.json',(json.dumps(report,indent=1)+'\n').encode())
