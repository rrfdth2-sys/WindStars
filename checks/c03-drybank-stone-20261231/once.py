"""One renderer lease for two consecutive DryBank sessions. No waiting, no real player profile."""
import hashlib,sys,shutil,subprocess,json,tempfile,time,os,fcntl
from pathlib import Path
assert __debug__
os.umask(0o077)
here=Path(__file__).resolve().parent
orig,candidate,browser,out=[Path(k).resolve()for k in sys.argv[1:]]
driver=here/'touch.mjs'
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
assert not out.exists()and not out.is_relative_to(orig)and not out.is_relative_to(candidate)
stamp=json.loads((here/'build.json').read_bytes())
assert stamp['webA']=='574e2a40605c3647f4a923c9104b78c85f83a2d3c0a764126ae6c4fca6fe28ee' and stamp['webC']=='e1476c214767ffcddbd514f279e1adb22c281c8020565d9191bd2da63bb5cc6c'
for arm,app in [('A',orig),('C',candidate)]:
 assert sha(app/'play.mjs')==stamp['launcher'+arm]
 assert subprocess.check_output(['node','play.mjs','--verify'],cwd=app,text=True).strip()=='OK 101 '+stamp['web'+arm]
assert sha(browser)=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
subprocess.run(['node','--check',driver],check=True)
out.mkdir()
state=dict(sessions=[],launcherA=stamp['launcherA'],launcherC=stamp['launcherC'],browser=sha(browser),driver=sha(driver),attempts=0,exclusive=False,started=False,released=False,
 workFreeMiB=shutil.disk_usage(out).free//1048576,tmpFreeMiB=shutil.disk_usage('/tmp').free//1048576,
 ramMiB=int(next(x.split()[1]for x in Path('/proc/meminfo').read_text().splitlines()if x.startswith('MemAvailable:')))//1024)
def save(): (out/'lease.json').write_text(json.dumps(state,indent=1)+'\n')
def stop(result,code=0):
 state.update(result=result,code=code)
 save();print(result,flush=True);sys.exit(code)
save()
if state['ramMiB']<4608 or state['workFreeMiB']<128 or state['tmpFreeMiB']<900:stop('NOT RUN resources',72)
with open('/tmp/windstars-render-serial.lock','a')as lock:
 state['attempts']=1
 try:fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
 except BlockingIOError:stop('NOT RUN renderer busy',73)
 state['exclusive']=True;save()
 try:
  tasks=subprocess.check_output(['ps','-eo','comm=,state='],text=True)
  if any(r.split()[0].lower()in ('chrome','chromium','chrome-headless','headless_shell','chrome-headless-shell','blender','firefox','xvfb')and r.split()[-1]!='Z'for r in tasks.splitlines()if r.strip()):stop('NOT RUN active renderer',74)
  state['started']=True;save()
  for arm,app in [('A',orig),('C',candidate)]:
   dest=out/arm;dest.mkdir()
   if arm=='C':
    prev=json.loads((out/'A/meta.json').read_bytes())
    if not prev.get('closed') or not prev.get('fresh')or prev['errors']or prev['jumpTick']<0:
     stop('HOLD incomplete first session',75)
   with tempfile.TemporaryDirectory(prefix='drybank-stone-'+arm+'-',dir='/tmp')as temp:
    t=time.monotonic()
    with (dest/'session.log').open('x')as log:
     pr=subprocess.run(['timeout','--signal=TERM','--kill-after=9s','520s','nice','-n','10','ionice','-c3','taskset','-c','0-5','node',driver,dest,browser,app,temp,arm],stdout=log,stderr=subprocess.STDOUT)
   state['sessions'].append(dict(arm=arm,code=pr.returncode,elapsed=round(time.monotonic()-t,3)))
   save()
   if pr.returncode:stop('HOLD incomplete '+arm,pr.returncode)
   print(arm,(dest/'meta.json').read_text()[:1460],flush=True)
 finally:
  fcntl.flock(lock,fcntl.LOCK_UN);state['released']=True;save()
 stop('closed both sessions, inspect the actual evidence')
