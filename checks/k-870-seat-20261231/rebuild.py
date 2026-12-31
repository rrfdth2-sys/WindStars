"""Offline rebuild from a clean, extracted WindStars private kit. Python 3.12, Node 24.24.0."""
import hashlib,json,os,platform,shutil,subprocess,sys
from pathlib import Path
if not __debug__:raise RuntimeError("Assertions must be enabled")
os.umask(0o077)
kit=Path(__file__).resolve().parent
def h(f):return hashlib.sha256(f.read_bytes()).hexdigest()
def read(p):return json.loads(p.read_bytes())
def pin(k,hash):
    p=kit/k
    assert p.is_file() and not p.is_symlink() and h(p)==hash,k
def verify():
    q=read(kit/'bundle.json')
    names=set()
    for p in kit.rglob('*'):
        assert not p.is_symlink(),p
        if p.is_file() and p!=kit/'bundle.json':names.add(p.relative_to(kit).as_posix())
    assert set(q['files'])==names,sorted(set(q['files'])^names)[:5]
    for k,digest in q['files'].items():pin(k,digest)
    assert sum(k.startswith('seat/coach/') for k in names)==870
    assert sum(k.startswith('front/coach/') for k in names)==870
    assert sum(k.startswith('Four/coach/') for k in names)==857
    assert sum(k.startswith('node_modules/') for k in names)==3234
    assert sum(k.startswith('webA/runner/web/') for k in names)==101
    assert all(k.startswith('node_modules/') and k in names for k in q['executables'])
    print('Offline kit members verified',len(names),flush=True)
    return q
def rebuild(out):
    assert not out.exists() and not out.is_relative_to(kit) and not kit.is_relative_to(out)
    assert platform.system()=='Linux' and platform.machine()=='x86_64'
    assert shutil.disk_usage(out.parent).free>800*1024**2
    assert subprocess.check_output(['node','-v'],env={'PATH':os.environ['PATH']}).strip()==b'v24.24.0'
    sealed=verify()
    out.mkdir()
    for k in ['node_modules','Four','front','seat','inputs','ref','webA']:
        shutil.copytree(kit/k,out/k)
    for k in sealed['executables']:
        p=out/k;p.chmod(p.stat().st_mode|0o100)
    for k in ['front','seat']:(out/k/'coach/node_modules').symlink_to(out/'node_modules',target_is_directory=True)
    art=read(kit/'expected/assets.json')
    assert len(art)==70
    for r in art:
        k=r['name'];assert '..' not in Path(k).parts and not k.startswith('/')
        src=out/'webA/runner/web'/k;assert h(src)==r['sha256']
        dst=out/'public'/k;dst.parent.mkdir(exist_ok=True,parents=True);os.link(src,dst)
    env=dict(PATH=os.environ['PATH'],HOME=str(out),LANG='C.UTF-8')
    def py(script,*args):subprocess.run([sys.executable,'-B',str(kit/'tools'/script),*map(str,args)],cwd=out,env=env,check=True)
    py('compile.py',out/'front',out/'seat',out,kit/'tools/build128.py',kit/'expected')
    matched={}
    for k in ['front','seat']:
        for f in ['observed.json','manifest.json','runner/play.mjs','runner/Play-High.cmd']:
            target=out/k/'web1'/f
            assert target.read_bytes()==(kit/'expected'/k/f).read_bytes(),(k,f)
            matched[k+'/'+f]=h(target)
        actual=read(out/k/(k+'-actual.json'))
        expected=read(kit/'expected'/(k+'-actual.json'))
        for t in [actual,expected]:
            for field in ['elapsedS','maxBuildChildKiB']:t.pop(field)
        assert actual==expected
    desktop=out/'WindStars-Mirror-K-Seat-20261231'
    py('profile.py',out/'seat/web1/runner',desktop,out/'host.json')
    assert read(out/'host.json')==read(kit/'expected/host.json')
    assert (desktop/'play.mjs').read_bytes()==(kit/'expected/isolated-play.mjs').read_bytes()
    shutil.copyfile(kit/'PLAY.zh-CN.txt',desktop/'PLAY.zh-CN.txt')
    shutil.copyfile(out/'seat/web1/manifest.json',desktop/'web.manifest.json')
    assert (desktop/'Play-High.cmd').read_bytes()==(kit/'webA/runner/Play-High.cmd').read_bytes()
    result=subprocess.check_output(['node','play.mjs','--verify'],cwd=desktop,env=env,text=True).strip()
    assert result==read(out/'host.json')['verify']
    assert verify()==sealed
    receipt=dict(members=len(sealed['files']),matched=matched,archiveUnchanged=True,profile=read(out/'host.json')['profile'],
                 entry=result,independentOffline=True,gameplay='NOT RUN by rebuild.py',Android='NOT RUN')
    (out/'offline-readback.json').write_text(json.dumps(receipt,indent=2)+'\n')
    print('OFFLINE PASS',result)
if __name__=='__main__':
    if len(sys.argv)!=2:raise SystemExit('Use python3 -B rebuild.py --verify or python3 -B rebuild.py ../fresh-out')
    if sys.argv[1]=='--verify':verify()
    else:rebuild(Path(sys.argv[1]).resolve())
