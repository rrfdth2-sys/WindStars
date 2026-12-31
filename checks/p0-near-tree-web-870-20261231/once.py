"""One non-blocking renderer lease for the original high-quality entry only."""
import sys,os,hashlib,subprocess,shutil,json,time,fcntl
from pathlib import Path
assert __debug__
os.umask(0o077)
home=Path(__file__).resolve().parent
source,binary,app,out=[Path(i).resolve() for i in sys.argv[1:]]
def h(f):return hashlib.sha256(f.read_bytes()).hexdigest()
assert h(source/'build.json')=='d0ab39631d9b99d4ed58c5e52cf51bd35c2af950e73fda8c85091cbeabe8e573'
b=json.loads((source/'build.json').read_bytes())
assert h(app/'play.mjs')=='a368ee16b4a75e511a948d7084efe49a5e6072cd146342893955da7eb598241f'
assert h(binary)=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
assert b['source']=='3a2fafd34ad403a461a095772144d1142f2a98225306765c323f5598e2dbc024' and b['tsc']
assert b['manifest']=='029368e6c0c4ef63d3b366165e71f172850523d2460c030b5e493103d23f4917'
assert b['assetsLinked']==70 and b['flags']==57 and b['pins']==96
assert subprocess.check_output(['node','play.mjs','--verify'],cwd=app,text=True).strip()==b['verify']
previous=home.parent/'p0-near-tree-870-20261231'
gate=previous/'gate.mjs'
assert h(gate)=='87ae3b4fff663e7a63d87851e647a892630a1a27f962e4f6432bf7427963c990'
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
if s['freeMiB']<4096 or s['diskMiB']<800:end('HOLD / resource limit, NOT RUN',72)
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
 rc=subprocess.run(['timeout','--signal=TERM','--kill-after=10s','830s','nice','-n','10','ionice','-c3','taskset','-c','0-5','node',home/'raster.mjs',out,binary,app]).returncode
 s['elapsedS']=round(time.monotonic()-a,3)
 end('HOLD / incomplete' if rc else 'Completed. Check individual results.',rc)
