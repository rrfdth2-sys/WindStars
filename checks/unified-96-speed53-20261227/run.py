"""Use one idle-priority offline browser on the shared cloud computer. No external transfers."""
from integrate import *
import time, signal, shutil
def peers():return len(list(Path('/tmp').glob('playwright-artifacts-*')))
def mem():return int(next(i.split()[1] for i in Path('/proc/meminfo').read_text().splitlines() if i.startswith('MemAvailable:')))//1024
def launch(driver,game,walk,binary,dest,width):
    assert width in ('576','844') and not dest.exists()
    assert h(binary)=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
    assert subprocess.check_output([binary,'--version']).decode().strip()=='Chromium 158.0.8127.0'
    assert h(walk/'checkpoint.local.json')==j(walk/'walk.json')['slot']
    subprocess.run(['node','--check',driver],check=True)
    subprocess.run(['node',game/'runner/play.mjs','--verify'],check=True)
    def log(state,**kwargs):print(json.dumps(dict(state=state,availableMiB=mem(),markers=peers(),unix=int(time.time()),**kwargs)),flush=True)
    deadline=time.monotonic()+1140
    log('ready',driver=h(driver))
    while peers() or mem()<5650:
        if time.monotonic()>=deadline-100:raise RuntimeError('other work active')
        time.sleep(4)
    assert min(shutil.disk_usage(dest.parent).free,shutil.disk_usage('/tmp').free)>1024**3
    log('idle-start',width=width)
    with (dest.parent/(dest.name+'.log')).open('x') as f:
        job=subprocess.Popen(['chrt','--idle','0','ionice','-c','3','nice','-n','19','node',driver,game,walk,dest],
               env={**env(dest.parent),'CHROMIUM_BIN':str(binary),'WS_VIEW':width},stdout=f,stderr=subprocess.STDOUT,start_new_session=True)
        low=mem();last=time.monotonic()
        while job.poll() is None:
            try:job.wait(timeout=4);break
            except subprocess.TimeoutExpired:pass
            low=min(low,mem())
            if time.monotonic()-last>55:
                log('running');last=time.monotonic()
            if low<3800 or peers()>2 or time.monotonic()>=deadline:
                log('stop');os.killpg(job.pid,signal.SIGTERM)
                try:job.wait(timeout=10)
                except subprocess.TimeoutExpired:os.killpg(job.pid,signal.SIGKILL);job.wait()
                break
        log('closed',status=job.returncode,minAvailableMiB=low)
        if job.returncode:raise SystemExit(job.returncode)
if __name__=='__main__':launch(*(Path(s).resolve() for s in sys.argv[1:-1]),sys.argv[-1])

