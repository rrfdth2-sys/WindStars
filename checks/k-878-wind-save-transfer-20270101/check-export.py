"""Recheck the exact exported artifact after old Chromium has exited, without emitting a file path or a payload."""
import hashlib,json,sys
from pathlib import Path
if not __debug__:raise SystemExit('enable checks')
here=Path(__file__).resolve().parent
sha=lambda b:hashlib.sha256(b).hexdigest()
data=lambda f:json.loads(f.read_bytes())
p=data(here/'identity.json')
seed=Path(sys.argv[1])
assert seed.resolve()==seed==Path('/tmp/drybank-p1-wind-island-20270101/game')
root=seed/'.local/share/WindStars'/p['oldProfile']
assert root.resolve()==root and not any((root/'Profile').glob('Singleton*'))
origin=root/'Profile/Default/Local Storage/leveldb/000003.log'
assert origin.resolve()==origin and origin.stat().st_size<64000
log=origin.read_bytes()
assert sha(log[:7154])==p['oldDisk']
download=root/'Downloads/WindStars/Desktop-DryBank-P1'
f,=download.iterdir()
assert f.is_file() and f==f.resolve() and f.stat().st_size==719 and sha(f.name.encode())=='11ee480ce22c398887d51c9f75bcb3dc7ed193c2c0a42db8c1b08ad563aef0db'
b=f.read_bytes()
assert sha(b)=='9f85931eeaf3158256c0b6600146bd6648e75fdd8bec9944f13e937bc837a856'
e=json.loads(b)
assert set(e)=={'kind','sha256','payload'} and e['kind']=='windstars-save' and e['sha256']==sha(e['payload'].encode())
v=json.loads(e['payload'])
assert v['worldId']=='windstars'and v['saveSchemaVersion']==2
assert v['stars']==p['stars'] and v['visits']==p['visits'] and v['unlocked']==p['unlocked'] and not v['items']and not v['quests']
assert e['payload'].encode()in log[7154:] and v['position']['layer']=='L+1'
stable=json.dumps({k:w for k,w in v.items()if k not in ['clock','position']},ensure_ascii=False,separators=(',',':')).encode()
assert sha(stable)==p['stable']
assert [v['position']['xyz'][0],v['position']['xyz'][2]+115]==p['sourceXZ']
assert sha(log)=='80563ec114d9800a98fa52d7d6fbc9f7daba0f59f44f1387102f568dfb174878'
print(json.dumps(dict(oldLogSHA=sha(log),oldLogBytes=len(log),originalPrefix=sha(log[:7154]),oldUnlocked=True,exportSHA=sha(b),bytes=len(b),v2SHA=e['sha256'],v2Bytes=len(e['payload'].encode()),matchesOldJournal=True),indent=1))
