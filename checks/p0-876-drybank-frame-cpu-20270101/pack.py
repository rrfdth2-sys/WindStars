"""Pack only native observer JSON, never web sources or saves."""
import json,sys,gzip,base64,hashlib
from pathlib import Path
assert __debug__
root=Path(sys.argv[1]);out=Path(sys.argv[2])
manifest={}
for k in ['initial','A1','B2','A3','paired']:
    raw=(root/(k+'.json')).read_bytes()
    doc=json.loads(raw)
    assert set(doc).issubset({'mode','release','manifest','node','frames','inputs','scene','load','observer',
       'lists','loadReady','loadDone','files','memory','peakKiB','runner','install','applied','withdraw','pairs'})
    assert not any(s in raw for s in [b'/work'+b'space/',b'/home/',b'lib'+b'file_',b'/mnt/',b'\\\\',b'http:'])
    zipped=base64.encodebytes(gzip.compress(raw,9,mtime=0))
    assert len(zipped)<42000
    manifest[k]={'bytes':len(raw),'sha256':hashlib.sha256(raw).hexdigest(),'frames':len(doc['frames'])}
    with (out/(k+'.gz.b64')).open('xb') as f:f.write(zipped)
with (out/'raw.json').open('x') as f:print(json.dumps(manifest,indent=1),file=f)
