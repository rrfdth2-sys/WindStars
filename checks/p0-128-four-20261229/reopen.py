"""Open only a previously completed synthetic fresh test in this isolated workspace."""
from pathlib import Path
import os,sys,fcntl,subprocess,tempfile,hashlib,json
from render_gate import ready
assert __debug__
def verify(runner,observer,chrome,fixture,seed,dest):
 result=json.loads((dest/'fresh.json').read_bytes());target=dest/'reopen.json'
 assert result['mode']=='fresh' and result['closed']and result['code']==0 and result['pass'] and not target.exists()
 home=dest/'home'
 assert home.is_dir() and not home.is_symlink()and dest.parent==runner.parent.parent
 assert dest.name=='real'+runner.parent.name[3:]+'-fresh-local'
 assert hashlib.sha256((runner/'play.mjs').read_bytes()).hexdigest()==result['boot']
 assert hashlib.sha256(observer.read_bytes()).hexdigest()==result['audit']
 lock=Path(tempfile.gettempdir())/'windstars-render-serial.lock'
 with lock.open('a') as f:
  print('Queue reopen',dest.name,flush=True);fcntl.flock(f,fcntl.LOCK_EX)
  ready(lock.parent,dest.parent)
  assert not target.exists()
  env=dict(HOME=str(home),PATH=os.environ['PATH'],LANG='C.UTF-8',CHROMIUM_BIN=str(chrome),
    WS_CASE='reopen',WS_COVER='0',WS_INPUT=str(fixture),WS_SEED=str(seed),WS_OUT=str(dest),OMP_NUM_THREADS='1',RAYON_NUM_THREADS='1')
  with (dest/'reopen.log').open('x')as stream:
   p=subprocess.run(['node','--require',observer,'play.mjs','--high'],cwd=runner,env=env,stdout=stream,stderr=subprocess.STDOUT)
  q=json.loads(target.read_bytes())
  assert p.returncode==q['code']==0 and q['pass'] and q['closed'] and not q['errors']
  assert q['reloadDistance']<.12
  print('Reopened',dest.name,q['reloadDistance'],flush=True)
if __name__=='__main__':verify(*[Path(s).resolve()for s in sys.argv[1:]])
