"""Pack unmodified, sanitized short-run output. No source ZIP, scenes, accounts or full state."""
from pathlib import Path
import json,sys,hashlib,base64,gzip
if not __debug__:raise RuntimeError("assertions required")
base=Path(__file__).resolve().parent
raw={}
for tag,root in zip(['route','first'],sys.argv[1:3],strict=True):
    folder=Path(root)
    received=json.loads((folder/'session.json').read_bytes())
    assert received['temporaryRetired'] and all(v[1]==0 for v in received['runs'])
    assert received['modes']==('ABA'if tag=='route'else'BAB')
    names=['session']+[v[0]for v in received['runs']]
    raw.update({tag+'/'+name:(folder/(name+'.json')).read_text() for name in names})
assert all('file:/' not in v and '://' not in v and str(base.parent) not in v for v in raw.values())
compressed=gzip.compress(json.dumps(raw,ensure_ascii=False,separators=(',',':')).encode(),mtime=0)
table={name:[len(v.encode()),hashlib.sha256(v.encode()).hexdigest()] for name,v in raw.items()}
data=base64.encodebytes(compressed)
if sys.argv[3:]==['--seal']:
    with (base/'runs.gz.b64').open('xb')as f:f.write(data)
    with (base/'index.json').open('x')as f:print(json.dumps(table,indent=1),file=f)
else:
    assert len(sys.argv)==3
    assert json.loads(gzip.decompress(base64.decodebytes((base/'runs.gz.b64').read_bytes())))==raw
    assert json.loads((base/'index.json').read_bytes())==table
print('Bytes on disk',len(data),'entries',len(table))
