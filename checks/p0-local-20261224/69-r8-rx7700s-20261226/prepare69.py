"""Run in an isolated directory with both unmodified archives. No saves needed."""
from pathlib import Path
import sys, hashlib, json, os, zipfile, stat
def sha(b):return hashlib.sha256(b).hexdigest()
here=Path.cwd()
if os.name=='nt':here=Path('\\\\?\\'+str(here))
assert not sys.flags.optimize
base=Path(sys.argv[1]).resolve()
if os.name=='nt':base=Path('\\\\?\\'+str(base))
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
        if v==69 and '--install' in sys.argv:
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
a=verify(65,base,17810113,'9ec1893e20b83854b99eeed93ae65566f47597948afc0b1b3c88558c74a3a637',129,100,28055334,'d310977ee054925ca7608f2a5bbb91c2ad0ceac30c3ae60be991dc331221b406','7a82596750fbfcd1097ce47e5fc1360a995f8acae014651946865c554efd787e')
b=verify(69,here,17813464,'0c039de41eeb90444675a22a5985cf91869a28508239317f54dae5fe69698671',129,100,28063063,'809381dba46ef1643a5ef86352706da4e96d5b29323122f6156e4eb4979e592a','94acd225d06d23a871c99884d828db7fa91662f851e679a984e7465ad5c19404')
assert a['entry']==b['entry']
assert len(a['allowList'])==33 and b['allowList']==dict(a['allowList'],VITE_WS_PRIVATE_P0_COACH_67='1')
for key in ['VITE_WS_PRIVATE_P0_S43_62','VITE_WS_PRIVATE_P0_WARM59']:assert a['allowList'][key]=='1'
web=lambda root:{f['name']:f['sha256'] for f in json.loads((root/'web.manifest.json').read_bytes())}
u=base/'WindStars-R8-65'
v=here/'WindStars-R8-69'
x,y=web(u),web(v)
same=sorted(k for k in x if x[k]==y.get(k))
assert len(same)==82
assets=[k for k in x if not k.startswith('assets/') and k!='index.html']
assert all(k in same for k in assets)
proof=json.loads((here/'package-proof.json').read_bytes())
assert sha((v/'play.mjs').read_bytes())==proof['launcherSHA']
for k,h in proof['tools'].items(): assert sha((v/k).read_bytes())==h
print('Identical',len(same),'non-entry/non-assets',len(assets),'launchers',[sha((r/'play.mjs').read_bytes()) for r in [u,v]])
print('PASS 65 / 69')
