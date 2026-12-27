"""One low-priority offline run, no imported state. Keep the 103 resource checks."""
from pathlib import Path
from hashlib import sha256
import json, os, subprocess, sys, shutil, time, signal
from zipfile import ZipFile
if not __debug__:raise RuntimeError("assertions required")
os.umask(0o077)
here=Path(__file__).resolve().parent
archive,game,browser,dest=map(lambda p:Path(p).resolve(),sys.argv[1:])
def h(p):return sha256(p.read_bytes()).hexdigest()
def peers():return len(list(Path('/tmp').glob('playwright-artifacts-*')))
def mem():return int(next(i.split()[1] for i in Path('/proc/meminfo').read_text().splitlines() if i.startswith('MemAvailable:')))//1024
def log(status,**attrs):print(json.dumps(dict(status=status,markers=peers(),availableMiB=mem(),unix=int(time.time()),**attrs)),flush=True)
def exact():
    assert h(archive)=='5d643dccf445aac2a7181126842628d8bc9aaf6a6fc2a83eb2eb42a59c1f26ae'
    with ZipFile(archive) as z:
        names={p.relative_to(game).as_posix() for p in game.rglob('*') if p.is_file() and not p.is_symlink()}
        assert len(names)==len(z.namelist())==123 and z.testzip() is None
        for k in names:assert z.read(archive.stem+'/'+k)==(game/k).read_bytes(),k
    check=subprocess.check_output(['node',game/'play.mjs','--verify']).decode().strip()
    assert check=='OK 101 8f4c748acd67bd7522f91d62f39583c7ceb607a872567e5d756787d5d4c99712'
assert not dest.exists() and not (dest.parent/'once.log').exists()
assert h(browser)=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
driver=here/'entry.mjs'
subprocess.run(['node','--check',driver],check=True)
exact()
log('verified',driver=h(driver),css=h(here/'walk.css'),archive=h(archive))
ready=time.monotonic()
while peers() or mem()<5650:
    if time.monotonic()-ready>300:raise RuntimeError('shared computer busy')
    time.sleep(4)
assert min(shutil.disk_usage(dest.parent).free,shutil.disk_usage('/tmp').free)>1024**3
start=time.monotonic()
with (dest.parent/'once.log').open('x') as f:
    env={'PATH':os.environ['PATH'],'HOME':str(dest.parent),'LANG':'C.UTF-8','CHROMIUM_BIN':str(browser),'GOMAXPROCS':'2','OPENBLAS_NUM_THREADS':'1','OMP_NUM_THREADS':'1'}
    log('idle-start',browser=h(browser))
    p=subprocess.Popen(['chrt','--idle','0','ionice','-c','3','nice','-n','19','node',driver,game,dest],
       stdout=f,stderr=subprocess.STDOUT,start_new_session=True,env=env)
    low=mem();last=start
    while p.poll() is None:
        try:p.wait(timeout=3);break
        except subprocess.TimeoutExpired:pass
        low=min(low,mem())
        if time.monotonic()-last>45:
            log('active',elapsed=round(time.monotonic()-start));last=time.monotonic()
        if low<3800 or peers()>1 or time.monotonic()-start>=610:
            log('stop');os.killpg(p.pid,signal.SIGTERM)
            try:p.wait(timeout=10)
            except subprocess.TimeoutExpired:os.killpg(p.pid,signal.SIGKILL);p.wait()
            break
    log('closed',code=p.returncode,minAvailableMiB=low,elapsed=round(time.monotonic()-start))
exact()
log('post-verified',members=123)
sys.exit(p.returncode)
