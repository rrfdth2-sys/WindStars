"""One independent Linux browser run. No real profiles, no game state fixtures."""
import sys,os,hashlib,json,time,fcntl,subprocess,shutil
from pathlib import Path
if not __debug__:raise SystemExit('enable assertions')
os.umask(0o077)
app,browser,runtime=[Path(x).resolve()for x in sys.argv[1:]]
here=Path(__file__).resolve().parent
driver=here/'signal.mjs'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
assert (app/'identity.json').read_bytes()==(here/'identity.json').read_bytes()
assert all(not (app/n).exists()for n in ['signal.jsonl','lease.json','new','signal.log'])
s=driver.read_text()
assert not any(t in s for t in ['.setItem(','.removeItem(','.clear(','.route(','.addInitScript(','.dispatchEvent(','.click(','Storage.set','game.warp','new SaveBook','--disable-webgl','--disable-gpu','--disable-software-rasterizer','setStorageState','setCurrentTime','toDataURL(','screenshot('])
subprocess.run(['node','--check',driver],check=True)
ident=json.loads((here/'identity.json').read_text())
assert sha(here/'identity.json')=='7403ad156a19094808ae580b6be4873b33cfd878275cc71f3c423366711a7eb9'
candidate=json.loads((here/'build.json').read_text())
assert (here/'build.json').read_bytes()==(app/'build.json').read_bytes()
assert sha(runtime/'label.mjs')==candidate['launcher']
assert subprocess.check_output(['node','label.mjs','--verify'],cwd=runtime,text=True).strip()=='OK 101 '+candidate['after']
assert sha(browser)==ident['binary'] and sha(runtime/'desktop.mjs')==ident['app']['launcher']
assert subprocess.check_output(['node','desktop.mjs','--verify'],cwd=runtime,text=True).strip()==ident['app']['verify']['desktop.mjs']
lease=dict(candidate=candidate['after'],driver=sha(driver),identity=sha(app/'identity.json'),started=False,exclusive=False,attempts=0,freeMiB=int(next(line.split()[1]for line in Path('/proc/meminfo').read_text().splitlines() if line.startswith('MemAvailable:')))//1024,diskMiB=shutil.disk_usage(app).free//1048576)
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
 with open(app/'signal.log','xb')as dst:
  rc=subprocess.run(['timeout','--signal=TERM','--kill-after=10s','1030s','nice','-n','10','ionice','-c3','node',driver,app,browser,runtime],stdout=dst,stderr=subprocess.STDOUT,env=env,cwd=app).returncode
 lease['elapsedS']=round(time.monotonic()-t,3)
 end('HOLD / inspect signal.jsonl'if rc else'Completed / check signal.jsonl',rc)
