"""Collect only bounded CPU evidence, never a game, storage file or player profile."""
from pathlib import Path
import sys,hashlib,json,lzma
if not __debug__:raise SystemExit('assertions required')
where=Path(sys.argv[1]);out=Path(sys.argv[2])
def sha(v):return hashlib.sha256(v).hexdigest()
def emit(name,b):
 p=out/name
 if p.exists():assert p.is_file()and not p.is_symlink()and p.read_bytes()==b
 else:
  with p.open('xb')as stream:stream.write(b)
def zipOnce(name,data):
 key=name+'.xz';p=out/key
 comp=p.read_bytes()if p.exists()else lzma.compress(data,preset=3)
 assert lzma.decompress(comp)==data
 emit(key,comp)
def sp(d):return(json.dumps(d,ensure_ascii=False,indent=1)+'\n').encode()
proof={}
for mode in ['baseline','quiet','drain','baseline2']:
 run=where/('test-'+mode)
 work=run/'work'
 content=(work/'memory.jsonl').read_bytes()
 z=json.loads(content.splitlines()[-1])
 assert z['event']=='seal'and z['n']==1399 and z['mode']==mode and not z['errors']
 emit(mode+'.jsonl',content)
 rec=proof[mode]={}
 for filename in ['route.txt','trip.mjs','probe.mjs','radar-drain.mjs','run.py']:
  b=(run/filename).read_bytes()
  rec[filename]=sha(b)
  if filename in ['probe.mjs','radar-drain.mjs']:assert b==(out/filename).read_bytes()
 assert rec['route.txt']==z['commands']==sha((out/'short-route.txt').read_bytes())and z['driver']==rec['trip.mjs']
 assert rec['run.py']=='6d28116da8bceece132637c56825eb151c8b7f5b5742149f3852c66d37e0980b'
 for name in ['physics','frames','trip']:
  b=(work/(name+'.jsonl')).read_bytes()
  rec[name]=dict(bytes=len(b),rows=b.count(b'\n'),sha=sha(b))
  if mode=='quiet':assert not b;continue
  if name=='trip':
   assert b and json.loads(b.splitlines()[0])['before']=={'keys':[]}
   emit(mode+'-input.jsonl',b)
   continue
  assert sha(b)==z['stepLog' if name=='physics'else'frameLog']
  tag='baseline' if sha(b)==proof['baseline'][name]['sha']else mode
  rec[name]['archive']=tag+'-'+name+'.jsonl.xz'
  zipOnce(tag+'-'+name+'.jsonl',b)
emit('manifest.json',sp(proof))
