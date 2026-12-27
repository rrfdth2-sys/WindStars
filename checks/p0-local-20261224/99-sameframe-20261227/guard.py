"""Serial, low-priority launcher. Watch shared Playwright occupancy and free memory.
On conflict stop only the process group that this launcher started."""
import datetime,os,sys,json,shutil,signal,subprocess,hashlib,time
from pathlib import Path
if not __debug__:raise SystemExit('use assertions')
os.umask(0o077)
base=Path.cwd()
local=Path(sys.argv[1])
name=sys.argv[2]
browser=Path(sys.argv[3]).resolve()
assert hashlib.sha256(browser.read_bytes()).hexdigest()=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
assert name in ['first','second','third'] and not (local/(name+'.log')).exists()
now=lambda:datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds')
def cpu():
 a=list(map(int,Path('/proc/stat').read_text().splitlines()[0].split()[1:9]))
 return sum(a),a[3]+a[4]
def status():
 global prev
 cur=cpu()
 pc=round(100*(1-(cur[1]-prev[1])/max(1,cur[0]-prev[0])),1) if cur[0]>prev[0] else None
 prev=cur
 mem=int(next(k for k in Path('/proc/meminfo').read_text().splitlines() if k.startswith('MemAvailable:')).split()[1])//1024
 peer=0
 for root in [base,Path('/tmp')]:
  for pattern in ['m02-5*','m02-6*','unified-69-*','unified-9*','unified-10*','*r8-9*','*R8-9*']:
   for d in root.glob(pattern):
    if not d.is_dir():continue
    for f in [*d.glob('*.log'),*d.glob('local/*.log'),*d.glob('logs/*.log'),*d.glob('local/*guard.jsonl')]:
     if f.exists() and time.time()-f.stat().st_mtime<14:peer+=1
 return dict(utc=now(),markers=len(list(Path('/tmp').glob('playwright-artifacts-*'))),recent=peer,cpu=pc,
  memMiB=mem,diskMiB=shutil.disk_usage(base).free//1048576,tmpMiB=shutil.disk_usage('/tmp').free//1048576)
def emit(kind,r):
 row=dict(phase=kind,**r)
 with (local/(name+'-guard.jsonl')).open('a') as o:o.write(json.dumps(row)+'\n')
 print(row,flush=True)
prev=cpu()
until=float(os.environ['WS_STOP_AT'])
n=0;last=0
while n<3:
 time.sleep(3)
 r=status()
 ok=not r['markers'] and not r['recent'] and r['memMiB']>=5400 and min(r['diskMiB'],r['tmpMiB'])>=980 and r['cpu'] is not None and r['cpu']<35
 n=n+1 if ok else 0
 if n or time.time()-last>40:emit('wait',r);last=time.time()
 if time.time()>until-105:emit('HOLD',r);sys.exit(4)
r=status()
if r['markers'] or r['recent']:emit('HOLD',r);sys.exit(5)
emit('launch',r)
with (local/(name+'.log')).open('x') as log:
 p=subprocess.Popen(['nice','-n','18','node',*sys.argv[4:]],start_new_session=True,env={**os.environ,'CHROMIUM_BIN':str(browser)},stdout=log,stderr=subprocess.STDOUT)
 low=r['memMiB'];stopped=False
 while p.poll() is None:
  try:p.wait(timeout=2);break
  except subprocess.TimeoutExpired:pass
  r=status();low=min(low,r['memMiB'])
  if time.time()-last>28 or r['markers']>1:emit('running',r);last=time.time()
  if time.time()>=until or r['memMiB']<3400 or min(r['diskMiB'],r['tmpMiB'])<768 or r['markers']>1:
   stopped=True;emit('stop',r)
   os.killpg(p.pid,signal.SIGTERM)
   try:p.wait(timeout=10)
   except subprocess.TimeoutExpired:os.killpg(p.pid,signal.SIGKILL);p.wait()
   break
 emit('finish',dict(utc=now(),code=p.returncode,minMemoryMiB=low,stopped=stopped))
 sys.exit(p.returncode or int(stopped))
