"""Save only the anonymous CPU event stream, in separately verifiable XZ parts."""
from pathlib import Path
import json,lzma,hashlib,sys,re
if not __debug__:raise SystemExit('enable assertions')
here=Path(__file__).resolve().parent
data=Path(sys.argv[1]).read_bytes()
digest=lambda b:hashlib.sha256(b).hexdigest()
assert digest(data)=='b96302e6f31287e81af53a8e3c12999e4fe31ae6bb39d26745f15ce4646f7c46'
assert not re.search(rb'/(?:tmp|workspace|home|Users)/|\.sqlite|profile|libfile_|\.local/|payload|localStorage|sessionStorage|password|authorization:',data,re.I)
def emit(name,b):
 with (here/name).open('xb')as f:f.write(b)
parts=[];rows=data.splitlines(keepends=True)
def section(rows):
 b=b''.join(rows)
 encoded=lzma.compress(b,preset=4)
 if len(encoded)>70500:
  k=len(rows)//2;assert k
  section(rows[:k]);section(rows[k:])
  return
 assert lzma.decompress(encoded)==b
 name=f'cpu-{len(parts)+1:02}.jsonl.xz'
 parts.append(dict(name=name,sha256=digest(encoded),size=len(encoded),lines=len(rows),raw=digest(b),
    start=json.loads(rows[0])['n'],last=json.loads(rows[-1])['n']))
 emit(name,encoded)
assert rows[-1].endswith(b'\n')and json.loads(rows[-1])['event']=='end'
for k in range(0,len(rows),1980):section(rows[k:k+1980])
report=dict(raw=digest(data),bytes=len(data),lines=len(rows),parts=parts)
emit('native-stream.json',(json.dumps(report,indent=1)+'\n').encode())
print(report['raw'],report['lines'],len(parts))
