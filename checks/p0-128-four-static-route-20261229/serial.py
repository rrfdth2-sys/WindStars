"""Run the short, offline Four trace under one fail-fast shared lock."""
import fcntl,hashlib,json,os,shutil,subprocess,sys,time
from pathlib import Path
L,P,Z,chrome=map(lambda v:Path(v).resolve(),sys.argv[1:5])
assert hashlib.sha256((L/'render_gate.py').read_bytes()).hexdigest()=='ba1b961f1ed31e0f9968df64d8f0268dd4f8fd1adbe62c84c0ef8ef5741fc5df'
sys.path.insert(0,str(L))
from render_gate import ready
private=Z/'route-control.mjs'
orig=P/'controlLocal.mjs'
assert hashlib.sha256(orig.read_bytes()).hexdigest()=='25cb2413643c8270e521d0d42000eb1b91a3af7243502f0248554a65a00c33dd'
subprocess.run(['node','--check',str(private)],check=True)
folder=Path('/tmp')
os.umask(0o077)
tests={'walkA1':('A','walk'),'walkB':('B','walk'),'walkA2':('A','walk'),'riderB':('B','rider'),'riderA':('A','rider')}
selected=sys.argv[5:] or list(tests)
assert len(selected)==len(set(selected)) and all(t in tests for t in selected)
with (folder/'windstars-render-serial.lock').open('r') as lock:
 try:fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
 except BlockingIOError:raise SystemExit('WEB NOT RUN. Shared render lock busy.')
 for key in selected:
  ready(folder,Z)
  arm,mode=tests[key]
  runner=(P/'webA' if arm=='A' else Z/'webB')/'runner'
  dest=Z/key
  dest.mkdir(mode=0o700)
  details=dict(case=key,nonblocking=True,diskMiB=shutil.disk_usage(Z).free//1048576,tmpMiB=shutil.disk_usage(folder).free//1048576,
               availableMiB=int(next(x for x in Path('/proc/meminfo').read_text().splitlines()if x.startswith('MemAvailable:')).split()[1])//1024)
  print('LOCKED',details,flush=True)
  with (dest/'launch.log').open('x')as log:
   start=time.monotonic()
   result=subprocess.run(['nice','-n','10','ionice','-c','3','node',str(private)],cwd=runner,
     env=dict(os.environ,HOME=str(dest),WS_INPUT=str(P/'input.json'),WS_SEED=str(P/'seed.json'),WS_CASE=mode,WS_OUT=str(dest),
      WS_BRIDGE=str(Z/'pathB'/'bridge.json'),CHROMIUM_BIN=str(chrome)),stdout=log,stderr=subprocess.STDOUT)
   details.update(code=result.returncode,elapsed=time.monotonic()-start)
   (dest/'run.json').write_text(json.dumps(details))
   print('FINISHED',details,flush=True)
  if result.returncode:raise SystemExit('Check first unexpected state. No automatic retry.')
