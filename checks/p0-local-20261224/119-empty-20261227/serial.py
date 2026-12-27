"""Private serial headless run. Abort our child if a second browser appears."""
import tempfile,os,sys,signal,shutil,subprocess,time,hashlib
from pathlib import Path
os.umask(0o077)
root=Path(sys.argv[1]).resolve()
browser=Path(sys.argv[2]).resolve()
assert hashlib.sha256(browser.read_bytes()).hexdigest()=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
def mem():return int(next(s for s in Path('/proc/meminfo').read_text().splitlines() if s.startswith('MemAvailable:')).split()[1])//1024
def free():return min(shutil.disk_usage(d).free//1048576 for d in [root,Path(tempfile.gettempdir())])
def occupied():return len(list(Path(tempfile.gettempdir()).glob('playwright-artifacts-*')))
def emit(*a):print(time.strftime('%H:%M:%S',time.gmtime()),*a,flush=True)
quick=sys.argv[4].startswith('account-')
short=sys.argv[4].startswith('complete-short')
brief=sys.argv[4]=='complete-short-window'
until=time.monotonic()+(40 if brief else 140 if short else 130 if quick else 450)
n=0
while n<3:
 n=n+1 if not occupied() and mem()>5200 and free()>980 else 0
 if time.monotonic()>until:raise SystemExit('other browser active')
 if n<3:time.sleep(2)
assert not occupied()
emit('launch',sys.argv[3:],mem(),free())
p=subprocess.Popen(['nice','-n','16','node',str(Path(__file__).with_name('entry.mjs')),str(root),*sys.argv[3:]],
  env={'PATH':os.environ['PATH'],'LANG':'C.UTF-8','HOME':str(root),'CHROMIUM_BIN':str(browser)},start_new_session=True)
low=mem()
while p.poll() is None:
 try:p.wait(timeout=2);break
 except subprocess.TimeoutExpired:pass
 low=min(low,mem())
 if occupied()>1 or mem()<3200 or free()<768 or time.monotonic()>until+(205 if brief else 270 if short else 115 if quick else 480 if sys.argv[4].startswith('complete') else 300):
  emit('stop own browser',occupied(),mem(),free())
  os.killpg(p.pid,signal.SIGTERM)
  try:p.wait(timeout=8)
  except subprocess.TimeoutExpired:os.killpg(p.pid,signal.SIGKILL);p.wait()
  raise SystemExit(7)
emit('end',p.returncode,low,free())
sys.exit(p.returncode)
