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
assert sha(proof/'launcher.json')=='7aa10b78bbe86cea7dabcc2d00a33fa4f73f7304f9cb89deca65d4ee5e9abe82'
assert sha(proof/'build.json')=='ba76adfbfa6d4add171fc134662658307becb5b82a90959c4211510af890da68'
assert sha(runtime/'SHA256SUMS')=='36572f7ea2191a7ceefe057e51280372660ea6fe3f6bf33a26f5020205198b5a'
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
  rc=subprocess.run(['timeout','--signal=TERM','--kill-after=20s','1090s','nice','-n','10','ionice','-c3','node',driver,app,browser,runtime,proof],stdout=dst,stderr=subprocess.STDOUT,env=env,cwd=app).returncode
 lease['elapsedS']=round(time.monotonic()-t,3)
 end('HOLD / inspect receipt.json'if rc else'Completed / check receipt.json',rc)
