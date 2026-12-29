"""Freeze an append-only prefix or the full finished run. No path to a Profile is opened."""
from pathlib import Path
import sys,hashlib,gzip,json,re
if not __debug__:raise RuntimeError('assertions required')
here=Path(__file__).resolve().parent
work=Path(sys.argv[1]).resolve()
phase=sys.argv[2]
assert re.fullmatch('[a-z0-9-]{1,24}',phase)
def sha(data):return hashlib.sha256(data).hexdigest()
def bytesOf(q):return (json.dumps(q,indent=2,ensure_ascii=False)+'\n').encode()
def emit(f,b):
 p=here/f
 assert not p.exists() or p.read_bytes()==b
 if not p.exists():p.write_bytes(b)
def safe(data):
 assert not re.search(rb'/workspace/|/home/|libfile_|PRIVATE KEY|access_token=|WindStars-(save|previous)-[a-f0-9]{32}|"(payload|saveSchemaVersion)"\s*:',data,re.I)
def chunks(label,raw):
 previous=sorted(here.glob(label+'-*.jsonl.gz'))
 prefix=b''.join(gzip.decompress(p.read_bytes())for p in previous)
 assert raw.startswith(prefix)
 parts=raw[len(prefix):].splitlines(keepends=True)
 count=len(previous)
 while parts:
  count+=1;size=min(240,len(parts))
  while True:
   a=b''.join(parts[:size]);data=gzip.compress(a,compresslevel=8,mtime=0)
   if len(data)<63000 and len(a)<740000:break
   size//=2
   assert size>0
  emit('%s-%03d.jsonl.gz'%(label,count),data)
  parts=parts[size:]
 return dict(sha256=sha(raw),rows=raw.count(b'\n'),parts=count)
run=json.loads((work/'run.json').read_bytes())
assert run['archive']=='ed2b86095ea021384b1e75c39026a236bfa10046b04ba3f6b9865bde0ef1455b'
for k,v in run['driver'].items():
 assert Path(k).name==k and sha((here/k).read_bytes())==v
def rows(k):
 return [line for line in (work/k).read_bytes().splitlines(keepends=True)if line.endswith(b'\n')]
events=rows('events.jsonl')
ev=list(map(json.loads,events))
n=ev[-1]['num']
frames=rows('frames.jsonl')[:n]
assert len(frames)==n and n
evraw=b''.join(events);fraw=b''.join(frames)
orders=b''.join(rows('orders.jsonl')[:sum(q['k']=='batch' for q in ev)])
assert list(map(json.loads,orders.splitlines()))==[e['actions']for e in ev if e['k']=='batch']
assert sha(fraw)==ev[-1]['hash']
for d in [evraw,fraw,orders]:safe(d)
if 'raw'in run:
 assert {k:sha(b) for k,b in [('frames.jsonl',fraw),('events.jsonl',evraw),('orders.jsonl',orders)]}==run['raw']
assert not (here/('record-'+phase+'.json')).exists()
record=dict(phase=phase,run=run,frames=chunks('frames',fraw),events=chunks('events',evraw),orders=chunks('orders',orders))
emit('record-'+phase+'.json',bytesOf(record))
print(json.dumps({k:v for k,v in record.items()if k!='run'}))
