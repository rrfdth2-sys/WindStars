"""Freeze a cumulative portion of one real UI run at its last recorded hash."""
from pathlib import Path
import gzip,hashlib,json,re,sys,shutil
if not __debug__:raise RuntimeError('assertions required')
src,dst=map(lambda x:Path(x).resolve(),sys.argv[1:3])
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
def compact(base,parts,n):
 for i in range(0,len(parts),n):
  raw=check(b''.join(parts[i:i+n]))
  data=gzip.compress(raw,compresslevel=8,mtime=0)
  assert len(data)<501000
  (dst/(base+'-%03d.jsonl.gz'%(1+i//n))).write_bytes(data)
ev=lines('events')
callbacks=[json.loads(l) for l in ev]
assert callbacks and callbacks[0]['k']=='navigation'
end=callbacks[-1]
assert end['num']>0
fr=lines('frames')[:end['num']]
assert len(fr)==end['num'] and hashlib.sha256(b''.join(fr)).hexdigest()==end['hash']
compact('records',fr,850)
compact('touch',ev,650)
orders=lines('orders')
n=sum(e['k']=='batch' for e in callbacks)
assert [json.loads(s) for s in orders[:n]]==[e['actions'] for e in callbacks if e['k']=='batch']
emit('orders.jsonl',b''.join(orders[:n]))
emit('fixture.json',(src.parent/'fixture.json').read_bytes())
for name in ('station.mjs','touch.mjs','walk.mjs','stale.mjs','audit.py','seal.py'):
 emit(name,(here/name).read_bytes())
for e in callbacks:
 if e['k']=='driver':
  assert re.fullmatch('[a-z]+',e['id'])
  name=e['id']+'.mjs'
  data=(here/name).read_bytes()
  assert hashlib.sha256(data).hexdigest()==e['code']
  emit(name,data)
m=next(i for i in callbacks if i['k']=='meta')
info=dict(game='63de75b59f15aaf1cebbc80daa60313360e010ab',evidenceParent='18fb2ae629ff6ad5d2290439dd1d649812dd09e1',
 package='57ea5f16fb6283ec742c7835789a96ab4fd03ee663e4c52723421d16511c5ec4',manifest=m['manifest'],count=m['length'],launcher=m['boot'],
 engine=m['engine'],viewport=m['viewport'],entry=m['entry'],fresh=m['fresh'],
 sha256={name:hashlib.sha256((dst/name).read_bytes()).hexdigest() for name in sorted(f.name for f in dst.glob('*.mjs') if f.name not in ('probe.mjs','yard_probe.mjs','crestcontrols.mjs'))})
emit('source.json',(json.dumps(info,indent=2)+'\n').encode())
print('sealed',len(fr),'frame samples',len(ev),'events',n,'batches, doc',end['doc'],'n',end['n'],end['hash'])
