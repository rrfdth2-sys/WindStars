"""Verify both private ZIPs and both extracted trees. The 62 directory is read-only."""
from pathlib import Path,PurePosixPath
import json,hashlib,zipfile,stat,sys,os
sha=lambda b:hashlib.sha256(b).hexdigest()
def verify(m,folder,size,digest,total,manifest,receipt,source):
    folder=folder.resolve()
    if os.name=='nt': folder=Path('\\\\?\\'+str(folder))
    root=folder/f'WindStars-R8-{m}'
    zfile=folder/(root.name+('-FullWeb.zip' if m==64 else '-Web.zip'))
    assert zfile.stat().st_size==size and sha(zfile.read_bytes())==digest
    with zipfile.ZipFile(zfile) as z:
        assert not z.testzip() and len(z.namelist())==len(set(k.lower() for k in z.namelist()))==122
        for a in z.infolist():
            p=PurePosixPath(a.filename)
            assert not p.is_absolute() and p.parts[0]==root.name and '..' not in p.parts and not set(':\\').intersection(a.filename) and not stat.S_ISLNK(a.external_attr>>16)
        if m==64 and '--install' in sys.argv:
            assert not root.exists()
            z.extractall(folder)
        assert {f.relative_to(folder).as_posix() for f in root.rglob('*') if f.is_file()}==set(z.namelist())
        for k in z.namelist(): assert (folder/k).read_bytes()==z.read(k)
    raw=(root/'web.manifest.json').read_bytes()
    assert sha(raw)==manifest
    inv=json.loads(raw)
    assert len(inv)==99 and sum(r['bytes'] for r in inv)==total
    for r in inv:
        path=root/'web'/r['name']
        assert path.resolve().is_relative_to((root/'web').resolve())
        b=path.read_bytes()
        assert len(b)==r['bytes'] and sha(b)==r['sha256']
    b=json.loads((root/'web.json').read_bytes())
    assert b['source']==source and b['manifest']==dict(files=99,bytes=total,sha256=manifest)
    assert b['receipt']==sha((root/'web.receipt.json').read_bytes())==receipt
    print('OK',m,122,99,total,manifest,receipt)
    return b
a=verify(62,Path('../rx62-20261226-1558'),17790863,'b837bc82998d3ac4a5c96cd6e734cd5f7e5908ec993e3af5926d6105c7a0de16',28050861,'6f2223615d19f01edcb743856b0f5e839c0a575d4c82ff1b991b9e7346570707','8782e71071619a15f73744c7984e7be01b24f1ae09da6f43b7a6faa0567a42ba','a65aaf3c1a03b7e15e2e14ac7092f2194235ae903b382141e3f19d849bbed931')
b=verify(64,Path('.'),17792300,'d1c225f2dc20351428c3b88edf98f157bbdd995eb7206a00de788db476841f8f',28054875,'21ca3067338376477ff5ee986e548487e6e620011e3cdf1595ff860c894b91a2','3f8180af1f4f59982200e805f96a50e0cd34f16744e336b864b5b8a9e2a473c6','5f616e9d12c6d5a2fe46bd106fe94762756bbed652a7f3cde575927d0a381ad8')
assert len(a['allowList'])==32 and b['allowList']==dict(a['allowList'],VITE_WS_PRIVATE_P0_SUPPORTS64='1')
assert a['entry']==b['entry'] and a['owners']==b['owners']
print('PASS isolated 62 vs 64')
