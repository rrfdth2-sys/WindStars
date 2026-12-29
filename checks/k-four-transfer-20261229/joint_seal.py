"""Seal a separate, closed touch run. Do not merge its records into the original transfer."""
from pathlib import Path
import gzip,hashlib,json,re,sys,shutil
if not __debug__:raise RuntimeError('assertions required')
src,dst,controls=map(lambda x:Path(x).resolve(),sys.argv[1:4])
here=Path(__file__).resolve().parent
assert src!=dst and not (src/'Profile').exists()
dst.mkdir(exist_ok=True)
def lines(name):
 data=(src/(name+'.jsonl')).read_bytes()
 return data[:data.rfind(b'\n')+1].splitlines(keepends=True)
def check(b):
 text=b.decode('utf-8')
 if re.search(r'(/work[s]pace/|/hom[e]/|libf[i]le_[a-zA-Z0-9]|githu[b]_pat_|----[-]BEGIN [A-Z]|Beare[r] [A-Za-z0-9]|passwor[d]=|"payload"\s*:|"saveSchemaVersion"\s*:|"worldId"\s*:)',text):
  raise RuntimeError('redaction review required')
 return b
def emit(name,b):
 check(b); (dst/name).write_bytes(b)
def digest(b):return hashlib.sha256(b).hexdigest()
events=lines('events')
frames=lines('frames')
calls=[json.loads(b) for b in events]
orders=lines('orders')
assert calls[0]['k']=='navigation' and calls[-1]['k']=='closed' and calls[-1]['doc']==2
assert calls[-1]['num']==len(frames) and calls[-1]['hash']==digest(b''.join(frames))
assert [json.loads(b) for b in orders]==[e['actions'] for e in calls if e['k']=='batch']
assert calls[-2]['k']=='complete' and calls[-2]['imports']==1 and calls[-2]['pages']==[True,True]
assert {e['id'] for e in calls if e['k']=='driver'}=={'driving','crestcontrols'}
for e in calls:
 if e['k']=='driver':assert digest((controls/(e['id']+'.mjs')).read_bytes())==e['code']
for n in ['driving.mjs','crestcontrols.mjs']:assert (controls/n).read_bytes()==(here/n).read_bytes()
assert (src.parent/'fixture.json').read_bytes()==(here/'fixture.json').read_bytes()
assert digest((src.parent/'station.local.json').read_bytes())==json.loads((here/'fixture.json').read_bytes())['sha']
for n,rows in [('events',events),('frames',frames)]:
 raw=check(b''.join(rows))
 data=gzip.compress(raw,compresslevel=8,mtime=0)
 assert len(data)<501000
 (dst/('climb-'+n+'.jsonl.gz')).write_bytes(data)
emit('climb-orders.jsonl',b''.join(orders))
emit('climb-inputs.json',(json.dumps({f:digest((controls/f).read_bytes()) for f in ['touch.mjs','driving.mjs','crestcontrols.mjs']},indent=2)+'\n').encode())
for n in ['joint_seal.py','joint_check.py','start_together.py','crestcontrols.mjs']:
 emit(n,(here/n).read_bytes())
print('separate closed touch test',len(frames),'samples',len(events),'events',len(orders),'batches',calls[-1]['hash'])
