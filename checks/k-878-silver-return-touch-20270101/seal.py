"""Archive the sole isolated run byte-for-byte, excluding the profile and local paths."""
import sys,json,lzma,hashlib,re
from pathlib import Path
if not __debug__:raise SystemExit('enable assertions')
here=Path(__file__).resolve().parent
path=Path(sys.argv[1]).resolve()
sha=lambda b:hashlib.sha256(b).hexdigest()
def write(name,data):
 with (here/name).open('xb')as f:f.write(data)
lease=(path/'lease.json').read_bytes()
l=json.loads(lease)
assert 'exit'in l and l['started']and l['exclusive']and l['attempts']==1
assert l['driver']==sha((here/'smoke.mjs').read_bytes())and l['restoredPath']and not l['lockedAfter']and l['sameInodeBefore']and l['sameOrigin']
raw=(path/'receipt.json').read_bytes()
assert raw.endswith(b'\n') and not (path/'receipt.json.part').exists()
p=json.loads(raw)
assert p['web']==l['candidate']and p['driver']==l['driver']and p['boot']==l['launcher']
assert not re.search(rb'(/(?:home|workspace|Users)/|[a-zA-Z]:\\|/tmp/|password|authorization:|localStorage|sessionStorage|[.]json[?]|payload|libfile_)',raw+lease,re.I)
parts=[]
def pack(b):
 packed=lzma.compress(b,preset=6)
 if len(packed)>68600:
  m=len(b)//2
  pack(b[:m]);pack(b[m:]);return
 assert lzma.decompress(packed)==b
 name='receipt-%02d.xz'%(len(parts)+1)
 write(name,packed)
 parts.append(dict(file=name,bytes=len(packed),sha256=sha(packed)))
pack(raw)
m=dict(bytes=len(raw),sha256=sha(raw),leaseSHA256=sha(lease),samples=len(p['frames']),contacts=len(p['touch']),events=len(p['events']),parts=parts)
write('lease.json',lease)
write('stream.json',(json.dumps(m,indent=1)+'\n').encode())
print(m)
