"""Archive the incomplete original stream separately from the optional new ramp process."""
import json,sys,lzma,hashlib,os,re
from pathlib import Path
from itertools import groupby
assert __debug__
os.umask(0o077)
here=Path(__file__).resolve().parent
src=Path(sys.argv[1])
check=lambda v:hashlib.sha256(v).hexdigest()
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

assert len(sys.argv)==3 and sys.argv[2] in ['stopped','ramp']
partial=sys.argv[2]=='stopped'
prefix=''if partial else'ramp-'
pin=json.loads((src/'pin.json').read_bytes())
assert pin==polled[0]['pin']
if partial:
 stop=json.loads((here/'stop.json').read_bytes())
 assert stop['exitCode']==137 and not stop['normalClose']and polled[-1]['event']=='keydown'and polled[-1]['code']=='KeyS'
 assert not any(e['event']=='closed'for e in polled)
 assert pin['driver']==check((here/'trip.mjs').read_bytes())
 assert pin['commands']==check((here/'route.txt').read_bytes())
 assert pin['web']=='4599d12e3a3eeb3afeca38e49fab5e29e6da3d33bab5d6d58dc8f2110919608f'
 n=stop['ended']
else:
 assert pin['driver']==check((src.parent/'trip.mjs').read_bytes())
 assert pin['commands']==check((src.parent/'route.txt').read_bytes())
 assert pin['web']=='781bdc8e9b83e1d8d3b1b0cc7d8eeadac86451729c1a91cbcfea27db0089ac62'
 assert polled[-1]['event']=='closed'and polled[-1]['n']==polled[-1]['stepCount']and not polled[-1]['errors']
 n=polled[-1]['n']
result={}
for kind in ['physics','frames','trip']:
 lines=get(kind)
 assert all(b.endswith(b'\n') for b in lines)
 raw=b''.join(lines)
 if partial:assert check(raw)==stop['rawSHA'][kind]
 elif kind!='trip':assert check(raw)==polled[-1]['steps'if kind=='physics'else'samples']
 if kind=='physics':assert [json.loads(b)['n']for b in lines]==list(range(1,n+1))
 if kind=='frames':assert [json.loads(b)['n']for b in lines]==[i+(i>36)for i in range(6,n+1,6)if i+(i>36)<=n]
 assert not re.search(rb'/(?:tmp|workspace|home|Users)/|\.sqlite|libfile_|\.local/|payload|localStorage|sessionStorage|password|authorization:',raw,re.I)
 chunks=[]
 for k,seq in groupby(lines,lambda b:(json.loads(b)['n']-1)//3000 if kind!='trip' else 0):
  chunks+=section(prefix+kind,f'{k+1:02}',list(seq))
 assert b''.join(lzma.decompress((here/c['file']).read_bytes())for c in chunks)==raw
 result[kind]=dict(bytes=len(raw),sha=check(raw),rows=len(lines),chunks=chunks)
write(prefix+'streams.json',(json.dumps(result,indent=1,ensure_ascii=False)+'\n').encode())
print({k:[v['rows'],len(v['chunks']),sum(c['bytes']for c in v['chunks'])]for k,v in result.items()})
