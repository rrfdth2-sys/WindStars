"""Preserve exact anonymous JSON bytes in three small text files."""
from pathlib import Path
import base64,hashlib,gzip,sys,json
if not __debug__:raise RuntimeError('assertions required')
source,target=map(Path,sys.argv[1:])
raw=source.read_bytes()
data=json.loads(raw)
assert data['mode']=='cost' and len(data['frames'])==65
assert set(data)==set('mode release manifest node frames inputs scene load observer loadReady table sites stages fields loaded runner overheadNs loadDone files memory peakKiB'.split())
assert not any(t in raw for t in [b'/work'+b'space',b'lib'+b'file_',b'/mnt/',b'/home/',b'\\\\',b'http:',b'https:',b'data:image'])
lines=base64.encodebytes(gzip.compress(raw,compresslevel=9,mtime=0)).splitlines(keepends=True)
width=(len(lines)+2)//3
parts={}
for i in range(3):
    block=b''.join(lines[i*width:(i+1)*width])
    name=f'cost.{i+1}.gz.b64'
    assert 0<len(block)<40000
    (target/name).write_bytes(block)
    parts[name]=len(block)
(target/'raw.json').write_text(json.dumps(dict(sha256=hashlib.sha256(raw).hexdigest(),bytes=len(raw),parts=parts),indent=1)+'\n')
