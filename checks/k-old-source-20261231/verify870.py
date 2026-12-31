"""Verify only. No build, npm installation, profile access or launch."""
import os,sys,stat,hashlib,json,subprocess,platform
from pathlib import Path
if not __debug__:raise RuntimeError("Checks required")
base=Path(__file__).resolve().parent
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def verify():
    m=json.loads((base/'bundle.json').read_bytes());assert platform.system()=='Linux' and platform.machine()=='x86_64'
    actual=set()
    for p in base.rglob('*'):
        assert not p.is_symlink(),p
        if p.is_file() and p!=base/'bundle.json':actual.add(p.relative_to(base).as_posix())
    assert actual==set(m['hashes']),sorted(actual.symmetric_difference(set(m['hashes'])))[:10]
    for k,h in m['hashes'].items():assert sha(base/k)==h,k
    print('Verified',len(actual),'files on',platform.system(),platform.machine(),flush=True)
    return m

if __name__=='__main__':
    from build import inventory,j,h
    m=verify();root=base/'source/coach';s,rows=inventory(root)
    assert s=='b781b2a6ecd3a2f1db5b09544203d6b61aa6696642e02d270b4b4b7bb7c545d7' and len(rows)==870
    assert rows==j(base/'source.manifest.json')
    proof=json.loads((root/'tools/m04-69.mjs').read_text().split('const proof=')[1].split('\nfunction attachRidge')[0])
    assert len(proof['files'])==96 and all(h(root/k)==v for k,v in proof['files'].items())
    assert h(base/'source/flags.json')=='c91cf318d2ae614a6bf620bfca201057ee93250dcb0185fa5fefad8587f31be1'
    assert len(j(base/'source/flags.json'))==40
    assert h(base/'ref/observe.mjs')=='ec261255cd8d724178e87f848675fe942e2f41f8bc2385918b13e09862ec041a'
    assert h(base/'ref/walk.css')=='b99270039b3c72021364d5f138268beae98242d75c7ad03ae82980d6c664cfcd'
    assert h(base/'historical/build128.py')=='6e7d609d5973b0c2f2be51ea4a70f2582a4aaf4d53795c57ae3696d3276de224'
    original=j(base/'historical/manifest.json')
    assert len(original)==101
    art=[r for r in original if r['name']!='index.html' and not r['name'].startswith('assets/')]
    assert len(art)==70 and all(h(base/'reference/web'/r['name'])==r['sha256'] for r in art)
    print('SOURCE ONLY',s,len(rows),'guarded 96','assets 70','flags 40')
