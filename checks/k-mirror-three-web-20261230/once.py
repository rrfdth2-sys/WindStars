"""One nonblocking shared graphics lease. Never retry this directory."""
from pathlib import Path
import sys,os,fcntl,hashlib,shutil,json,subprocess,time
assert __debug__
os.umask(0o077)
here=Path(__file__).resolve().parent
work,binary=[Path(q).resolve()for q in sys.argv[1:3]]
script=here/'touch.mjs'
check=work/'build.json';run=work/'web1/runner'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(check)=='02d3fd5708ba28a848ef3d2c7787b98c26da36ea021b48cf8eef5d663ad83abc'
b=json.loads(check.read_bytes())
assert b['base']=='3771d1c9562b010e76c44aed9769e1072a7faaa5' and sha(work/'web1/manifest.json')==b['manifestFile']
assert sha(binary)=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
assert sha(run/'play.mjs')==b['launcher']
assert subprocess.check_output(['node','play.mjs','--verify'],cwd=run,text=True).strip()==b['verify']
assert not any(x in script.read_text()for x in ['addInitScript','setItem(','setInputFiles','dispatchEvent(','.click(','page.reload','page.mouse','game.warp','screenshot(','readPixels(','.keyboard.','NativeBridge'])
subprocess.run(['node','--check',script],check=True)
assert not (work/'touch').exists() and not (work/'once.json').exists()
if sys.argv[3:]==['--check']:
 print('Preflight only. No renderer access.',sha(script));sys.exit(0)
assert len(sys.argv)==3
status=dict(input=b['manifest'],driver=sha(script),browser=sha(binary),exclusive=False,attempts=0,started=False,exit=None)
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
 rc=subprocess.run(['timeout','--signal=TERM','--kill-after=9s','195s','nice','-n','10','ionice','-c3','taskset','-c','0-5','node',script,work,binary]).returncode
 status['elapsedS']=round(time.monotonic()-started,3)
 finish(rc,'HOLD / interrupted or failed' if rc else 'One touch session completed, see receipt')
