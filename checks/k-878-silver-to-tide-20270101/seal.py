"""Lossless split JSONL. Only the test harness output is eligible."""
import json,sys,lzma,hashlib,os,re
from pathlib import Path
from itertools import groupby
assert __debug__
os.umask(0o077)
here=Path(__file__).resolve().parent
src=Path(sys.argv[1])
check=lambda v:hashlib.sha256(v).hexdigest()
pin=json.loads((src/'pin.json').read_bytes())
assert pin['driver']==check((here/'trip.mjs').read_bytes()) and pin['commands']==check((here/'route.txt').read_bytes())
assert pin['driver']=='18bbbf8b0f574a3ec23b7059e0c3445360c575896817467e2daef0c4c6b6c952'
assert pin['commands']=='8ccd31cf047fe45e9249b1e55ad11e0e84528777448d4946f14a82cdf2e4780e'
assert pin['web']=='4599d12e3a3eeb3afeca38e49fab5e29e6da3d33bab5d6d58dc8f2110919608f'
def write(p,data):
 dest=here/p
 if dest.exists():assert dest.read_bytes()==data
 else:
  with dest.open('xb')as out:out.write(data)
def section(kind,prefix,lines):
 raw=b''.join(lines);blob=lzma.compress(raw,preset=4)
 if len(blob)>69700:
  i=len(lines)//2;assert i
  return section(kind,prefix+'0',lines[:i])+section(kind,prefix+'1',lines[i:])
 name=f'{kind}-{prefix}.jsonl.xz'
 write(name,blob)
 return [dict(file=name,rows=len(lines),lo=json.loads(lines[0])['n'],hi=json.loads(lines[-1])['n'],rawSHA=check(raw),size=len(raw),sha=check(blob),bytes=len(blob))]
# One physical ledger, one UI ledger, one input ledger. Never append a separate run.
def get(kind):return (src/(kind+'.jsonl')).read_bytes().splitlines(keepends=True)
inputs=get('trip')
assert json.loads(inputs[0])['event']=='new'
polled=[json.loads(b)for b in inputs if b.endswith(b'\n')]
isFinal=len(sys.argv)==2
end=polled[-1]
if isFinal:
 assert end['event']=='closed' and end['n']==end['stepCount']
 stop=end['n']
else:
 stop=int(sys.argv[2]);assert stop%3000==0 and stop>0 and stop<(json.loads(get('frames')[-2])['n'])
result={}
for kind in ['physics','frames','trip']:
 lines=get(kind)
 if not isFinal:
  if kind=='trip':continue
  lines=[b for b in lines if b.endswith(b'\n') and json.loads(b)['n']<=stop]
 assert all(b.endswith(b'\n')for b in lines)
 if kind=='physics': assert [json.loads(b)['n'] for b in lines]==list(range(1,stop+1))
 if kind=='frames':assert [json.loads(b)['n'] for b in lines]==[i+(i>36) for i in range(6,stop+1,6) if i+(i>36)<=stop]
 raw=b''.join(lines)
 assert not re.search(rb'/(?:tmp|workspace|home|Users)/|\.sqlite|libfile_|\.local/|payload|localStorage|sessionStorage|password|authorization:',raw,re.I)
 if isFinal and kind!='trip':
  assert check(raw)==end['steps' if kind=='physics' else 'samples']
  if kind=='frames':assert len(lines)==end['frames']
 chunks=[]
 for k,seq in groupby(lines,lambda b:(json.loads(b)['n']-1)//3000 if kind!='trip' else 0):
  block=list(seq)
  if not isFinal and k>=(stop//3000):continue
  chunks+=section(kind,f'{1+k:02}',block)
 assert b''.join(lzma.decompress((here/c['file']).read_bytes())for c in chunks)==raw
 result[kind]=dict(bytes=len(raw),sha=check(raw),rows=len(lines),chunks=chunks)
if isFinal:
 write('streams.json',(json.dumps(result,indent=1,ensure_ascii=False)+'\n').encode())
 commands=[v['line']for v in polled if v['event']=='command']
 assert ('\n'.join(commands)+'\n').encode()==(here/'route.txt').read_bytes()
print({k:[v['rows'],len(v['chunks']),sum(c['bytes']for c in v['chunks'])]for k,v in result.items()})
