"""Archive neutral C only, plus the two serial browser receipts when fully closed."""
import sys,base64,gzip,json,hashlib
from pathlib import Path
assert __debug__
h=lambda b:hashlib.sha256(b).hexdigest()
root,out=map(lambda p:Path(p).resolve(),sys.argv[1:3])
def save(n,b):
 with (out/n).open('xb')as t:t.write(b)
if sys.argv[3]=='neutral':
 raw=(root/'neutral/raw.jsonl').read_bytes()
 meta=(root/'neutral/native.json').read_bytes()
 assert h(raw)==json.loads(meta)['hash']
 save('neutral.jsonl.gz.b64',base64.b64encode(gzip.compress(raw,mtime=0))+b'\n')
 save('neutral.json',meta)
else:
 assert sys.argv[3]=='web'
 lease=(root/'web/lease.json').read_bytes()
 assert json.loads(lease)['released']
 save('lease.json',lease)
 for a in 'AC':
  p=root/'web'/a
  raw=(p/'web.jsonl').read_bytes();meta=(p/'meta.json').read_bytes()
  m=json.loads(meta)
  assert m['closed']and m['fresh']and m['arm']==a
  for k in m['shots']:
   pic=(p/(k['label']+'.jpg')).read_bytes()
   assert len(pic)==k['bytes']and h(pic)==k['sha256']
  assert len(raw)<71000
  assert all(r['kind'] in ['ready','event','send','frame','capture']for r in map(json.loads,raw.splitlines()))
  save('web-'+a+'.jsonl',raw)
  save('web-'+a+'.json',meta)
