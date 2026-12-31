"""Collect the captured data once. No profile, images, model arrays or other private content."""
from pathlib import Path
import sys,hashlib,json,base64,gzip
assert __debug__
run,evidence=map(lambda p:Path(p).resolve(),sys.argv[1:3])
def put(name,b):
 with (evidence/name).open('xb')as f:f.write(b)
def sha(b):return hashlib.sha256(b).hexdigest()
def record(name,value):
 put(name,(json.dumps(value,ensure_ascii=False,indent=1)+'\n').encode())
def pack(k,b):
 d=base64.b64encode(gzip.compress(b,mtime=0))+b'\n'
 assert len(d)<72000
 put(k+'.gz.b64',d)
if sys.argv[3]=='native':
 joined={}
 for name in ('early','normal'):
  p=run/name
  raw=(p/'raw.jsonl').read_bytes()
  rows=list(map(json.loads,raw.splitlines()))
  m=json.loads((p/'native.json').read_bytes())
  assert sha(raw)==m['hash']and m['route']==name
  assert all(r[0]in {'frame','contact','feet','view','event','wall','mark','support','terminal'}for r in rows)
  for k in ('event','mark'):assert [v[1:]for v in rows if v[0]==k]==m.pop(k+'s')
  support,=[v[1]for v in rows if v[0]=='support']
  assert sha((p/'collider.bin').read_bytes())==support['geometry']['signature']
  assert sha((p/'private-poses.json').read_bytes())==support['cloudHash']
  pack(name+'.jsonl',raw)
  joined[name]=m
 record('native.json',joined)
else:
 assert sys.argv[3]=='web'
 p=run/'web'
 lease=(p/'lease.json').read_bytes()
 a=json.loads(lease)
 assert a['released'] or not a['started']
 put('lease.json',lease)
 if a['started']:
  m=(p/'D/meta.json').read_bytes();raw=(p/'D/web.jsonl').read_bytes()
  meta=json.loads(m)
  for k in meta.get('shots',[]):
   pic=(p/'D'/(k['label']+'.jpg')).read_bytes()
   assert sha(pic)==k['sha256'] and len(pic)==k['bytes']
  assert len(raw)<71000 and all(t['kind']in ('ready','send','event','frame','capture')for t in map(json.loads,raw.splitlines()))
  put('web.json',m);put('web.jsonl',raw)
