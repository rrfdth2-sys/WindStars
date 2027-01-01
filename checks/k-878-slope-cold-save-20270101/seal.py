"""Archive the two short cold browser sessions byte-for-byte, excluding the profile and local paths."""
import sys,json,lzma,hashlib,re
from pathlib import Path
if not __debug__:raise SystemExit('enable assertions')
here=Path(__file__).resolve().parent
path=Path(sys.argv[1]).resolve()
sha=lambda b:hashlib.sha256(b).hexdigest()
def write(name,data):
 with (here/name).open('xb')as f:f.write(data)
lease=(path/'lease.json').read_bytes()
l=json.loads(lease)
assert 'exit'in l and l['started']and l['exclusive']and l['attempts']==1
assert l['driver']==sha((here/'smoke.mjs').read_bytes())and l['restoredPath']and not l['lockedAfter']and l['sameInodeBefore']and l['sameOrigin']
assert l['diskScript']==sha((here/'disk.py').read_bytes())
def checked(name):
 raw=(path/name).read_bytes()
 assert raw.endswith(b'\n') and not (path/(name+'.part')).exists()
 assert not re.search(rb'(/(?:home|workspace|Users)/|[a-zA-Z]:\\|/tmp/|password|authorization:|localStorage|sessionStorage|[.]json[?]|payload|libfile_|"position":\{|"clock":\{|"prefs":\{|"worldId":)',raw+lease,re.I)
 assert json.loads(raw)
 return raw
stream=dict(leaseSHA256=sha(lease),disks=[],browsers=[])
closed=sorted(path.glob('disk-*.json'))
assert closed and closed[0].name=='disk-0.json'
for item in closed:
 raw=checked(item.name)
 stream['disks'].append(dict(file=item.name,bytes=len(raw),sha256=sha(raw)))
 write(item.name,raw)
for i,item in enumerate(sorted(path.glob('receipt-*.json')),1):
 raw=checked(item.name)
 p=json.loads(raw)
 assert p['round']==i and p['web']==l['candidate']and p['driver']==l['driver']and p['boot']==l['launcher']
 packed=lzma.compress(raw,preset=6)
 assert len(packed)<69000 and lzma.decompress(packed)==raw
 name='resume-%d.json.xz'%i
 write(name,packed)
 stream['browsers'].append(dict(file=name,bytes=len(packed),sha256=sha(packed),rawFile=item.name,rawBytes=len(raw),rawSHA=sha(raw),samples=len(p['frames']),contacts=len(p['touch']),events=len(p['events'])))
write('lease.json',lease)
write('stream.json',(json.dumps(stream,indent=1)+'\n').encode())
print(stream)
