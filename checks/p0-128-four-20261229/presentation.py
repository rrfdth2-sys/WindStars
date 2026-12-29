"""Replay high-quality control paths through the real openWorld launcher."""
import os,sys,json,tempfile,fcntl,subprocess,hashlib,time
from pathlib import Path
assert __debug__
def check(arm,observer,chrome,fixture,seed,mode,out):
 assert mode in ('rider','tide','walk') and not out.exists()
 expected=json.loads((arm/'proof.json').read_bytes())
 assert hashlib.sha256((arm/'runner/play.mjs').read_bytes()).hexdigest()==expected['launcher']
 assert expected['entries']==101 and expected['identicalAssets']==70
 lock=Path(tempfile.gettempdir())/'windstars-render-serial.lock'
 with lock.open('a') as f:
  print('Queued',arm.name,mode,flush=True)
  fcntl.flock(f,fcntl.LOCK_EX)
  if out.exists():raise SystemExit('Destination found after lock. Check original job.')
  from render_gate import ready
  ready(lock.parent,out.parent)
  out.mkdir()
  with tempfile.TemporaryDirectory(prefix='four-web-',dir=out)as td:
   env=dict(PATH=os.environ['PATH'],LANG='C.UTF-8',HOME=td,CHROMIUM_BIN=str(chrome),
    WS_CASE=mode,WS_OUT=str(out),WS_SEED=str(seed),WS_INPUT=str(fixture),OMP_NUM_THREADS='1',RAYON_NUM_THREADS='1')
   print('Start',out.name,time.time(),flush=True)
   with (out/'launch.log').open('w')as stream:
    p=subprocess.run(['node',observer],cwd=arm/'runner',env=env,stdout=stream,stderr=subprocess.STDOUT)
   if p.returncode:
    print('\n'.join(s[:200] for s in (out/'launch.log').read_text().splitlines()[-14:]))
    raise SystemExit(p.returncode)
  r=json.loads((out/'report.json').read_bytes())
  assert r['status']=='CAPTURED' and r['errors']==0 and r['web']==expected['manifest'] and r['boot']==expected['launcher']
  print('Done',out.name,r['measure'],flush=True)
if __name__=='__main__':
 path=lambda s:Path(s).resolve()
 check(*[path(v)for v in sys.argv[1:6]],sys.argv[6],path(sys.argv[7]))
