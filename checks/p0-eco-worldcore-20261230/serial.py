"""One natural WorldCore menu visit per fresh process. No retries, no GC requests."""
from pathlib import Path
import os,sys,time,subprocess,json,hashlib,shutil
if not __debug__:raise RuntimeError('assertions required')
os.umask(0o077)
stock,variant,work=[Path(p).resolve()for p in sys.argv[1:]]
def statcpu():
 return {k:list(map(int,row[:8]))for k,*row in (t.split()for t in Path('/proc/stat').read_text().splitlines())if k in ('cpu7','cpu8')}
def avail():return int(next(x.split()[1]for x in Path('/proc/meminfo').read_text().splitlines()if x.startswith('MemAvailable:')))//1024
def budget():
 a=statcpu();time.sleep(.6);b=statcpu()
 idle=[round((b[k][3]-a[k][3])/max(1,sum(b[k])-sum(a[k])),3) for k in sorted(a)]
 m=avail();load=os.getloadavg()[0]
 return dict(idle=idle,memoryMiB=m,load1=round(load,3),diskMiB=shutil.disk_usage(work).free//1048576)
def save(file,data):file.write_text(json.dumps(data,separators=(',',':'))+'\n')
def sample(pid):
 tick=time.monotonic_ns()
 try:
  text=Path('/proc/'+str(pid)+'/status').read_text()
  v={s.split(':')[0]:int(s.split()[1])for s in text.splitlines() if s.startswith(('VmRSS:','VmHWM:'))}
  return [(tick+time.monotonic_ns())//2,v['VmRSS'],v['VmHWM']]
 except (KeyError,OSError):return None
assert {7,8}<=os.sched_getaffinity(0) and not os.environ.get("NODE_OPTIONS")
for label in ['A1','B','A2']:
 d=work/label;cwd=variant if label=='B'else stock
 conf=json.loads((d/'run-config.json').read_bytes())
 assert label==conf['label'] and not (d/'raw.json').exists()
 assert all(hashlib.sha256((cwd/k).read_bytes()).hexdigest()==v for k,v in conf['pins'].items())
 pre=budget();save(d/'budget.json',pre)
 print(label,'resource check',pre,flush=True)
 if len(pre['idle'])!=2 or sum(pre['idle'])<1.1 or min(pre['idle'])<.27 or pre['memoryMiB']<3800 or pre['load1']>7.2 or pre['diskMiB']<300:
  raise SystemExit('HOLD shared resources; no retry')
 (d/'attempt').mkdir()
 cmd=['nice','-n','15','ionice','-c3','taskset','-c','7,8','stdbuf','-oL','node','--v8-pool-size=1','--trace-gc-nvp',d/'measured.mjs',d]
 env=dict(os.environ,HOME=str(d),GOMAXPROCS='1',UV_THREADPOOL_SIZE='1',RAYON_NUM_THREADS='1',OMP_NUM_THREADS='1',OPENBLAS_NUM_THREADS='1',NODE_ENV='production')
 peak=0;rows=[];reason=None;low=0
 with (d/'trace.log').open('xb')as log:
  start=time.monotonic();poll=start
  with subprocess.Popen(cmd,env=env,cwd=cwd,stdout=log,stderr=subprocess.STDOUT)as p:
   active=False
   while p.poll()is None:
    now=time.monotonic()
    if now>=poll:
     poll=now+.5
     low=low+1 if avail()<900 else 0
     if low>=3 or now-start>150:
      reason='memory-pressure' if low>=3 else 'timeout'
      p.terminate()
      try:p.wait(timeout=4)
      except subprocess.TimeoutExpired:p.kill()
      break
    if not active:active=(d/'sampling').exists()
    s=sample(p.pid)
    if s:
     peak=max(peak,s[-1])
     if active:rows.append(s)
    time.sleep(.003 if active else .025)
   status=p.wait()
 save(d/'rss.json',rows)
 info=dict(label=label,code=status,peakKiB=peak,samples=len(rows),seconds=round(time.monotonic()-start,3),stop=reason,afterMiB=avail())
 save(d/'status.json',info);print(info,flush=True)
 if status or reason:raise SystemExit('HOLD single attempt, retain partial trace')
 assert (d/'raw.json').exists() and (d/'inspection.json').exists()
