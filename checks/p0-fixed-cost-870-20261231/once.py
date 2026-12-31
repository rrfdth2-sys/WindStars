"""One exclusive offline run, no waiting for another renderer."""
import sys,os,time,json,fcntl,shutil,hashlib,subprocess
from pathlib import Path
assert __debug__
os.umask(0o077)
here=Path(__file__).resolve().parent
app,browser,out=map(lambda k:Path(k).resolve(),sys.argv[1:])
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
s=json.loads((app/'stamp.json').read_bytes())
assert s['labAdapter']==sha(app/'lab-only.mjs') and s['probe']==sha(here/'webtap.mjs')
assert sha(browser)=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
assert s['officialWeb']=='029368e6c0c4ef63d3b366165e71f172850523d2460c030b5e493103d23f4917'
driver=here/'smoke.mjs'
subprocess.run(['node','--check',driver],check=True)
out.mkdir()
record=dict(browser=sha(browser),driver=sha(driver),lab=s['labWeb'],attempts=0,entered=False,held=False,
 freeMiB=int(next(k.split()[1]for k in Path('/proc/meminfo').read_text().splitlines()if k.startswith('MemAvailable:')))//1024,diskMiB=shutil.disk_usage(out).free//1048576)
def save():
 (out/'lease.json').write_text(json.dumps(record,indent=1)+'\n')
def end(note,rc=0):
 record.update(result=note,code=rc)
 save();print(note,flush=True);sys.exit(rc)
if record['freeMiB']<4096 or record['diskMiB']<800:end('NOT RUN resources')
with open('/tmp/windstars-render-serial.lock','a')as lock:
 record['attempts']=1
 try:fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
 except BlockingIOError:end('NOT RUN renderer busy')
 record['held']=True
 tasks=subprocess.check_output(['ps','-eo','comm=,state='],text=True)
 if any(t.split()[0].lower() in ('chrome','chromium','headless_shell','chrome-headless','chrome-headless-shell','blender','firefox','xvfb') and t.split()[-1]!='Z' for t in tasks.splitlines() if t.strip()):end('NOT RUN active renderer')
 record['entered']=True;save()
 a=time.monotonic()
 rc=subprocess.run(['timeout','--signal=TERM','--kill-after=8s','310s','nice','-n','10','ionice','-c3','taskset','-c','0-5','node',driver,out,browser,app]).returncode
 record['elapsedS']=round(time.monotonic()-a,3)
 fcntl.flock(lock,fcntl.LOCK_UN)
 record['released']=True
 end('incomplete'if rc else'finished',rc)
