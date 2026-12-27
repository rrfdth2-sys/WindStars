"""Exact R8-69 input gate. No field rebuild or substitution for the older full-host receipt."""
import hashlib, json, os, sys, zipfile
from pathlib import Path
if not __debug__: raise SystemExit("assertions required")
os.umask(0o077)
def h(b): return hashlib.sha256(b).hexdigest()
def sha(p): return h(p.read_bytes())
def read(p): return json.loads(p.read_bytes())
def put(p,b):
    p.parent.mkdir(exist_ok=True,parents=True)
    with p.open('xb') as f: f.write(b)
def tree(files):
    d=hashlib.sha256()
    for name in sorted(files, key=lambda n:n.encode()):
        d.update(name.encode()+b'\0'+files[name]+b'\0')
    return d.hexdigest()
def safe(p): return p and not p.startswith('/') and '..' not in Path(p).parts and '\\' not in p
SRC='87aa56313129457671257ca308a2fafa9a08ff3c3e49364aa21604533746c82f'
WEB='809381dba46ef1643a5ef86352706da4e96d5b29323122f6156e4eb4979e592a'
RECIPE='ddb196216162d709f2f1c582aaf5440b42f73c7e8ad45ac09856a6d355d5d519'
LAUNCH='146eb26a0792e392f69900dc202acbcd9479891db1453f606d20ef9bfc30bdbf'
if __name__=='__main__':
    src,web,deps,canvas,out=map(lambda s: Path(s).resolve(),sys.argv[1:])
    assert not out.exists()
    srcSHA,webSHA=sha(src),sha(web)
    assert srcSHA=='7a2f9466734facf28ea540f55ecccec07e39c3a18a63ed7cb4f1300f55234170'
    assert webSHA=='0c039de41eeb90444675a22a5985cf91869a28508239317f54dae5fe69698671'
    with zipfile.ZipFile(src) as z,zipfile.ZipFile(web) as w:
        assert not z.testzip() and not w.testzip()
        assert len(z.namelist())==len(set(z.namelist()))==859
        assert len(w.namelist())==len(set(w.namelist()))==129
        a={k.split('/',1)[1]:z.read(k) for k in z.namelist()}
        b={k.split('/',1)[1]:w.read(k) for k in w.namelist()}
        assert all(safe(k) for k in [*a,*b])
        source={k[6:]:v for k,v in a.items() if k.startswith('coach/')}
        assert len(source)==849 and tree(source)==SRC
        assert {k:h(v) for k,v in source.items()}==json.loads(a['source.manifest.json'])
        assert h(a['recipe.json'])==RECIPE and h(a['web.manifest.json'])==WEB
        cfg=json.loads(a['recipe.json'])
        assert len(cfg['flags'])==34 and 'WS_M02_UNIFIED_RIDER_SPEED' not in cfg['flags']
        for k,v in cfg['versions'].items(): assert read((canvas if k=='@napi-rs/canvas' else deps/k)/'package.json')['version']==v,k
        for k,v in cfg['pinnedThree'].items(): assert sha(deps/'three'/k)==v,k
        assert h(b['play.mjs'])==LAUNCH
        assert a['web.manifest.json']==b['web.manifest.json']
        assert h(b['web.receipt.json'])==json.loads(a['web-coach.json'])['receipt']
        assert b['web.receipt.json']==a['web-coach.receipt.json']
        manifest=json.loads(a['web.manifest.json'])
        assert len(manifest)==100 and sum(x['bytes'] for x in manifest)==28063063
        assert {'web/'+x['name'] for x in manifest}=={k for k in b if k.startswith('web/')}
        for x in manifest:
            data=b['web/'+x['name']]
            assert len(data)==x['bytes'] and h(data)==x['sha256']
        res=json.loads(a['resources.json'])
        assert len(res)==5
        for k,x in res.items(): assert h(a[x['file']] if 'file' in x else b['web/'+x['existingWeb']])==x['sha256'],k
        for k,v in a.items(): put(out/k,v)
        for k,v in b.items():
            if k=='play.mjs' or k.startswith('runtime/'): put(out/k,v)
            if k.startswith('web/') and k!='web/index.html' and not k.startswith('web/assets/'): put(out/'fixed'/k[4:],v)
        assert sum(p.is_file() for p in (out/'fixed').rglob('*'))==70
        mod=out/'node_modules'
        (mod/'@napi-rs').mkdir(parents=True)
        for p in deps.iterdir():
            if not p.name.startswith('.') and p.name!='@napi-rs': (mod/p.name).symlink_to(p.resolve())
        (mod/'@napi-rs/canvas').symlink_to(canvas)
        assert sha(src)==srcSHA and sha(web)==webSHA
        audit=dict(commit='f9ce431b961a466cb44cfa655973a391966fcc55',sourceZip=srcSHA,webZip=webSHA,recipe=RECIPE,
           count=849,source=SRC,webItems=100,webBytes=28063063,web=WEB,static=70,bindings=len(res),flags=34,
           versions=cfg['versions'],threePins=len(cfg['pinnedThree']),launcher=LAUNCH,fullHost='HOLD: older field + REC objects unavailable')
        put(out/'inputs-audit.json',(json.dumps(audit,indent=2)+'\n').encode())
        print('PASS',audit)
