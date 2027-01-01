"""Seal one chronological log without altering rows. Exclude profile paths and serialized saves."""
from pathlib import Path
import os,json,lzma,hashlib,re,sys
if not __debug__:raise SystemExit('enable assertions')
os.umask(0o077)
here=Path(__file__).resolve().parent
work=Path(sys.argv[1]).resolve()
def sha(x):return hashlib.sha256(x).hexdigest()
def scrub(x):
 assert x.endswith(b'\n')
 assert not re.search(rb'(/(?:workspace|Users|tmp|home)/|libfile_|https?://|file://|----BEGIN|"payload":|"worldId":|"position":|"prefs":|"clock":|"value":|[a-z0-9._+-]+@[a-z0-9-]+\.[a-z]+)',x)
def seal(k,b):
 f=here/k
 if f.exists():assert f.read_bytes()==b
 else:
  with f.open('xb')as out:out.write(b)
lease=(work/'lease.json').read_bytes();scrub(lease)
info=json.loads(lease)
assert info['exclusive']and info['attempts']==1 and info['started'] and 'exit'in info
assert info['build']==sha((here/'identity.json').read_bytes())and info['driver']==sha((here/'island.mjs').read_bytes())
raw=(work/'island.jsonl').read_bytes();scrub(raw)
records=[json.loads(r) for r in raw.splitlines()]
assert records[0]['tag']=='start'and all('tag'in q and 'ms'in q for q in records)
blob=lzma.compress(raw,preset=6)
assert lzma.decompress(blob)==raw and len(blob)<92000
seal('lease.json',lease);seal('island.jsonl.xz',blob)
print(json.dumps(dict(lease=sha(lease),bytes=len(raw),sha256=sha(raw),events=len(records),compressedBytes=len(blob),compressedSHA256=sha(blob),first=records[0]['ms'],last=records[-1]['ms']),indent=1))
