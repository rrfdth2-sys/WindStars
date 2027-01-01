"""Validate only the known closed, isolated cef8e16 QA slot, read-only, once before cold boot."""
from pathlib import Path
import hashlib, json, lzma, math, os, sys
if not __debug__: raise SystemExit('enable assertions')
sha=lambda raw:hashlib.sha256(raw).hexdigest()
compact=lambda v:json.dumps(v,ensure_ascii=False,separators=(',',':')).encode()
seed,previous=map(Path, sys.argv[1:])
assert seed.absolute()==seed.resolve()==Path('/tmp/drybank-p1-wind-island-20270101/game')
manifest=(previous/'SHA256SUMS').read_bytes()
assert sha(manifest)=='339f15ff38afc24043fe3835e9066819360aa55f4f6dcc1f66beab870c68fc87'
for row in manifest.decode().splitlines():
 digest,name=row.split('  ')
 assert Path(name).name==name and sha((previous/name).read_bytes())==digest
raw=(seed/'island.jsonl').read_bytes()
assert raw==lzma.decompress((previous/'island.jsonl.xz').read_bytes())
prior=list(map(json.loads,raw.splitlines()))
lease=(seed/'lease.json').read_bytes()
assert lease==(previous/'lease.json').read_bytes() and json.loads(lease)['exit']==0
info=json.loads((previous/'identity.json').read_text())
start,opened,done,closed=prior[0],prior[1],prior[-2],prior[-1]
assert start['fresh'] and start['profile']==info['profile'] and start['web']==info['web']
assert opened['entry'] and opened['fresh'] and opened['profileOnly']
assert done['tag']=='complete' and done['revisit']
assert closed['tag']=='closed' and closed['closed'] and closed['disconnected'] and closed['expectedOnly']
assert not any(closed[x] for x in ('exportsMade','errors','navigations','filesChosen','downloads'))
saved=[e for e in prior if e['tag']=='saved'][-1]
frame=[e for e in prior if e['tag']=='frame'][-1]
assert frame['ground'] and saved['stage']=='revisit' and saved['n']==frame['n']==506
assert not saved['pre2'] and not saved['backup']
folder=seed/'.local/share/WindStars'
profile=folder/info['profile']/'Profile'
db=profile/'Default/Local Storage/leveldb'
assert db.resolve()==db.absolute() and os.listdir(folder)==[info['profile']]
assert all(not os.path.lexists(profile/name) for name in ('SingletonLock','SingletonCookie','SingletonSocket'))
assert set(os.listdir(db))=={'000003.log','LOG','CURRENT','MANIFEST-000001','LOCK'}
journal=db/'000003.log'
assert journal.is_file() and not journal.is_symlink() and journal.stat().st_size==4056
assert journal.stat().st_mtime_ns <= (seed/'island.jsonl').stat().st_mtime_ns
blob=journal.read_bytes()
assert sha(blob)=='77a2313a413f72684446cd633095b31513943a49eb06edecffce5ecb490af923'
prefix=b'_https://appassets.androidplatform.net\x00\x01windstars.mirror-perf.127k.windstars.u01-g-m02-unified-copy-v2.'
assert b'windstars.backup.' not in blob
# This fingerprint only describes the two last, unfragmented records in this single short test journal.
def match(name,key,occurrences,signature):
 k=prefix+key
 assert blob.count(k)==occurrences
 i=blob.rindex(k)+len(k)
 assert blob[i:i+len(signature)]==signature
 i+=len(signature)
 body=blob[i:i+saved[name]['len']]
 assert sha(body)==saved[name]['sha256']
 v=json.loads(body)
 assert compact(v)==body
 return v
v=match('main',b'windstars.save.2',5,b'\x99\x04\x01')
m=match('legacy',b'wind-stars-v1',2,b'\x1a\x01')
assert m=={'found':[29],'open':[0]}
assert v['visits']==saved['main']['visits']==['windstars.base.trail.wind']
assert v['stars']==saved['main']['stars']==['windstars.base.star.030']
assert v['unlocked']==saved['main']['open']==['windstars.base.site.meadow']
assert v['quests']==v['items']==[] and v['saveSchemaVersion']==2
loc=v['position']
assert loc['layer']=='L+1' and loc['region']==v['unlocked'][0] and loc['yaw']==0
xz=[loc['xyz'][0],loc['xyz'][2]+115]
distance=math.dist(xz,[frame['p'][0],frame['p'][2]])
assert distance<.15 and math.dist(xz,[-72,-86])<1.8
rewardKeys=['unlocked','visits','stars','quests','items']
def fingerprint(fields):return sha(compact(fields))
stable={k:w for k,w in v.items()if k not in ('clock','position')}
print(json.dumps(dict(previous='cef8e16630c57ab81fd26d35ee2c19ce06b09f66',
 manifest=sha(manifest),oldTrace=sha(raw),oldExit=sha(lease),wasFresh=True,wasClosed=True,wasDisconnected=True,
 oldVersion=opened['browser'],info=info,onlyExpectedFolder=True,noSingleton=True,noBackup=True,
 singleLogSHA=sha(blob),singleLogBytes=len(blob),sealedBeforeClose=True,
 previousN=frame['n'],lastAvatar=frame['p'],savedXZ=xz,xzError=distance,
 v2=saved['main'],mirror=saved['legacy'],rewardKeys=rewardKeys,rewardSHA=fingerprint([v[k]for k in rewardKeys]),
 fieldSHA={k:fingerprint(v[k])for k in rewardKeys},stableSHA=fingerprint(stable)),indent=1))
