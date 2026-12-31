"""Allowlist and seal the previously missing 39-button CPU session only."""
import sys,hashlib,json
from pathlib import Path
assert __debug__
home=Path(__file__).resolve().parent
prev=home.parent/'k-876-regions-20261231'
assert hashlib.sha256((prev/'collect.py').read_bytes()).hexdigest()=='6852fa000345d968501b8dcf2c08c20beb002bd15b1af62a24699f9d4fc0fae1'
sys.path.insert(0,str(prev))
from collect import dump,put,load,sha,seal
src=Path(sys.argv[1]).resolve()
log=src.with_suffix('.log').read_bytes()
d=home/'run'
assert b'PREPARED 34267cc8' in log and b'RECHECKED 34267cc8'in log
assert not (src/'actions.jsonl').read_bytes()
assert (src/'catalog.json').read_bytes()==(prev/'candidate/catalog.json').read_bytes()
assert load(src/'identity.json')['prep']==sha((home/'extra39.py').read_bytes())
assert load(src/'end.json')['count']==41
d.mkdir(exist_ok=True)
for k in ['start','end','catalog','identity']:
 f=src/(k+'.json')
 load(f)
 put(d/f.name,f.read_bytes())
streams={k:seal(d,k,(src/(s+'.jsonl')).read_bytes())for k,s in [('frames','steps'),('touch','gestures'),('changes','changes'),('events','visits')]}
assert streams['frames']['sha256']==load(src/'end.json')['hash']
dump(d/'streams.json',dict(streams=streams,prePostVerified=True,rawLogHash=sha(log),newProfile=True,realWeb=False))
print('Sealed',[(k,v['rows'])for k,v in streams.items()])
