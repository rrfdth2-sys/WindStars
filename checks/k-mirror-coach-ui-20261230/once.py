"""One nonblocking shared graphics lease. Never retry this directory."""
from pathlib import Path
import sys,os,fcntl,hashlib,shutil,json,subprocess,time
assert __debug__
os.umask(0o077)
here=Path(__file__).resolve().parent
source,binary,work=[Path(q).resolve()for q in sys.argv[1:4]]
script=here/'desk.mjs'
check=source/'build.json';run=source/'web1/runner'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(here/'walk.mjs')=='09e0e6edd22ab7d89bea70b92f0ffca21e183de12a3687d4f097d099f1f55d8a'
original=sha(check)=='b492f86a342057fe74322161f7562b42c873fb1e97d8bb07e7a66b65d0857f5d'
if not original:
 d=json.loads((here/'delta.json').read_bytes())
 assert sha(check)==d['check'] and d['patch']==sha(here/'seat.patch')
b=json.loads(check.read_bytes())
assert (not original or b['base']=='3771d1c9562b010e76c44aed9769e1072a7faaa5') and sha(source/'web1/manifest.json')==b['manifestFile']
assert sha(binary)=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
assert sha(run/'play.mjs')==b['launcher']
assert subprocess.check_output(['node','play.mjs','--verify'],cwd=run,text=True).strip()==b['verify']
assert not any(x in script.read_text()for x in ['addInitScript','setItem(','setInputFiles','dispatchEvent(','.click(','page.reload','page.mouse','game.warp','screenshot(','readPixels(','.keyboard.','NativeBridge'])
subprocess.run(['node','--check',script],check=True)
assert not work.exists() and not work.is_relative_to(source)
if original:
 assert b['source']=='dae9a1a4217d626758676f0fdbaa089a42fc6f24338bc62cd63bdfc9b588742e'
 assert b['manifest']=='534901f6afc0e6538972a02b05fb947496c3819838c35da4fef7bb969942d10c'
else:
 assert b['source']==d['source'] and b['manifest']==d['manifest'] and b['base']=='e9b65919f037bf467573583370b9298df2e876c4'
assert b['pins']==96 and b['tsc'] and b['flags']==57 and b['assetsLinked']==70
assert sha(source/'web1/observed.json')==b['observed']
if sys.argv[4:]==['--check']:
 print('Preflight only. No renderer access.',sha(script));sys.exit(0)
assert len(sys.argv)==4
work.mkdir()
for k in ['web1','build.json']:(work/k).symlink_to(source/k)
status=dict(input=b['manifest'],original=original,driver=sha(script),walk=sha(here/'walk.mjs'),browser=sha(binary),exclusive=False,attempts=0,started=False,exit=None)
path=work/'once.json'
def store():
 path.write_text(json.dumps(status,indent=2)+'\n')
def finish(code,note):
 status.update(exit=code,result=note)
 store();print(note,code,flush=True);sys.exit(code)
path.touch(exist_ok=False)
store()
free=int(next(t.split()[1]for t in Path('/proc/meminfo').read_text().splitlines()if t.startswith('MemAvailable:')))
if free<4*1024**2 or shutil.disk_usage(work).free<800*1024**2:finish(72,'HOLD / resources, NOT RUN')
with open('/tmp/windstars-render-serial.lock','a')as lock:
 try:fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
 except BlockingIOError:finish(73,'HOLD / renderer busy, NOT RUN')
 status['exclusive']=True;store()
 tasks=subprocess.check_output(['ps','-eo','comm=,state='],text=True)
 if any(t.split()[0].lower() in ('chrome','chromium','headless_shell','chrome-headless','chrome-headless-shell','blender','firefox','xvfb')and t.split()[-1]!='Z'for t in tasks.splitlines() if t.strip()):finish(74,'HOLD / active browser or renderer, NOT RUN')
 status.update(attempts=1,started=True);store()
 started=time.monotonic()
 rc=subprocess.run(['timeout','--signal=TERM','--kill-after=9s','1380s','nice','-n','10','ionice','-c3','taskset','-c','0-5','node',script,work,binary]).returncode
 status['elapsedS']=round(time.monotonic()-started,3)
 finish(rc,'HOLD / interrupted or failed' if rc else 'One touch session completed, see receipt')
