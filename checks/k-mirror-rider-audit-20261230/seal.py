"""Seal only synthetic operating traces, never profiles, exported saves, logs or code bundles."""
import os,sys,re,hashlib,lzma,json
from pathlib import Path
os.umask(0o077)
assert __debug__
d=Path(__file__).resolve().parent
p=Path(sys.argv[1]).resolve()
def sha(b):return hashlib.sha256(b).hexdigest()
def emit(k,b,pack=False):
 assert not re.search(rb'(?i)(/workspac[e]/|/hom[e]/|/tm[p]/|[A-Za-z]:\\|libfile_|https?://|github_pat_|bearer |password|token"|secret"|cookie"|localStorage|sessionStorage|-----BEGIN|windstars-save|saveSchemaVersion|base64,)',b),k
 if pack:b=lzma.compress(b,preset=4)
 f=d/k
 assert not f.exists() or f.read_bytes()==b,k
 assert len(b)<106000,(k,len(b))
 f.write_bytes(b)
def chunk(rows,k,count):
 b=rows.splitlines(keepends=True)
 for i in range(0,len(b),count):
  emit('%s-%03d.jsonl.xz'%(k,1+i//count),b''.join(b[i:i+count]),True)
src=p/'station'
assert (src/'actions.jsonl').read_bytes()==(d/'inputs.jsonl').read_bytes()
receipt=json.loads((src/'complete.local.json').read_bytes())
steps=(src/'steps.jsonl').read_bytes()
assert receipt['solves']==receipt['n']==6269 and receipt['trace']==sha(steps)=='638c4b3cddb893a0b1155b430e515b450db91d91ed1cd5779de11fe8ed638bd4'
assert receipt['fresh'] and receipt['live'] and receipt['saves']==4 and receipt['batches']==1
emit('complete.json',(json.dumps(receipt,indent=2,ensure_ascii=False)+'\n').encode())
chunk(steps,'steps',800)
chunk((src/'stick.jsonl').read_bytes(),'stick',1000)
for k in ('events.jsonl','keys.jsonl','initial.json','platform-summary.json'):emit(k,(src/k).read_bytes())
for name,tag in [('walk','tap'),('tide','edge'),('entry/walk','recheck')]:
 s=p/name
 for key in ('steps','events','stick'):
  x=s/(key+'.jsonl')
  if x.exists():emit(tag+'-'+key+'.jsonl.xz',x.read_bytes(),True)
if '--web' in sys.argv:
 web=(p/'browser/touch.json').read_bytes()
 assert json.loads(web)['platformHash']==sha((src/'platform.local.json').read_bytes())
 emit('web.json',web)
 # Key names only in this fresh test profile. Do not export storage values or files.
 names=set()
 for f in (p/'browser/profile/Default/Local Storage/leveldb').glob('*.log'):
  names.update(k.decode()for k in re.findall(rb'_https://appassets\.androidplatform\.net\x00\x01(windstars[.a-zA-Z0-9_-]+)',f.read_bytes()))
 prefix='windstars.mirror-perf.127k.'
 assert len(names)==4 and any(k.startswith(prefix)and k.endswith('.windstars.save.2')for k in names)
 other=sorted(k for k in names if not k.startswith(prefix))
 assert other==['windstars.u01-g-copy-v2.wayfinding.1']
 emit('key-scope.json',(json.dumps(dict(gameKeys=len(names)-len(other),other=other),indent=2)+'\n').encode())
print('station',receipt['n'],receipt['trace'])
