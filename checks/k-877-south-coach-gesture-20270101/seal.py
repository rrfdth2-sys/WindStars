"""Seal the one finished isolated session. Refuse to touch a still-running log, a reused output or a mismatched driver."""
import sys,json,lzma,hashlib,re
from pathlib import Path
if not __debug__:raise SystemExit('enable assertions')
here=Path(__file__).resolve().parent
run=Path(sys.argv[1]).resolve()
sha=lambda b:hashlib.sha256(b).hexdigest()
def write(name,data):
 with (here/name).open('xb')as f:f.write(data)
lease=(run/'lease.json').read_bytes()
l=json.loads(lease)
assert 'exit'in l and l['started']and l['exclusive']and l['attempts']==1
assert l['driver']==sha((here/'smoke.mjs').read_bytes())
raw=(run/'smoke.jsonl').read_bytes()
rows=[json.loads(k) for k in raw.splitlines()]
assert rows[0]['tag']=='boot'and rows[0]['web']==l['candidate']and raw.endswith(b'\n')
assert not re.search(rb'(/(?:home|workspace|Users)/|[a-zA-Z]:\\|/tmp/|password|authorization:|localStorage|sessionStorage|[.]json[?]|payload|libfile_)',raw+lease,re.I)
packed=lzma.compress(raw,preset=6)
assert lzma.decompress(packed)==raw
meta=dict(streamSHA256=sha(raw),unpackedBytes=len(raw),rows=len(rows),archiveSHA256=sha(packed),compressedBytes=len(packed),leaseSHA256=sha(lease))
write('touch.jsonl.xz',packed)
write('lease.json',lease)
write('stream.json',(json.dumps(meta,indent=1)+'\n').encode())
print(meta)
