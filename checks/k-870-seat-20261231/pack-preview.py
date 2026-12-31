"""Pack a strictly enumerated, profile-free desktop Web preview only."""
from pathlib import Path
import os,sys,hashlib,json,zipfile,subprocess
if not __debug__:raise RuntimeError()
os.umask(0o077)
def h(b):return hashlib.sha256(b).hexdigest()
def info(p):
    assert p.is_dir() and not p.is_symlink()
    keys={}
    for k in p.rglob('*'):
        assert not k.is_symlink()
        if k.is_file():keys[k.relative_to(p).as_posix()]=k.read_bytes()
    return keys
def manifest(xs):return [dict(name=k,bytes=len(b),sha256=h(b)) for k,b in sorted(xs.items())]
def stamp(xs):return h(json.dumps(manifest(xs),separators=(',',':'),ensure_ascii=False).encode())
def check(app):
    allfiles=info(app);web=info(app/'web');rt=info(app/'runtime')
    assert len(allfiles)==122 and len(web)==101 and len(rt)==17
    assert set(allfiles)=={'web/'+k for k in web}|{'runtime/'+k for k in rt}|{'play.mjs','Play-High.cmd','PLAY.zh-CN.txt','web.manifest.json'}
    assert manifest(web)==json.loads(allfiles['web.manifest.json'])
    assert stamp(web)=='029368e6c0c4ef63d3b366165e71f172850523d2460c030b5e493103d23f4917'
    assert h(allfiles['web.manifest.json'])=='01e6b99fb1fd1a8e19e93e27a90f91863ed7f11b999434d38bad37f439d8ced3'
    assert h(allfiles['play.mjs'])=='a368ee16b4a75e511a948d7084efe49a5e6072cd146342893955da7eb598241f'
    assert h(allfiles['Play-High.cmd'])=='b167ded1f322e20495853313f5f96ff5bcc02f341b4d65d6847e310fa33dcc62'
    assert stamp(rt)=='a340a2adca614f8eaf04309fa599d2cf146e21f8521491d1a6d3117af4153a99'
    assert b'R8-63-127K-Mirror-Seat-20261231' in allfiles['play.mjs'] and b'R8-63-127K-Four-World-Private' not in allfiles['play.mjs']
    assert subprocess.check_output(['node','play.mjs','--verify'],cwd=app,text=True).strip()=='OK 101 '+stamp(web)
    return allfiles
def create(app,out,report):
    data=check(app)
    assert app.name=='WindStars-Mirror-K-Seat-20261231' and not out.exists() and not report.exists()
    with zipfile.ZipFile(out,'x') as z:
        for k,b in sorted(data.items()):
            entry=zipfile.ZipInfo(app.name+'/'+k,(2026,12,31,0,0,0))
            entry.external_attr=0o100600<<16
            z.writestr(entry,b,compress_type=zipfile.ZIP_DEFLATED,compresslevel=6)
    with zipfile.ZipFile(out) as z:
        assert z.testzip() is None and len(z.namelist())==len(set(z.namelist()))==len(data)
        assert all(z.read(app.name+'/'+k)==b for k,b in data.items())
    q=dict(filename=out.name,bytes=out.stat().st_size,sha256=h(out.read_bytes()),entries=len(data),content=stamp(data),
         Web=stamp(info(app/'web')),profileIncluded=False,playerData=False,windows='NOT RUN',android='NOT RUN')
    print(q);report.write_text(json.dumps(q,indent=2)+'\n')
if __name__=='__main__':create(*(Path(k).resolve() for k in sys.argv[1:]))
