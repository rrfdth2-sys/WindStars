"""Serialize the real Studio entry only. No persistent host or browser profile."""
import contextlib
import os
from pathlib import Path
import shutil
import signal
import stat
import subprocess
import sys
import time

@contextlib.contextmanager
def render_slot():
    if not sys.platform.startswith('linux') or os.environ.get('WS_RENDER_SERIAL_HELD')=='1':
        yield
        return
    import fcntl
    fd=os.open('/tmp/windstars-render-serial.lock',os.O_CREAT|os.O_APPEND|os.O_WRONLY|os.O_NOFOLLOW,0o600)
    try:
        if not stat.S_ISREG(os.fstat(fd).st_mode):
            raise SystemExit('HOLD expected the shared lock file')
        def stop(signum,frame):
            raise SystemExit('HOLD renderer busy')
        previous=signal.signal(signal.SIGALRM,stop)
        signal.alarm(int(os.environ.get('WS_LOCK_LIMIT_SECONDS','1200')))
        print('Waiting for shared renderer',time.strftime('%H:%M:%S',time.gmtime()),flush=True)
        try:
            fcntl.flock(fd,fcntl.LOCK_EX)
        finally:
            signal.alarm(0)
            signal.signal(signal.SIGALRM,previous)
        print('Shared slot acquired',time.strftime('%H:%M:%S',time.gmtime()),flush=True)
        yield
    finally:
        os.close(fd)

def main():
    os.umask(0o077)
    if len(sys.argv)!=2 or sys.argv[1] not in ('serve','check'):
        raise SystemExit('candidate-session.py serve | check')
    home=Path(__file__).resolve().parent
    job=Path(os.environ['WS_JOB'])
    if not job.is_absolute() or job.is_symlink() or not job.parent.is_dir():
        raise ValueError('Provide a private absolute job path')
    for k in ['WS_STUDIO','WS_WEB','WS_REVIEW_KIT','WS_GRASS','WS_FOUR','WS_E10']:
        if k in os.environ:
            src=Path(os.environ[k]).resolve(strict=True)
            assert src!=job.resolve() and src not in job.resolve().parents
    job.mkdir(mode=0o700,exist_ok=True)
    node=os.environ.get('WS_NODE','node')
    which='candidate-server.mjs' if sys.argv[1]=='serve' else 'candidate-check.mjs'
    with render_slot():
        if sys.platform.startswith('linux'):
            mem=int(next(x for x in Path('/proc/meminfo').read_text().splitlines() if x.startswith('MemAvailable:')).split()[1])//1024
            if mem<2600 or shutil.disk_usage(job).free<512*1024**2:
                raise SystemExit('HOLD insufficient memory or disk')
            for p in Path('/proc').glob('[0-9]*/comm'):
                try:
                    if p.read_text().strip() in ('chromium','chrome','headless_shell','firefox','chrome-headless'):
                        raise SystemExit('HOLD other active browser')
                except OSError:
                    pass
        env=dict(os.environ,WS_RENDER_SERIAL_HELD='1',GOMAXPROCS='1',UV_THREADPOOL_SIZE='1',
                 OPENBLAS_NUM_THREADS='1',LP_NUM_THREADS='1',OMP_NUM_THREADS='1',PYTHONDONTWRITEBYTECODE='1')
        p=subprocess.run([node,'--max-old-space-size=550','--v8-pool-size=1',str(home/which)],
                         stdin=subprocess.DEVNULL,env=env)
        raise SystemExit(p.returncode)

if __name__=='__main__':main()
