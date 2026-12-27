"""Run only our own serialized test on the shared cloud computer. No Windows access."""
import datetime,os,sys,json,shutil,signal,subprocess,hashlib,time
from pathlib import Path
os.umask(0o077)
base=Path.cwd()
local=Path(sys.argv[1])
name=sys.argv[2]
browser=Path(sys.argv[3]).resolve()
assert hashlib.sha256(browser.read_bytes()).hexdigest()=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
assert name in ['comparison','resume','quick'] and not (local/(name+'.log')).exists()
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
 peers=[]
 for root in [base,Path('/tmp')]:
  for pattern in ['*m02-54*','*M02-54*','*r8-96*','*R8-96*','unified-69-8385*','unified-69-native*','*m02-55*','unified-69-96*','unified-96-*','unified-98-*','*r8-98*','*R8-98*','*m02-56*']:
   for d in root.glob(pattern):
    if d.is_dir():
     for f in [*d.glob('*.log'),*d.glob('local/*.log'),*d.glob('logs/*.log'),*d.glob('local/*guard.jsonl')]:
      if f.exists() and time.time()-f.stat().st_mtime<(4 if name=='quick' else 22):peers.append(f.name)
 return dict(utc=now(),markers=len(list(Path('/tmp').glob('playwright-artifacts-*'))),hotPeers=len(peers),
  cpu=pc,memMiB=mem,diskMiB=shutil.disk_usage(base).free//1048576,tmpMiB=shutil.disk_usage('/tmp').free//1048576)
def emit(kind,r):
 row=dict(phase=kind,**r)
 with (local/(name+'-guard.jsonl')).open('a') as o:o.write(json.dumps(row)+'\n')
 print(row,flush=True)
prev=cpu()
until=float(os.environ['WS_STOP_AT'])
if name=='quick':
 proof=[json.loads(l) for l in (local/'resume-guard.jsonl').read_text().splitlines()]
 assert proof[-1]['phase']=='HOLD' and not any(x['phase']=='launch' for x in proof)
 assert not (local/'resume').exists()
n=0
last=0
while n<3:
 time.sleep(3)
 r=status()
 ok=r['markers']==0 and r['hotPeers']==0 and r['memMiB']>=5400 and min(r['diskMiB'],r['tmpMiB'])>=980 and r['cpu'] is not None and r['cpu']<35
 n=n+1 if ok else 0
 if n or time.time()-last>45:emit('wait',r);last=time.time()
 if time.time()>until-(52 if name=='quick' else 165 if name=='resume' else 235):emit('HOLD',r);sys.exit(4)
r=status()
if r['markers'] or r['hotPeers']:emit('HOLD',r);sys.exit(5)
emit('launch',r)
with (local/(name+'.log')).open('x') as log:
 p=subprocess.Popen(['nice','-n','18','node',*sys.argv[4:]],start_new_session=True,env={**os.environ,'CHROMIUM_BIN':str(browser)},stdout=log,stderr=subprocess.STDOUT)
 low=r['memMiB']
 stopped=False
 while p.poll() is None:
  try:p.wait(timeout=3);break
  except subprocess.TimeoutExpired:pass
  r=status()
  low=min(low,r['memMiB'])
  if time.time()-last>30 or r['markers']>1:emit('running',r);last=time.time()
  if time.time()>=until or r['memMiB']<3200 or min(r['diskMiB'],r['tmpMiB'])<768 or r['markers']>1:
   stopped=True
   emit('stop',r)
   os.killpg(p.pid,signal.SIGTERM)
   try:p.wait(timeout=10)
   except subprocess.TimeoutExpired:os.killpg(p.pid,signal.SIGKILL);p.wait()
   break
 emit('finish',dict(utc=now(),code=p.returncode,minMemoryMiB=low,stopped=stopped))
 sys.exit(p.returncode or int(stopped))
