"""Lossless closing of passive P1 observations. Reads only the dedicated harness outputs."""
from pathlib import Path
import hashlib,json,lzma,re,sys
if not __debug__:raise SystemExit('assertions required')
here=Path(__file__).resolve().parent
work=Path(sys.argv[1]).resolve()
def sha(b):return hashlib.sha256(b).hexdigest()
def add(name,data):
 if (here/name).exists():assert (here/name).read_bytes()==data
 else:
  with (here/name).open('xb') as f:f.write(data)
lease=(work/'lease.json').read_bytes()
ticket=json.loads(lease)
assert ticket['exclusive'] and ticket['started']and ticket['attempts']==1 and 'exit' in ticket
assert ticket['driver']==sha((here/'high.mjs').read_bytes())
assert ticket['build']==sha((here/'identity.json').read_bytes())
raw=(work/'high.jsonl').read_bytes()
assert raw.endswith(b'\n')and not re.search(rb'(/(?:workspace|home|Users|tmp)/|libfile_|file://|https?://|-----BEGIN|[A-Za-z0-9_.-]+@[\w.-]+\.\w+|"payload":|\.save\.2|Profile/)',raw+lease)
rows=raw.splitlines(keepends=True)
assert all(isinstance(json.loads(row)['tag'],str)for row in rows)
blocks=[];buf=bytearray()
def write():
 name='stream-%03d.jsonl.xz'%(len(blocks)+1)
 b=bytes(buf);c=lzma.compress(b,preset=6)
 assert lzma.decompress(c)==b and len(c)<84000
 add(name,c)
 blocks.append(dict(file=name,length=len(b),rows=b.count(b'\n'),sha256=sha(b),compressedBytes=len(c),compressedSHA256=sha(c)))
 buf.clear()
for row in rows:
 if len(buf)+len(row)>720000:write()
 buf.extend(row)
if buf:write()
add('lease.json',lease)
m=dict(format='Verbatim UTF-8 JSONL in original event order. Concatenate uncompressed chunks.',bytes=len(raw),rows=len(rows),sha256=sha(raw),chunks=blocks)
add('stream.json',(json.dumps(m,indent=1)+'\n').encode())
print(len(rows),len(blocks),sha(raw))
