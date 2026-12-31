"""Allowlist the proof files from the *fresh local test* only, with an explicit hash for browser downloads."""
import hashlib,json,sys,os
from pathlib import Path
assert __debug__
os.umask(0o077)
here=Path(__file__).resolve().parent
source=Path(sys.argv[1]).resolve()
def j(f):return json.loads((source/f).read_bytes())
def put(name,content):
 p=here/name
 with p.open('xb')as f:f.write(content.rstrip(b'\n')+b'\n')
def write(name,x):put(name,json.dumps(x,indent=1,ensure_ascii=False).encode())
l=j('lease.json');r=j('readout.json')
assert l['entered']and l['released']
assert r['expected']=='aade8792df3757ac7a3f66cb8e0491c335f3654b866ff53488359317aa43cf92'
r['problemsCount']=len(r.pop('problems',[]))
for c in r['captures']:
 k=c['reason'];assert k in ('manual','travel')
 raw=(source/(k+'.json')).read_bytes()
 obj=json.loads(raw)
 assert obj['schema']=='windstars.cloudbrook.frame.v1'and obj['build']=='CloudBrook-876'
 assert len(raw)==c['bytes']and hashlib.sha256(raw).hexdigest()==c['sha256']
 if c['downloadMatched']:
  f=source/'exports'/('WindStars-Frame-'+obj['id']+'.json')
  assert f.is_file()and f.read_bytes()==raw
  c['postRunByteReadback']=True
 put(k+'.json',raw)
write('lease.json',l);write('web.json',r)
