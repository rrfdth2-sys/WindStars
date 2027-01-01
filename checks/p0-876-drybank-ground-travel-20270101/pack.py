"""Archive the three untouched JSON receipts as split, reversible gzip + base64."""
from pathlib import Path
import json,sys,gzip,hashlib,base64
if not __debug__:raise RuntimeError('assertions required')
source,target=map(Path,sys.argv[1:])
manifest={}
for arm in ('A1','B2','A3'):
    raw=(source/(arm+'.json')).read_bytes()
    data=json.loads(raw)
    assert data['mode']==arm and len(data['frames'])==55
    assert set(data)==set('mode release manifest node frames inputs scene load tiles travel runner observer lists shader candidate loadReady loadDone files memory peakKiB'.split())
    assert not any(token in raw for token in [b'/work'+b'space',b'lib'+b'file_',b'/mnt/',b'/home/',b'\\\\',b'http:',b'https:',b'data:image'])
    out=base64.encodebytes(gzip.compress(raw,compresslevel=9,mtime=0))
    pieces=out.splitlines(keepends=True)
    mid=(len(pieces)+1)//2
    for i,items in enumerate((pieces[:mid],pieces[mid:]),1):
        buf=b''.join(items)
        assert 0<len(buf)<41000
        with (target/f'{arm}.{i}.gz.b64').open('xb')as f:f.write(buf)
    manifest[arm]=dict(bytes=len(raw),sha256=hashlib.sha256(raw).hexdigest(),callbacks=len(data['frames'])-1,tiles=len(data['tiles']))
with (target/'raw.json').open('x')as f:print(json.dumps(manifest,indent=1),file=f)
