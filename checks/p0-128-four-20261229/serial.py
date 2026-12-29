"""Serialized high-quality launcher. Keep all raw observations in a private directory."""
from pathlib import Path
import os,sys,fcntl,subprocess,tempfile,hashlib,json,time
assert __debug__
def run(runner,observer,chrome,fixture,seed,dest,mode,cover):
 assert not dest.exists()and mode in ['fresh','rider','brake','away']
 lock=Path(tempfile.gettempdir())/'windstars-render-serial.lock'
 with lock.open('a')as f:
  print('Queued',mode,runner.parent.name,flush=True);fcntl.flock(f,fcntl.LOCK_EX)
  if dest.exists():raise SystemExit('Destination found after lock. Check original job.')
  from render_gate import ready
  ready(lock.parent,dest.parent)
  home=dest/'home';home.mkdir(parents=True)
  env={'PATH':os.environ['PATH'],'LANG':'C.UTF-8','HOME':str(home),'CHROMIUM_BIN':str(chrome),'WS_SEED':str(seed),
   'WS_INPUT':str(fixture),'WS_OUT':str(dest),'WS_CASE':mode,'WS_COVER':cover,'OMP_NUM_THREADS':'1','RAYON_NUM_THREADS':'1'}
  assert hashlib.sha256((runner/'play.mjs').read_bytes()).hexdigest()==json.loads((runner.parent/'proof.json').read_bytes())['launcher']
  print('Launching',mode,time.time(),flush=True)
  with (dest/'launch.log').open('w')as w:
   status=subprocess.run(['node','--require',observer,'play.mjs','--high'],env=env,cwd=runner,stdout=w,stderr=subprocess.STDOUT)
  result=json.loads((dest/(mode+'.json')).read_text())
  print(status.returncode,result.get('pass'),result.get('coverage'),result.get('errors'),result.get('assetCount'),len(result.get('frames',[])),flush=True)
  assert status.returncode==0 and result.get('pass') and result.get('code')==0 and result.get('closed') and not result['errors']
if __name__=='__main__':run(*[Path(v).resolve()for v in sys.argv[1:7]],*sys.argv[7:])
