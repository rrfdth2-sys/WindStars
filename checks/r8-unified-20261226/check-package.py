"""Check the exact private release without unpacking or running its contents."""
import hashlib, json, os, re, stat, sys, zipfile
from pathlib import Path, PurePosixPath
here=Path(__file__).resolve().parent
read=lambda k: (here/k).read_bytes()
proof=json.loads(read('package-proof.json'))
build=json.loads(read('web-coach.json'))
def sha(b):
    return hashlib.sha256(b).hexdigest()
def as_bytes(v):
    return json.dumps(v,ensure_ascii=False,separators=(',',':')).encode()
assert build['manifest']['sha256']==proof['build']
assert build['manifest']['bytes']==28034021 and proof['files']==120
assert build['receipt']==proof['webReceipt']
assert proof['build']==sha(read('web.manifest.json'))
rows=json.loads(read('web.manifest.json'))
assert len(rows)==97 and sum(f['bytes'] for f in rows)==build['manifest']['bytes']
assert [f['name'] for f in rows]==sorted({f['name'] for f in rows})
assert proof['build'].encode() in read('play.mjs')
assert proof['runtimeSHA'].encode() in read('play.mjs')
if len(sys.argv)==1:
    print('PASS metadata only',proof['build'])
    sys.exit(0)
assert len(sys.argv)==2
path=Path(sys.argv[1])
assert path.stat().st_size==proof['bytes'] and sha(path.read_bytes())==proof['sha256']
with zipfile.ZipFile(path) as z:
    assert z.testzip() is None
    prefix=build['id']+'/'
    names=z.namelist()
    assert len(names)==len(set(n.casefold() for n in names))==proof['files']
    for name in names:
        assert name.startswith(prefix) and not PurePosixPath(name).is_absolute()
        assert not set(PurePosixPath(name).parts).intersection({'.','..','.git','profile','Profile','node_modules'})
        assert not re.search(r'[:\\]',name)
        assert stat.S_ISREG(z.getinfo(name).external_attr>>16)
    top={name[len(prefix):] for name in names if '/' not in name[len(prefix):]}
    assert top=={'START-HERE.txt','Start-WindStars.cmd','play.mjs','web.manifest.json','web.receipt.json','web.json'}
    for k in ['START-HERE.txt','Start-WindStars.cmd','play.mjs','web.manifest.json']:
        assert z.read(prefix+k)==read(k)
    assert z.read(prefix+'web.json')==read('web-coach.json')
    meta=z.read(prefix+'web.receipt.json')
    assert sha(meta)==proof['webReceipt'] and json.loads(meta)['result']==build['manifest']
    def items(section):
        start=prefix+section+'/'
        return [dict(name=k[len(start):],bytes=z.getinfo(k).file_size,sha256=sha(z.read(k))) for k in sorted(names) if k.startswith(start)]
    web,runtime=items('web'),items('runtime')
    assert len(web)==proof['web']==97 and len(runtime)==proof['runtime']==17 and len(top)+len(web)+len(runtime)==len(names)
    assert web==rows and sha(as_bytes(web))==proof['build'] and sha(as_bytes(runtime))==proof['runtimeSHA']
    assert {'LICENSE','ThirdPartyNotices.txt','NOTICE'}.issubset({r['name'] for r in runtime})
print('PASS private ZIP',proof['bytes'],proof['sha256'])
