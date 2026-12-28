"""Verify an existing 63 source and delivery, without touching the original files."""
from pathlib import Path
import json,hashlib,subprocess,sys
assert __debug__
BASE='54946666744e73fb7a04f08e4ecc4f8946621537'
ROOT='c904e5237d2bdf7475369a4d2f63e4f299c8aaa3604ed359727206854fd96513'
WEB='84b734187b5d1213b64965e5cae3a1ad08b603a232fc51af2a4362e9a13f90cb'
BOOT='98e68d631bb61b172671c55c1fa945e51b446c9d84f1d6cc6c45906b2b49be94'
RUNTIME='a340a2adca614f8eaf04309fa599d2cf146e21f8521491d1a6d3117af4153a99'
def sha(b):return hashlib.sha256(b).hexdigest()
def h(f):return sha(f.read_bytes())
def j(f):return json.loads(f.read_bytes())
def inventory(root):
    return {p.relative_to(root).as_posix():p.read_bytes() for top in root.iterdir() if top.name!='node_modules'
            for p in ([top] if top.is_file() else top.rglob('*')) if p.is_file()}
def tree(files):
    x=hashlib.sha256()
    for k,b in sorted(files.items()):x.update(k.encode()+b'\0'+b+b'\0')
    return x.hexdigest()
def manifest(files):
    return sha(json.dumps([dict(name=k,bytes=len(b),sha256=sha(b))for k,b in sorted(files.items())],
                          ensure_ascii=False,separators=(',',':')).encode())
def check(base,delivery):
    anchor=j(base/'result.json')
    assert h(base/'result.json')=='ba0183a7080a7a410d5b46d7f49e8bf03d2db86d18197ec1deb6c2daa6162942'
    src=inventory(base/'coach')
    assert tree(src)==ROOT==anchor['source'] and len(src)==854
    receipt=j(delivery/'web.receipt.json')
    assert receipt['sourceCommit']==BASE and receipt['sourceTreeSHA256']==ROOT
    sums=(delivery/'SHA256SUMS').read_text().splitlines()
    assert len(sums)==126
    for line in sums:
        wanted,rel=line.split('  ',1)
        assert (delivery/rel).resolve().is_relative_to(delivery.resolve())
        assert h(delivery/rel)==wanted
    web=inventory(delivery/'web')
    assert len(web)==101 and manifest(web)==WEB==anchor['web']==h(delivery/'web.manifest.json')
    assert web==inventory(base/'runner/web')
    runtime=inventory(delivery/'runtime')
    assert len(runtime)==17 and manifest(runtime)==RUNTIME==receipt['runtimeComponentsManifestSHA256']
    assert runtime==inventory(base/'runner/runtime')
    assert h(delivery/'play.mjs')==BOOT and h(delivery/'Play-High.cmd')=='b167ded1f322e20495853313f5f96ff5bcc02f341b4d65d6847e310fa33dcc62'
    assert 'node play.mjs --high' in (delivery/'Play-High.cmd').read_text()
    for k,v in anchor['versions'].items():assert j(base/'coach/node_modules'/k/'package.json')['version']==v
    assert j(base/'flags.json')==anchor['observed']['flags']
    verify=subprocess.check_output(['node','play.mjs','--verify'],cwd=delivery,text=True).strip()
    assert verify=='OK 101 '+WEB
    return dict(base=BASE,source=tree(src),sources=len(src),web=manifest(web),webFiles=len(web),runtime=RUNTIME,
                runtimeFiles=len(runtime),deliveryFiles=len(sums),launcher=BOOT,verify=verify,versions=anchor['versions'],
                flags=len(anchor['observed']['flags']),build=h(base/'result.json'))
if __name__=='__main__':
    print(json.dumps(check(*map(lambda s:Path(s).resolve(),sys.argv[1:])),indent=2))
