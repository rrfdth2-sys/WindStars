"""One nonblocking shared graphics lease. Never retry this directory."""
from pathlib import Path
import sys,os,fcntl,hashlib,shutil,json,subprocess,time
assert __debug__
os.umask(0o077)
here=Path(__file__).resolve().parent
source,binary,work=[Path(q).resolve()for q in sys.argv[1:4]]
script=here/'drive.mjs'
app=Path(sys.argv[4]).resolve()
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(here/'stick.mjs')==json.loads((here/'drivers.json').read_bytes())['stick.mjs']
host=json.loads((here/'host.json').read_bytes())
assert sha(script)==json.loads((here/'drivers.json').read_bytes())['drive.mjs']
assert sha(here/'start.jsonl')==json.loads((here/'drivers.json').read_bytes())['start.jsonl']
assert sha(app/'play.mjs')==host['privateLauncher']=='a368ee16b4a75e511a948d7084efe49a5e6072cd146342893955da7eb598241f'
assert sha(app/'Play-High.cmd')==host['cmd']=='b167ded1f322e20495853313f5f96ff5bcc02f341b4d65d6847e310fa33dcc62'
assert sha(source/'build.json')=='d0ab39631d9b99d4ed58c5e52cf51bd35c2af950e73fda8c85091cbeabe8e573'
b=json.loads((source/'build.json').read_bytes())
assert sha(source/'web1/manifest.json')==b['manifestFile']
assert sha(source/'web1/runner/play.mjs')==host['sourceLauncher']==b['launcher']
assert sha(binary)=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
assert b['source']=='3a2fafd34ad403a461a095772144d1142f2a98225306765c323f5598e2dbc024'
assert b['manifest']==host['manifest']=='029368e6c0c4ef63d3b366165e71f172850523d2460c030b5e493103d23f4917'
assert subprocess.check_output(['node','play.mjs','--verify'],cwd=app,text=True).strip()==b['verify']
for file in [script,here/'stick.mjs']:
 assert not any(x in file.read_text()for x in ['addInitScript','setItem(','setInputFiles','dispatchEvent(','.click(','page.reload','page.mouse','game.warp','screenshot(','readPixels(','.keyboard.','NativeBridge','page.goto','ctx.route(','launchPersistentContext'])
 subprocess.run(['node','--check',file],check=True)
assert not work.exists() and not work.is_relative_to(source) and not work.is_relative_to(app)
assert b['pins']==96 and b['tsc'] and b['flags']==57 and b['assetsLinked']==70
assert sha(source/'web1/observed.json')==b['observed']
if sys.argv[5:]==['--check']:
 print('Preflight only. No renderer access.',sha(script));sys.exit(0)
assert len(sys.argv)==5
work.mkdir()
shutil.copyfile(here/'start.jsonl',work/'orders.jsonl')
(work/'app').symlink_to(app)
(work/'host.json').symlink_to(here/'host.json')
status=dict(input=b['manifest'],launcher=host['privateLauncher'],driver=sha(script),walk=sha(here/'stick.mjs'),browser=sha(binary),exclusive=False,attempts=0,started=False,exit=None)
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
 rc=subprocess.run(['timeout','--signal=TERM','--kill-after=9s','19600s','nice','-n','10','ionice','-c3','taskset','-c','0-5','node',script,work,binary]).returncode
 status['elapsedS']=round(time.monotonic()-started,3)
 finish(rc,'HOLD / interrupted or failed' if rc else 'Trip closed normally, judge segments separately')
