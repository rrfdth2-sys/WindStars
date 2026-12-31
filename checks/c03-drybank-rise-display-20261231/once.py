"""Exclusive lease once or NOT RUN. Never open another cloud renderer."""
import os,sys,json,time,subprocess,hashlib,tempfile,shutil,fcntl
from pathlib import Path
assert __debug__
os.umask(0o077)
app,exe,dest=(Path(k).resolve()for k in sys.argv[1:])
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
deadline=1798741815 # 2026-12-31 18:30:15 UTC
assert deadline-time.time()>100
driver=Path(__file__).with_name('water-touch.mjs').resolve()
assert sha(exe)=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
assert sha(app/'play.mjs')=='79d7bd64ce6204f1848816957fafc4c537b4bd3810516a15a69948b2dc11c04a'
subprocess.run(['node','--check',driver],check=True)
assert subprocess.check_output(['node','play.mjs','--verify'],cwd=app,text=True).strip()=='OK 101 b57d76fc20b0855a1d49e38128984641fc9e43a24fd1d39bd770af45f0009a0c'
assert not dest.is_relative_to(app)
dest.mkdir()
m=dict(executable=sha(exe),launcher=sha(app/'play.mjs'),driver=sha(driver),attempts=0,ran=False,exclusive=False,released=False,
 scratchFreeMiB=shutil.disk_usage(dest).free//1048576,untilUTC=deadline,tempFreeMiB=shutil.disk_usage('/tmp').free//1048576,
 availableMiB=int(next(r.split()[1]for r in Path('/proc/meminfo').read_text().splitlines()if r.startswith('MemAvailable:')))//1024)
def save(): (dest/'lease.json').write_text(json.dumps(m,indent=1)+'\n')
def stop(status,code=0):
 m.update(status=status,code=code)
 save()
 print(status,flush=True)
 sys.exit(code)
if m['scratchFreeMiB']<100 or m['tempFreeMiB']<850 or m['availableMiB']<4608: stop('NOT RUN resources',72)
with open('/tmp/windstars-render-serial.lock','a')as lock:
 m['attempts']=1
 try:fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
 except BlockingIOError:stop('NOT RUN shared renderer in use',73)
 m['exclusive']=True;save()
 try:
  tasks=subprocess.check_output(['ps','-eo','comm=,state='],text=True)
  if any(r.split()[0].lower()in ('chrome','chromium','chrome-headless','headless_shell','chrome-headless-shell','blender','firefox','xvfb')and r.split()[-1]!='Z'for r in tasks.splitlines()if r.strip()):stop('NOT RUN renderer active',74)
  with tempfile.TemporaryDirectory(prefix='drybank-lake-',dir='/tmp')as temp:
   t=time.monotonic();m['ran']=True;m['start']=int(time.time());m['boundS']=min(1135,deadline-m['start']);save()
   with(dest/'session.log').open('x')as log:
    proc=subprocess.run(['timeout','--signal=TERM','--kill-after=10s',str(m['boundS'])+'s','nice','-n','10','ionice','-c3','taskset','-c','0-5','node',driver,dest,exe,app,temp,str(m['boundS'])],stdout=log,stderr=subprocess.STDOUT)
   m['elapsed']=round(time.monotonic()-t,3);m['childExit']=proc.returncode
   if proc.returncode:stop('HOLD stopped',proc.returncode)
   print((dest/'meta.json').read_text()[:1120])
 finally:
  fcntl.flock(lock,fcntl.LOCK_UN);m['released']=True;save()
stop('single offline session closed')
