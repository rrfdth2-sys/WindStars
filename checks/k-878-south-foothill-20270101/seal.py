"""Seal each separate run, including the two incomplete preceding host checks. No state files."""
from packlib import *
import sys,lzma,difflib
root=Path(sys.argv[1]);here=Path(__file__).resolve().parent
def put(name,b):
 with (here/name).open('xb')as f:f.write(b)
def save(name,data,rows,meta):
 b=lzma.compress(data,format=lzma.FORMAT_XZ,preset=6)
 assert len(b)<90500 and lzma.decompress(b)==data
 put(name,b)
 meta.append(dict(name=name,rows=rows,decoded=sha(data),sha256=sha(b),bytes=len(b)))
def chunks(label,lines,meta):
 data=b''.join(lines)
 if len(lzma.compress(data))>89000:
  middle=len(lines)//2
  chunks(label+'a',lines[:middle],meta)
  chunks(label+'b',lines[middle:],meta)
 else:save(label+'.jsonl.xz',data,len(lines),meta)
archive=[];prior=None;allDrivers=[]
for n in (1,2,3):
 step=root/f'probe-{n}';full=(step/'run/cpu.jsonl').read_bytes()
 rows=full.splitlines(keepends=True)
 first=json.loads(rows[0]);last=json.loads(rows[-1])
 assert first['event']=='init'and first['empty']and first['pin']['driver']==h(step/'cpu.mjs')
 assert last['event']==('end'if n==3 else 'failure')
 assert all(v.rstrip().endswith(b'}')for v in rows)
 assert not re.search(rb'(/(?:workspace|home|Users|tmp)/|libfile_|[a-zA-Z0-9.-]+@|storageBook|"payload"|\.sqlite)',full)
 parts=[]
 chunks(f'run{n}',rows,parts)
 assert b''.join(lzma.decompress((here/p['name']).read_bytes())for p in parts)==full
 driver=(step/'cpu.mjs').read_text().splitlines(keepends=True)
 if prior is not None:
  diff=''.join(difflib.unified_diff(prior,driver,fromfile=f'run{n-1}/cpu.mjs',tofile=f'run{n}/cpu.mjs'))
  assert diff;allDrivers.append(diff)
 prior=driver
 archive.append(dict(run=n,final=last,lines=len(rows),bytes=len(full),sha256=sha(full),driver=first['pin']['driver'],parts=parts))
 assert h(step/'cpu.py')==h(root/'probe-3/cpu.py')
for name in ('cpu.py','cpu.mjs'):put(name,(step/name).read_bytes())
put('host-changes.diff',''.join(allDrivers).encode())
put('raw.json',text(archive))
print([(a['run'],a['lines'],a['final']['n'],len(a['parts']))for a in archive])
