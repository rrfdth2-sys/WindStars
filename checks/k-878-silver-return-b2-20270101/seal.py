"""Archive literal JSON lines in bounded, verifiable chunks. No archived game data."""
from pathlib import Path
import sys,os,lzma,hashlib,json,re
if not __debug__:raise SystemExit('assertions required')
os.umask(0o077)
root=Path(__file__).resolve().parent
dst=root
sha=lambda b:hashlib.sha256(b).hexdigest()
j=lambda p:json.loads(p.read_bytes())
def write(name,data):
 p=dst/name
 if p.exists():assert p.is_file()and not p.is_symlink()and p.read_bytes()==data
 else:
  with p.open('xb')as fp:fp.write(data)
def split(kind,key,lines):
 b=b''.join(lines)
 assert not re.search(rb'/(?:tmp|workspace|home|Users)/|\.sqlite|libfile_|\.local/|payload|localStorage|sessionStorage|password|authorization:',b,re.I)
 name=f'{kind}-{key}.jsonl.xz'
 dest=dst/name
 if dest.exists():
  data=dest.read_bytes()
  assert lzma.decompress(data)==b
 else:data=lzma.compress(b,preset=3)
 if len(data)>69600:
  mid=len(lines)//2;assert mid
  return split(kind,key+'a',lines[:mid])+split(kind,key+'b',lines[mid:])
 assert lzma.decompress(data)==b
 write(name,data)
 return [dict(file=name,size=len(b),rows=len(lines),lo=json.loads(lines[0])['n'],hi=json.loads(lines[-1])['n'],rawSHA=sha(b),bytes=len(data),sha=sha(data))]
def seal(folder,checkpoint=None):
 pin=j(folder/'pin.json')
 proof=j(root/'identity.json')
 assert pin['driver']==proof['driver']==sha((root/'trip.mjs').read_bytes())
 assert pin['commands']==proof['route']==sha((root/'route.txt').read_bytes())
 assert pin['web']==proof['web'] and pin['source']==proof['source']
 if checkpoint is not None:assert checkpoint>0 and checkpoint%3000==0
 result={}
 for kind in ['physics','frames','trip']:
  if checkpoint is not None and kind=='trip':continue
  count=0;size=0;digest=hashlib.sha256();rows=[];chunk=0;meta=[];last=-1
  with (folder/(kind+'.jsonl')).open('rb')as fp:
   for b in fp:
    if checkpoint is not None and not b.endswith(b'\n'):break
    assert b.endswith(b'\n')
    q=json.loads(b);n=q['n']
    if checkpoint is not None and n>checkpoint:break
    assert n>=last
    if kind=='physics':assert n==count+1
    if kind=='frames':assert n==(count+1)*6+int(count>=6)
    if kind=='trip'and not count:assert q['event']=='new'and q['pin']==pin and q['before']=={'keys':[]}
    last=n;count+=1;size+=len(b);digest.update(b)
    i=(n-1)//3000 if kind!='trip'else 0
    if i!=chunk:
     meta+=split(kind,f'{chunk+1:02}',rows);rows=[];chunk=i
    rows.append(b)
  assert rows
  if checkpoint is not None:
   assert last==checkpoint-(5 if kind=='frames'else 0)
  meta+=split(kind,f'{chunk+1:02}',rows)
  assert sum(v['size']for v in meta)==size and sum(v['rows']for v in meta)==count
  result[kind]=dict(rows=count,bytes=size,sha=digest.hexdigest(),last=last,chunks=meta)
 if checkpoint is None:
  assert result['physics']['last']>=result['frames']['last']>=result['physics']['last']-6
  if q['event']=='closed':
   assert q['n']==q['stepCount']==result['physics']['last']==result['frames']['last']
   assert q['steps']==result['physics']['sha']and q['samples']==result['frames']['sha']
   assert q['frames']==result['frames']['rows']
  else:
   stop=j(root/'halt.json')
   assert stop['closed']==False and stop['steps']==result['physics']['rows']and stop['lastFrame']==result['frames']['last']
   assert stop['sha']=={k:v['sha']for k,v in result.items()}
  write('streams.json',(json.dumps(result,indent=1)+'\n').encode())
 print({k:[v['rows'],len(v['chunks']),sum(c['bytes']for c in v['chunks'])]for k,v in result.items()})
if __name__=='__main__':
 assert len(sys.argv)in [2,3]
 seal(Path(sys.argv[1]),int(sys.argv[2])if len(sys.argv)>2 else None)
