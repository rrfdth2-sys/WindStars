"""Verify a local copy using the committed receipt. No extraction, execution, game source, saves or network."""
from pathlib import Path,PurePosixPath
from hashlib import sha256
from stat import S_ISREG
from zipfile import ZipFile
import json,sys
if not __debug__:raise RuntimeError('requires assertions')
here=Path(__file__).resolve().parent
def sha(b):return sha256(b).hexdigest()
def manifest(d):
    m=[dict(name=k,bytes=len(v),sha256=sha(v)) for k,v in sorted(d.items())]
    return json.dumps(m,ensure_ascii=False,separators=(',',':')).encode()
def check(p):
    r=json.loads((here/'zip-receipt.json').read_bytes())
    assert p.is_file() and not p.is_symlink() and p.name==r['archive'] and p.stat().st_size==r['bytes']
    assert sha(p.read_bytes())==r['sha256']=='5d643dccf445aac2a7181126842628d8bc9aaf6a6fc2a83eb2eb42a59c1f26ae'
    side=p.with_name(p.name+'.sha256')
    assert sha(side.read_bytes())==r['sidecar'] and side.read_bytes()==(r['sha256']+'  '+p.name+'\n').encode()
    files={}
    with ZipFile(p) as z:
        assert len(z.infolist())==r['members']==123 and z.testzip() is None
        for item in z.infolist():
            key=item.filename
            assert S_ISREG(item.external_attr>>16) and not item.flag_bits&1
            prefix,k=key.split('/',1);assert prefix==r['name'] and k not in files
            path=PurePosixPath(k)
            assert path.as_posix()==k and not path.is_absolute() and '..' not in path.parts and ':' not in k and '\\' not in k
            files[k]=z.read(item)
    assert len(set(k.casefold() for k in files))==123 and sha(manifest(files))==r['inventory']
    def subset(prefix):return {k[len(prefix):]:v for k,v in files.items() if k.startswith(prefix)}
    web=subset('web/');rt=subset('runtime/')
    assert len(web)==101 and len(rt)==17 and sum(map(len,web.values()))==r['web']['bytes']
    assert manifest(web)==files['web.manifest.json'] and sha(manifest(web))==r['web']['sha256']
    assert sha(manifest(rt))==r['runtime']['sha256'] and sha(web['liora.glb'])==r['model']
    assert sha(files['play.mjs'])==r['launcher'] and sha(files['Start-WindStars.cmd'])==r['startCommand']
    assert sha(files['START-HERE.txt'])==r['memo'] and r['profile'].encode() in files['play.mjs']
    assert b'node.exe "%~dp0play.mjs" --high\r\n' in files['Start-WindStars.cmd']
    assert (here/'PLAYER.zh-CN.md').read_text().strip() in files['START-HERE.txt'].decode('utf-8-sig').replace('\r\n','\n')
    inner=json.loads(files['web.receipt.json'])
    assert inner=={k:r[k] for k in inner} and inner['state']=='UNPUBLISHED_PRIVATE_TEST_ONLY'
    return r['sha256']
if __name__=='__main__':print('PASS 123 / 101 / 17',check(Path(sys.argv[1])))
