"""One private offline game session. Yield to any other Playwright activity."""
import tempfile, os, sys, signal, subprocess, time, hashlib, fcntl, shutil, re
from pathlib import Path
assert __debug__
os.umask(0o077)
here=Path(__file__).resolve().parent
entry,browser,out=map(lambda s:Path(s).resolve(),sys.argv[1:4])
assert hashlib.sha256(browser.read_bytes()).hexdigest()=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
assert not out.exists() and out.parent.is_dir()
def mem():return int(next(s for s in Path('/proc/meminfo').read_text().splitlines() if s.startswith('MemAvailable:')).split()[1])//1024
def free(d):return shutil.disk_usage(d).free//1048576
def others():return len(list(Path('/tmp').glob('playwright-artifacts-*')))
def emit(*a):print(time.strftime('%H:%M:%S',time.gmtime()),*a,flush=True)
available=sorted(os.sched_getaffinity(0))
cpus=available[:max(1,len(available)*68//100)]
os.sched_setaffinity(0,cpus)
emit('cpus',len(cpus),'of',len(available),'ramMiB',mem())
lock=open('/tmp/windstars-render-serial.lock','a')
emit('waiting for browser slot')
signal.alarm(460)
fcntl.flock(lock.fileno(),fcntl.LOCK_EX)
signal.alarm(0)
for i in range(4):
    if others() or mem()<5000 or free(out.parent)<512 or free('/tmp')<800:
        raise SystemExit('Waiting for the other session or for memory')
    if i<3:time.sleep(2)
out.mkdir()
with tempfile.TemporaryDirectory(prefix='ws137-') as profile:
    emit('start',out.name,mem(),free(out),others())
    p=subprocess.Popen(['nice','-n','12','node',str(here/'bench.mjs'),str(entry),str(out),profile,*sys.argv[4:]],
      env={'PATH':os.environ['PATH'],'LANG':'C.UTF-8','HOME':profile,'CHROMIUM_BIN':str(browser)},start_new_session=True)
    low=mem();started=time.monotonic();samples=0
    total=int(Path('/proc/meminfo').read_text().split()[1])//1024
    def cpu():
        ticks=list(map(int,Path('/proc/stat').read_text().splitlines()[0].split()[1:9]))
        return sum(ticks),ticks[3]+ticks[4]
    start=cpu();peakProcs=0;union=set();maxBrowser=0
    try:
        while p.poll() is None:
            try:p.wait(timeout=1);break
            except subprocess.TimeoutExpired:pass
            low=min(low,mem());samples+=1
            live=0
            for q in Path('/proc').glob('[0-9]*'):
                try:
                    if (q/'comm').read_text().strip() not in ('chromium','chrome','headless_shell'):continue
                    union.update(os.sched_getaffinity(int(q.name)))
                    live+=1
                except (OSError,ValueError):pass
            if len(union)>len(cpus):raise SystemExit('unexpected browser CPU affinity')
            peakProcs=max(peakProcs,live)
            maxBrowser=max(maxBrowser,others())
            if time.monotonic()-started>(455 if sys.argv[4]=='pixels' else 430) or others()>1 or mem()<3072 or free(out)<384 or free('/tmp')<400:
                emit('yield own session',others(),mem(),free(out))
                raise SystemExit(7)
    finally:
        if p.poll() is None:
            os.killpg(p.pid,signal.SIGTERM)
            try:p.wait(timeout=8)
            except subprocess.TimeoutExpired:os.killpg(p.pid,signal.SIGKILL);p.wait()
    stop=cpu()
    emit('usage',round(time.monotonic()-started,3),samples,peakProcs,len(union),maxBrowser,
         round(100*(1-(stop[1]-start[1])/max(1,stop[0]-start[0])),3),round(100*(1-low/total),3))
    emit('end',p.returncode,low,free(out),others())
    sys.exit(p.returncode)
