"""One offline browser, temporary HOME. Share the host lock with rendering probes."""
from pathlib import Path
import tempfile,fcntl,subprocess,sys,os,hashlib,shutil,json,time
assert __debug__
os.umask(0o077)
here=Path(__file__).resolve().parent
game,chrome,native,seed,out=map(lambda p:Path(p).resolve(),sys.argv[1:6]);mode=sys.argv[6]
assert hashlib.sha256(chrome.read_bytes()).hexdigest()=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
assert not out.exists() and out.parent.is_dir()
def available():return int(next(s for s in Path('/proc/meminfo').read_text().splitlines()if s.startswith('MemAvailable:')).split()[1])//1024
def report(*a):print(time.strftime('%H:%M:%S',time.gmtime()),*a,flush=True)
report('waiting for browser lock',mode)
with open(Path(tempfile.gettempdir())/'windstars-render-serial.lock','a')as lock,tempfile.TemporaryDirectory(prefix='motion127-')as home:
 fcntl.flock(lock,fcntl.LOCK_EX)
 assert available()>4200 and shutil.disk_usage(out.parent).free>512*2**20 and not list(Path(tempfile.gettempdir()).glob('playwright-artifacts-*'))
 env=dict(HOME=home,PATH=os.environ['PATH'],LANG='C.UTF-8',WS_OUT=str(out),CHROMIUM_BIN=str(chrome),WS_INPUT=str(native/'input.json'),WS_SEED=str(seed))
 out.mkdir(mode=0o700)
 def execute(command,label):
  report('launch',out.name,label,'availableMiB',available())
  assert not list(Path(tempfile.gettempdir()).glob('playwright-artifacts-*'))
  with (out/(label+'.log')).open('w')as f:
   rc=subprocess.run(['nice','-n','12','node',*command],cwd=game,env=env|{'WS_CASE':label},stdout=f,stderr=subprocess.STDOUT).returncode
  report('closed',label,rc,(out/(label+'.log')).read_text()[-620:])
  assert rc==0
 if mode in ['brake','fresh','away']:
  for label in (['fresh','reopen']if mode=='fresh'else [mode]):
   execute(['--require',here/'live.cjs','play.mjs','--high'],label)
   q=json.loads((out/(label+'.json')).read_text())
   assert q['pass']and q['closed']and q['disconnected'] and not q['errors']
 elif mode=='tour':
  import tour
  execute(['--require',tour.make(out),'play.mjs','--high'],mode)
  rec=json.loads((out/'tour.json').read_text())
  assert rec['pass']and rec['closed']and rec['disconnected']and not rec['errors']
 elif mode.startswith('grid-'):
  import grid
  key=mode.removeprefix('grid-')
  execute([grid.make(out,key)],key)
 elif mode=='field':
  import field
  execute([field.make(out)],mode)
 else:execute([here/'web.mjs'],mode)
