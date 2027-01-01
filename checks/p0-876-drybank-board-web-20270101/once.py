"""One nonblocking exclusive attempt. No retries or other browser instances."""
import datetime,fcntl,hashlib,json,os,shutil,subprocess,sys,tempfile,time
from pathlib import Path
if not __debug__:raise RuntimeError('keep assertions enabled')
os.umask(0o077)
app,browser,delta,dest=map(lambda v:Path(v).resolve(),sys.argv[1:5])
until=int(datetime.datetime.fromisoformat(sys.argv[5]).timestamp())
assert not dest.is_relative_to(app) and not dest.exists()
root=Path(__file__).resolve().parent
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(browser)=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
assert sha(delta)=='a520f31194cf2bab3d704835b53ab80ef7c6fda4fdfc04d66c1278da02dd1a7e'
driver=root/'game.mjs'
for name in ['game.mjs','probe.mjs','observe.mjs','board.mjs','witness.mjs']:
    subprocess.run(['node','--check',root/name],check=True)
integrity=subprocess.check_output(['node',root/'check.mjs',app,delta])
assert integrity==(root/'integrity.json').read_bytes()
dest.mkdir()
m=dict(startUTC=datetime.datetime.now(datetime.timezone.utc).isoformat(),until=until,attempts=0,exclusive=False,ran=False,
    released=False,integrity=sha(root/'integrity.json'),browser=sha(browser),driver=sha(driver),launcher=sha(app/'play.mjs'),
    availableMiB=int(next(line.split()[1] for line in Path('/proc/meminfo').read_text().splitlines() if line.startswith('MemAvailable:')))//1024,
    scratchMiB=shutil.disk_usage(dest).free//1048576,tmpMiB=shutil.disk_usage('/tmp').free//1048576)
def save():
    (dest/'lease.json').write_text(json.dumps(m,indent=1)+'\n')
def stop(message,rc):
    m.update(status=message,code=rc)
    save()
    print(message,flush=True)
    sys.exit(rc)
if m['availableMiB']<4608 or m['scratchMiB']<100 or m['tmpMiB']<900:stop('NOT RUN / resource gate',72)
m['boundS']=min(1230,until-int(time.time()))
if m['boundS']<520:stop('NOT RUN / bounded window',75)
with open('/tmp/windstars-render-serial.lock','a')as lock:
    m['attempts']=1
    try:fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
    except BlockingIOError:stop('NOT RUN / shared renderer occupied',73)
    m['exclusive']=True
    save()
    try:
        running=subprocess.check_output(['ps','-eo','comm=,state='],text=True)
        names={'chrome','chromium','chrome-headless','chrome-headless-shell','headless_shell','firefox','blender','xvfb'}
        if any(l.split()[0].lower() in names and l.split()[-1]!='Z' for l in running.splitlines() if l.strip()):
            stop('NOT RUN / other renderer running',74)
        with tempfile.TemporaryDirectory(prefix='ws876-boards-',dir='/tmp') as tmp:
            t=time.monotonic()
            m['ran']=True;save()
            print('exclusive offline Chromium session started',m['boundS'],flush=True)
            with (dest/'driver.log').open('x')as stdout:
                cmd=['timeout','--signal=TERM','--kill-after=12s',str(m['boundS'])+'s','nice','-n','10','ionice','-c3',
                    'taskset','-c','0-5','node',driver,app,browser,delta,dest,tmp,str(m['boundS'])]
                p=subprocess.run(cmd,stdout=stdout,stderr=subprocess.STDOUT,env={**os.environ,'TMPDIR':tmp,'HOME':tmp})
            m['elapsedS']=round(time.monotonic()-t,3);m['exit']=p.returncode
        m['tempRetired']=not Path(tmp).exists()
    finally:
        fcntl.flock(lock,fcntl.LOCK_UN);m['released']=True;save()
m['stockAfter']=subprocess.check_output(['node','play.mjs','--verify'],cwd=app,text=True).strip()
stop('session ended / check evidence' if p.returncode==0 else 'HOLD / inspect diagnostic',p.returncode)
