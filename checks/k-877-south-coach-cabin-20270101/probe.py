"""One non-blocking Chromium Silver Ridge passenger journey, one launch, fresh isolated Linux HOME. No real player paths."""
import sys,os,hashlib,json,time,fcntl,subprocess,shutil
from pathlib import Path
if not __debug__:raise SystemExit('enable assertions')
os.umask(0o077)
app,browser,runtime,proof=[Path(x).resolve() for x in sys.argv[1:]]
assert not app.exists()
app.mkdir(mode=0o700)
here=Path(__file__).resolve().parent
driver=here/'smoke.mjs'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
s=driver.read_text()+(here/'pulse.mjs').read_text()
assert not any(t in s for t in ['.setItem(','.removeItem(','.clear(','.route(','.addInitScript(','.dispatchEvent(','.click(','Storage.set','game.warp','new SaveBook','--disable-webgl','--disable-gpu','--disable-software-rasterizer','setStorageState','setCurrentTime','toDataURL(','screenshot(','setInputFiles','Storage.prototype', 'setItem(', 'delete localStorage', 'Page.reload', 'touchCancel', 'Emulation.set', 'localStorage[', 'sessionStorage'])
subprocess.run(['node','--check',driver],check=True)
candidate=json.loads((proof/'launcher.json').read_text())
launcher=runtime/'play.mjs'
assert sha(proof/'launcher.json')=='2231427c85a724ea5ba06448f9acc9b010932980a21369a66df0562ef0f2bfdf'
assert sha(proof/'build.json')=='a6eb1643c154ebbda1162fa7d70297f3f20790d0778d98ab2656943a8f12e6e4'
assert sha(runtime/'SHA256SUMS')=='e5b5ddf24fb970ca2a46c770800c24aa3a2624bdc3f9468ba995364f15e2fa7e'
subprocess.run(['sha256sum','--quiet','-c','SHA256SUMS'],check=True,cwd=runtime)
assert sha(runtime/'Play-High.cmd')==candidate['cmd'] and sha(launcher)==candidate['launcher']
assert sha(runtime/'web'/'liora.glb')=='cc2b0e4f5699d6973fbde738722dda8aba452e8c2ccc44f9082b25e010363826'
assert sha(browser)==candidate['chromium']
env={'PATH':os.environ['PATH'],'HOME':str(app),'TMPDIR':str(app),'LANG':'C.UTF-8','NODE_ENV':'production'}
assert subprocess.check_output(['node','play.mjs','--verify'],cwd=launcher.parent,env=env,text=True).strip()=='OK 101 '+candidate['web']
assert not any(app.iterdir())
lease=dict(candidate=candidate['web'],driver=sha(driver),walk=sha(here/'pulse.mjs'),build=sha(proof/'launcher.json'),game=sha(runtime/'SHA256SUMS'),hero=sha(runtime/'web'/'liora.glb'),source=candidate['source'],launcher=sha(launcher),cmd=sha(runtime/'Play-High.cmd'),started=False,exclusive=False,attempts=0,freeMiB=int(next(line.split()[1]for line in Path('/proc/meminfo').read_text().splitlines() if line.startswith('MemAvailable:')))//1024,diskMiB=shutil.disk_usage(app).free//1048576)
def write():(app/'lease.json').write_text(json.dumps(lease,indent=1)+'\n')
def end(msg,rc):
 lease.update(result=msg,exit=rc);write();print(msg,flush=True);sys.exit(rc)
if lease['freeMiB']<4096 or lease['diskMiB']<900:end('HOLD / resources',72)
env={'PATH':os.environ['PATH'],'HOME':str(app),'TMPDIR':str(app),'LANG':'C.UTF-8','NODE_ENV':'production'}
with open('/tmp/windstars-render-serial.lock','a')as lock:
 lease['attempts']=1
 try:fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
 except BlockingIOError:end('HOLD / renderer busy',73)
 lease['exclusive']=True;write()
 names=subprocess.check_output(['ps','-eo','comm=,state='],text=True).splitlines()
 if any(n.split()[0].lower() in ('chrome','chromium','headless_shell','chrome-headless','chrome-headless-shell','blender','firefox','xvfb') and n.split()[-1]!='Z'for n in names if n.strip()):end('HOLD / active renderer',74)
 lease['started']=True;write();t=time.monotonic()
 with open(app/'smoke.log','xb')as dst:
  rc=subprocess.run(['timeout','--signal=TERM','--kill-after=20s','1720s','nice','-n','10','ionice','-c3','node',driver,app,browser,runtime,proof],stdout=dst,stderr=subprocess.STDOUT,env=env,cwd=app).returncode
 lease['elapsedS']=round(time.monotonic()-t,3)
 end('HOLD / inspect receipt.json'if rc else'Completed / check receipt.json',rc)
