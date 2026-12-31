"""Collect the unmodified terminal recordings only. No machine paths or profiles."""
from pathlib import Path
import sys,hashlib,json,base64,gzip
assert __debug__
source,target=map(lambda p:Path(p).resolve(),sys.argv[1:])
runs={}
def store(k,b):
 with (target/k).open('xb')as f:f.write(b)
for tag in 'AC':
 root=source/('route-'+tag)
 meta=json.loads((root/'native.json').read_bytes())
 raw=(root/'raw.jsonl').read_bytes()
 assert hashlib.sha256(raw).hexdigest()==meta['hash']
 records=list(map(json.loads,raw.splitlines()))
 assert all(r[0]in ['frame','event','mark','terminal','feet','view','wall']for r in records)
 for n in ['mark','event']:assert [v[1:]for v in records if v[0]==n]==meta.pop(n+'s')
 store('native-'+tag+'.jsonl.gz.b64',base64.b64encode(gzip.compress(raw,mtime=0))+b'\n')
 runs[tag]=meta
store('native.json',(json.dumps(runs,indent=1,ensure_ascii=False)+'\n').encode())
