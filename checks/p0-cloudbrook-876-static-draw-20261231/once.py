"""One non-blocking renderer lease for the original high-quality entry only."""
import sys,os,hashlib,subprocess,shutil,json,time,fcntl
from pathlib import Path
assert __debug__
os.umask(0o077)
home=Path(__file__).resolve().parent
source,binary,app,out=[Path(i).resolve() for i in sys.argv[1:]]
def h(f):return hashlib.sha256(f.read_bytes()).hexdigest()
assert h(source/'src/cartography/m02-s43-install.ts')=='c29b6ecab45c1ef4c06d098fd62975441d8aee936dead12cb5c5c1fb2c812a40'
assert h(source/'src/cartography/m02-s43-carrier.ts')=='23d912c4cd3abc6b563585d5fc4e4203567601c39c3bab3940a6d161693ac656'
b=dict(source='9040000a2119be6af4e44487781c897398890d60aab8d9d20800bdeac1a523b3',manifest='df1be56ee50f45b8656c6f781482c472be0a85fb7af144b202ec68acb158e72e')
assert h(app/'play.mjs')=='9b253ca6be0a06f9103151fb4a3fd347fc44bd819c2a81d2ce52f1fc73577974'
assert h(binary)=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
assert subprocess.check_output(['node','play.mjs','--verify'],cwd=app,text=True).strip()=='OK 101 '+b['manifest']
gate=home/'gate.mjs'
files=[home/'raster.mjs',gate,home/'probe.mjs']
for k in files:subprocess.run(['node','--check',k],check=True)
assert not out.exists() and not out.is_relative_to(source) and not out.is_relative_to(app)
out.mkdir()
s=dict(source=b['source'],web=b['manifest'],launcher=h(app/'play.mjs'),chromium=h(binary),drivers={k.name:h(k)for k in files},attempts=0,exclusive=False,started=False)
def save(): (out/'lease.json').write_text(json.dumps(s,indent=1)+'\n')
def end(msg,code=0):
 s.update(result=msg,exit=code)
 save();print(msg,flush=True);sys.exit(code)
s['freeMiB']=int(next(l.split()[1] for l in Path('/proc/meminfo').read_text().splitlines() if l.startswith('MemAvailable:')))//1024
s['diskMiB']=shutil.disk_usage(out).free//(1024**2)
save()
if s['freeMiB']<4096 or s['diskMiB']<512:end('HOLD / resource limit, NOT RUN',72)
with open('/tmp/windstars-render-serial.lock','a') as lock:
 s['attempts']=1
 try:fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
 except BlockingIOError:end('HOLD / renderer busy, NOT RUN',73)
 s['exclusive']=True;save()
 tasks=subprocess.check_output(['ps','-eo','comm=,state='],text=True)
 if any(t.split()[0].lower() in ('chrome','chromium','headless_shell','chrome-headless','chrome-headless-shell','blender','firefox','xvfb') and t.split()[-1]!='Z' for t in tasks.splitlines() if t.strip()):end('HOLD / active renderer, NOT RUN',74)
 s['started']=True;save()
 a=time.monotonic()
 print('Lease acquired, starting one Web profile.',flush=True)
 rc=subprocess.run(['timeout','--signal=TERM','--kill-after=10s','695s','nice','-n','10','ionice','-c3','taskset','-c','0-5','node',home/'raster.mjs',out,binary,app]).returncode
 s['elapsedS']=round(time.monotonic()-a,3)
 end('HOLD / incomplete' if rc else 'Completed. Check individual results.',rc)
