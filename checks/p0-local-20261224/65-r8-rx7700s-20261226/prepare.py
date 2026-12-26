"""Use on Windows from an empty sibling of rx62, with the sealed 65 ZIP. No game file is rewritten."""
from pathlib import Path
import sys, hashlib, json, os, zipfile, stat
def sha(b):return hashlib.sha256(b).hexdigest()
here=Path.cwd()
if os.name=='nt':here=Path('\\\\?\\'+str(here))
base=here.parent/'rx62-20261226-1558'
def verify(v,folder,size,digest,count,n,total,manifest,receipt):
    root=folder/f'WindStars-R8-{v}'
    package=folder/(root.name+'-Web.zip')
    assert package.stat().st_size==size and sha(package.read_bytes())==digest
    with zipfile.ZipFile(package) as z:
        assert not z.testzip() and len(z.namelist())==len(set(k.lower() for k in z.namelist()))==count
        for a in z.infolist():
            parts=a.filename.split('/')
            assert parts[0]==root.name and not set(['','.','..']).intersection(parts) and not set(':\\').intersection(a.filename)
            assert not stat.S_ISLNK(a.external_attr>>16) and not (folder/a.filename).is_symlink()
        if v==65 and '--install' in sys.argv:
            assert not root.exists()
            z.extractall(folder)
        for k in z.namelist(): assert (folder/k).read_bytes()==z.read(k)
    raw=(root/'web.manifest.json').read_bytes()
    assert sha(raw)==manifest
    inv=json.loads(raw)
    assert len(inv)==n and sum(r['bytes'] for r in inv)==total
    assert {f.relative_to(root/'web').as_posix() for f in (root/'web').rglob('*') if f.is_file()}=={r['name'] for r in inv}
    for r in inv:
        path=root/'web'/r['name']
        assert path.resolve().is_relative_to((root/'web').resolve())
        b=path.read_bytes()
        assert len(b)==r['bytes'] and sha(b)==r['sha256']
    b=json.loads((root/'web.json').read_bytes())
    assert b['manifest']==dict(files=n,bytes=total,sha256=manifest)
    assert b['receipt']==sha((root/'web.receipt.json').read_bytes())==receipt
    assert b['staticIdentical']==70 and b['status']=='PASS_BUILD'
    print('Verified',v,count,n,total,manifest,receipt)
    return b
a=verify(62,base,17790863,'b837bc82998d3ac4a5c96cd6e734cd5f7e5908ec993e3af5926d6105c7a0de16',122,99,28050861,'6f2223615d19f01edcb743856b0f5e839c0a575d4c82ff1b991b9e7346570707','8782e71071619a15f73744c7984e7be01b24f1ae09da6f43b7a6faa0567a42ba')
b=verify(65,here,17810113,'9ec1893e20b83854b99eeed93ae65566f47597948afc0b1b3c88558c74a3a637',129,100,28055334,'d310977ee054925ca7608f2a5bbb91c2ad0ceac30c3ae60be991dc331221b406','7a82596750fbfcd1097ce47e5fc1360a995f8acae014651946865c554efd787e')
assert len(a['allowList'])==32 and b['allowList']==dict(a['allowList'],VITE_WS_PRIVATE_P0_WARM59='1')
assert a['entry']==b['entry'] and b['allowList']['VITE_WS_PRIVATE_P0_S43_62']=='1'
if '--install' in sys.argv:
    pins={'hostAB.mjs':'36139ebd8053e9e8a3d49c1d1319ea0cd74dff5e46f42d413fa42754bc6b8005','testAB.mjs':'7c106573a2769ec0f4a0388d01caeb6a6a372d64b272bc7a15d4cf4e5ec3f20c','motion2.mjs':'4414e43d2d971cfbb48fa93aae3256f493b674bbacbf56b3896c4b8342f377b1'}
    for k,h in pins.items():
        raw=(base/k).read_bytes()
        assert sha(raw)==h
        s=raw.decode().replace('[61,62]','[62,65]')
        if k=='hostAB.mjs':
            s=s.replace("mode===61?'../rx61-20261226-1450/WindStars-R8-61/web':'WindStars-R8-62/web'", "mode===62?'../rx62-20261226-1558/WindStars-R8-62/web':'WindStars-R8-65/web'")
            s=s.replace('7ff58e7010d06540ec1e2c100a1f69ad85a4e293e558eb5e3a25cb5840f9f840',b['receipt']).replace('files:98,bytes:28047213','files:100,bytes:28055334').replace('8f3adf48df6422f40712a63c67a6c534116b2094d343194d0ff261708391c78e',b['manifest']['sha256'])
            assert 'WindStars-R8-65/web' in s and 'rx61-' not in s
        with (here/k).open('xb') as f:f.write(s.encode())
print('PASS 62 / 65')
