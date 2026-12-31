"""Run inside extracted private directory. Output must not yet exist."""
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
    for k in m['executables']:
        p=base/k;assert k in m['hashes'];p.chmod(p.stat().st_mode|stat.S_IXUSR)
    print('Verified',len(actual),'files on',platform.system(),platform.machine(),flush=True)
    assert subprocess.check_output(['node','--version'],env={'PATH':os.environ['PATH']}).strip()==b'v24.24.0'
    return m
if __name__=='__main__':
    if len(sys.argv)!=2:raise SystemExit('Run python3 -B rebuild.py /path/to/new-output')
    m=verify();out=Path(sys.argv[1]).resolve()
    assert not out.exists() and base not in out.parents and base!=out
    subprocess.run([sys.executable,'-B',str(base/'build.py'),str(base/'source'),str(base/'reference'),str(base/'recipe'),
                    str(base/'observe.mjs'),str(out)],env={'PATH':os.environ['PATH'],'LANG':'C.UTF-8'},check=True)
    for k in m['match']:
        assert sha(out/k)==m['hashes']['expected/'+k],k
    print('PASS',m['stage'],m['match'])
