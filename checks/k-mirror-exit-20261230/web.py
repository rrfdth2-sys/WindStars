"""Check an existing private Web build and take the renderer lease at most once."""
from pathlib import Path
import fcntl,hashlib,json,os,shutil,sys,subprocess
assert __debug__
os.umask(0o077)
here=Path(__file__).resolve().parent
build,ref,work,bin=[Path(x).resolve() for x in sys.argv[1:5]]
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(ref/'test.mjs')=='488f4349a041ef28f09e0732d1dcb14603bf9a7f9158f6001c49c2c65f10785a'
assert sha(bin)=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
assert sha(build/'web1/manifest.json')=='1edf6abd7c7048f3163af3dd4f99f20a50c3b22985a57159cfd628000fc62938'
summary=json.loads((build/'summary.json').read_bytes())
assert summary['web']=='867970f517a49d5e4f1ed5514ffd1f33aea1cd527fc5aafe041f4c3e7507b120'
assert summary['candidate']=='2922a1726a93b953ae36c0bb5405dcc22dc75a86f597f551da5016b95c39c4d2'
assert subprocess.check_output(['node','play.mjs','--verify'],cwd=build/'web1/runner',text=True).strip()=='OK 101 '+summary['web']
prefix=(ref/'test.mjs').read_text().split('let firstRegion,footXYZ;')[0]
code=prefix+(here/'drive.mjs').read_text()
assert all(x not in code for x in ['page.addInitScript','localStorage.setItem','platform.local','setInputFiles','game.warp(','installed_build','dispatchEvent(','setTranslation(','requestAnimationFrame='])
subprocess.run(['node','--input-type=module','--check'],input=code,text=True,check=True)
if sys.argv[5:]==['--check']:
 print('Prepared, no browser started',hashlib.sha256(code.encode()).hexdigest())
 sys.exit(0)
assert len(sys.argv)==5 and not work.exists()
work.mkdir()
for leaf in ['coach','web1','summary.json']:(work/leaf).symlink_to(build/leaf)
js=work/'test.mjs'
js.write_text(code)
mem=int(next(x.split()[1]for x in Path('/proc/meminfo').read_text().splitlines()if x.startswith('MemAvailable:')))
status=dict(script=sha(js),manifest=summary['web'],singleAttempt=True,started=False,exit=None)
def report(code,msg):
 status.update(exit=code,result=msg)
 (work/'status.json').write_text(json.dumps(status,indent=2)+'\n')
 print(status,flush=True)
 sys.exit(code)
if mem<4*1024**2 or shutil.disk_usage(work).free<800*1024**2:report(72,'NOT RUN - resources')
with open('/tmp/windstars-render-serial.lock','a')as lock:
 try:fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
 except BlockingIOError:report(73,'NOT RUN - renderer in use')
 check=subprocess.run(['ps','-eo','comm=,state='],check=True,capture_output=True,text=True)
 if any(s.split()[0]in ('chrome','chromium','headless_shell','chrome-headless') and s.split()[-1]!='Z' for s in check.stdout.splitlines() if s.strip()):report(73,'NOT RUN - browser active')
 status['started']=True
 result=subprocess.run(['nice','-n','10','ionice','-c3','taskset','-c','0-5','node',js,work,bin,'touch'])
 report(result.returncode,'HOLD' if result.returncode else 'Web actions completed, pending independent audit')
