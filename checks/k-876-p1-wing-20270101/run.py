"""One non-blocking full Chromium smoke, same authenticated former QA HOME. No real player paths."""
import sys,os,hashlib,json,time,fcntl,subprocess,shutil
from pathlib import Path
if not __debug__:raise SystemExit('enable assertions')
os.umask(0o077)
app,browser,runtime,seed,previous,last,dry=[Path(x).resolve() for x in sys.argv[1:]]
assert not app.exists()
app.mkdir(mode=0o700)
here=Path(__file__).resolve().parent
driver=here/'wing.mjs'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
s=driver.read_text()
assert not any(t in s for t in ['.setItem(','.removeItem(','.clear(','.route(','.addInitScript(','.dispatchEvent(','.click(','Storage.set','game.warp','new SaveBook','--disable-webgl','--disable-gpu','--disable-software-rasterizer','setStorageState','setCurrentTime','toDataURL(','screenshot(','setInputFiles','Storage.prototype', 'setItem(', 'delete localStorage', 'Page.reload', 'touchCancel', 'Emulation.set', 'localStorage[', 'sessionStorage'])
subprocess.run(['node','--check',driver],check=True)
candidate=json.loads((here/'origin.json').read_text())['info']
def verify_origin():
 assert subprocess.check_output([sys.executable,'-B',here/'origin.py',seed,previous,last,dry])==(here/'origin.json').read_bytes()
verify_origin()
launcher=runtime/'P1-Driving-QA'/'driving.mjs'
assert sha(launcher)==candidate['launcher']
assert sha(browser)==candidate['chromium']
env={'PATH':os.environ['PATH'],'HOME':str(app),'TMPDIR':str(app),'LANG':'C.UTF-8','NODE_ENV':'production'}
assert subprocess.check_output(['node','driving.mjs','--verify'],cwd=launcher.parent,env=env,text=True).strip()=='OK 101 '+candidate['web']
assert not any(app.iterdir())
lease=dict(candidate=candidate['web'],driver=sha(driver),build=sha(here/'origin.json'),started=False,exclusive=False,attempts=0,freeMiB=int(next(line.split()[1]for line in Path('/proc/meminfo').read_text().splitlines() if line.startswith('MemAvailable:')))//1024,diskMiB=shutil.disk_usage(app).free//1048576)
def write():(app/'lease.json').write_text(json.dumps(lease,indent=1)+'\n')
def end(msg,rc):
 lease.update(result=msg,exit=rc);write();print(msg,flush=True);sys.exit(rc)
if lease['freeMiB']<4096 or lease['diskMiB']<900:end('HOLD / resources',72)
env['HOME']=str(seed)
with open('/tmp/windstars-render-serial.lock','a')as lock:
 lease['attempts']=1
 try:fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
 except BlockingIOError:end('HOLD / renderer busy',73)
 lease['exclusive']=True;write()
 names=subprocess.check_output(['ps','-eo','comm=,state='],text=True).splitlines()
 if any(n.split()[0].lower() in ('chrome','chromium','headless_shell','chrome-headless','chrome-headless-shell','blender','firefox','xvfb') and n.split()[-1]!='Z'for n in names if n.strip()):end('HOLD / active renderer',74)
 verify_origin()
 lease['started']=True;write();t=time.monotonic()
 with open(app/'wing.log','xb')as dst:
  rc=subprocess.run(['timeout','--signal=TERM','--kill-after=20s','1320s','nice','-n','10','ionice','-c3','node',driver,app,browser,runtime,seed],stdout=dst,stderr=subprocess.STDOUT,env=env,cwd=app).returncode
 lease['elapsedS']=round(time.monotonic()-t,3)
 end('HOLD / inspect wing.jsonl'if rc else'Completed / check wing.jsonl',rc)
