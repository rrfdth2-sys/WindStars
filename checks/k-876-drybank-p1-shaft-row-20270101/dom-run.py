"""Single non-blocking DOM session. Remains separate from the WebGL game."""
import subprocess,sys,os,hashlib,json,fcntl,shutil,time
from pathlib import Path
if not __debug__:raise SystemExit('enable assertions')
os.umask(0o077)
run,browser,runtime=map(lambda n:Path(n).resolve(),sys.argv[1:])
here=Path(__file__).resolve().parent
driver=here/'dom.mjs'
assert not run.exists()
run.mkdir(mode=0o700)
env=dict(HOME=str(run),TMPDIR=str(run),LANG='C.UTF-8',PATH=os.environ['PATH'])
mem=int(next(q.split()[1]for q in Path('/proc/meminfo').read_text().splitlines()if q.startswith('MemAvailable:')))//1024
if mem<2400 or shutil.disk_usage(run).free<400*1048576:raise SystemExit('HOLD / resources')
with open('/tmp/windstars-render-serial.lock','a')as lock:
 try:fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
 except BlockingIOError:raise SystemExit('HOLD / renderer busy')
 t=time.monotonic()
 rc=subprocess.run(['timeout','--kill-after=5s','155s','node',driver,runtime,browser,run],env=env,cwd=run).returncode
 stamp=dict(driver=hashlib.sha256(driver.read_bytes()).hexdigest(),elapsed=round(time.monotonic()-t,3),exit=rc,lease='nonblocking',attempts=1,scope='DOM only')
 (run/'dom-lease.json').write_text(json.dumps(stamp,indent=1)+'\n')
 sys.exit(rc)
