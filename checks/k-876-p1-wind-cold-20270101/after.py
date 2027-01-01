"""Read-only continuity check for the known test journal after exit. No browser or state mutation."""
if not __debug__:raise SystemExit('enable assertions')
from pathlib import Path
import sys,json,os,hashlib
seed,here,work=map(Path,sys.argv[1:])
assert seed.absolute()==seed.resolve()==Path('/tmp/drybank-p1-wind-island-20270101/game')
origin=json.loads((here/'origin.json').read_bytes())
sha=lambda b:hashlib.sha256(b).hexdigest()
assert sha((seed/'island.jsonl').read_bytes())==origin['oldTrace']
lease=json.loads((work/'lease.json').read_bytes())
assert lease['exit']==0 and lease['exclusive'] and lease['attempts']==1
events=[json.loads(x)for x in (work/'cold.jsonl').read_bytes().splitlines()]
assert events[-1]['closed'] and events[-1]['disconnected']
folder=seed/'.local/share/WindStars'
p=folder/origin['info']['profile']/'Profile'
db=p/'Default/Local Storage/leveldb'
assert db.resolve()==db.absolute() and os.listdir(folder)==[origin['info']['profile']]
assert all(not os.path.lexists(p/n)for n in ('SingletonLock','SingletonCookie','SingletonSocket'))
journal,=db.glob('*.log')
assert journal.is_file()and not journal.is_symlink()and journal.stat().st_size<64000
blob=journal.read_bytes()
prefix=b'_https://appassets.androidplatform.net\x00\x01windstars.mirror-perf.127k.windstars.u01-g-m02-unified-copy-v2.'
main=prefix+b'windstars.save.2'
mirror=prefix+b'wind-stars-v1'
assert journal.name=='000003.log' and len(blob)==5605
assert set(os.listdir(db))=={'000003.log','LOG','LOG.old','CURRENT','MANIFEST-000001','LOCK'}
assert (db/'LOG.old').stat().st_size==411 and (db/'LOG').stat().st_size==450
old=origin['singleLogBytes']
whole=sha(blob)
assert whole=='24cd7e7f1801a3b15bb7716be4b6502470b165c0c4b32acd143b069709471224'
# Old prefix includes the previous run's first, empty snapshot. Preserve that entire prefix:
# only the append after this authenticated byte boundary can be a new progress record.
assert sha(blob[:old])==origin['singleLogSHA']
assert blob[:old].count(main)==5 and blob[:old].count(mirror)==2
assert b'windstars.backup.' not in blob
blob=blob[old:]
assert blob.count(main)==2 and blob.count(mirror)==0
import re
matched=[]
compact=lambda v:json.dumps(v,ensure_ascii=False,separators=(',',':')).encode()
for m in re.finditer(re.escape(main),blob):
 i=m.end()
 assert blob[i]&128 and not blob[i+1]&128 and blob[i+2]==1
 n=(blob[i]&127)+128*blob[i+1]-1
 body=blob[i+3:i+3+n]
 v=json.loads(body)
 reward=sha(compact([v[k] for k in origin['rewardKeys']]))
 stable=sha(compact({k:w for k,w in v.items()if k not in ('clock','position')}))
 assert reward==origin['rewardSHA'] and stable==origin['stableSHA']
 assert v['position']['region']==origin['v2']['region'] and v['position']['layer']=='L+1'
 matched.append(sha(body))
writes=[q for q in events if q['tag']=='write']
assert all(q['key']=='v2' for q in writes)
assert matched==[q['sha256']for q in writes]
assert matched[-1]==[q['main']['sha256'] for q in events if q['tag']=='saved'][-1]
print(json.dumps(dict(priorBytes=old,priorDigest=origin['singleLogSHA'],prefixByteExact=True,afterBytes=old+len(blob),afterDigest=whole,
 appendBytes=len(blob),appendDigest=sha(blob),v2Append=matched,mirrorKeyAppend=blob.count(mirror),backupKeyFound=False,
 rewardDigest=origin['rewardSHA'],stableDigest=origin['stableSHA'],logStillSingle=True,noSingleton=True),indent=1))
