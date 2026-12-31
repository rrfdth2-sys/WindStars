"""Single renderer lease for CloudBrook 876. No waiting, no real player profile."""
import hashlib,sys,shutil,subprocess,json,tempfile,time,os,fcntl
from pathlib import Path
assert __debug__
os.umask(0o077)
here=Path(__file__).resolve().parent
app,browser,out=[Path(k).resolve()for k in sys.argv[1:]]
driver=here/'touch.mjs'
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
assert not out.exists()and not out.is_relative_to(app)
assert sha(app/'play.mjs')=='9b253ca6be0a06f9103151fb4a3fd347fc44bd819c2a81d2ce52f1fc73577974'
assert sha(browser)=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
assert subprocess.check_output(['node','play.mjs','--verify'],cwd=app,text=True).strip()=='OK 101 df1be56ee50f45b8656c6f781482c472be0a85fb7af144b202ec68acb158e72e'
subprocess.run(['node','--check',driver],check=True)
out.mkdir()
state=dict(launcher=sha(app/'play.mjs'),browser=sha(browser),driver=sha(driver),attempts=0,exclusive=False,started=False,released=False,
 workFreeMiB=shutil.disk_usage(out).free//1048576,tmpFreeMiB=shutil.disk_usage('/tmp').free//1048576,
 ramMiB=int(next(x.split()[1]for x in Path('/proc/meminfo').read_text().splitlines()if x.startswith('MemAvailable:')))//1024)
def save(): (out/'lease.json').write_text(json.dumps(state,indent=1)+'\n')
def stop(result,code=0):
 state.update(result=result,code=code)
 save();print(result,flush=True);sys.exit(code)
save()
if state['ramMiB']<4608 or state['workFreeMiB']<128 or state['tmpFreeMiB']<900:stop('NOT RUN resources',72)
with open('/tmp/windstars-render-serial.lock','a')as lock:
 state['attempts']=1
 try:fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
 except BlockingIOError:stop('NOT RUN renderer busy',73)
 state['exclusive']=True;save()
 try:
  tasks=subprocess.check_output(['ps','-eo','comm=,state='],text=True)
  if any(r.split()[0].lower()in ('chrome','chromium','chrome-headless','headless_shell','chrome-headless-shell','blender','firefox','xvfb')and r.split()[-1]!='Z'for r in tasks.splitlines()if r.strip()):stop('NOT RUN active renderer',74)
  state['started']=True;save();t=time.monotonic()
  with tempfile.TemporaryDirectory(prefix='cloudbrook-876-touch-',dir='/tmp')as temp:
   proc=subprocess.run(['timeout','--signal=TERM','--kill-after=10s','465s','nice','-n','10','ionice','-c3','taskset','-c','0-5','node',driver,out,browser,app,temp])
  state['elapsedS']=round(time.monotonic()-t,3)
 finally:
  fcntl.flock(lock,fcntl.LOCK_UN);state['released']=True;save()
 stop('HOLD incomplete'if proc.returncode else'closed, inspect observed transitions',proc.returncode)
