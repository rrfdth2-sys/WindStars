"""One non-blocking renderer lease for the isolated full-quality offline entry."""
import sys,os,hashlib,subprocess,shutil,json,time,fcntl
from pathlib import Path
assert __debug__
os.umask(0o077)
home=Path(__file__).resolve().parent
source,binary,out=[Path(i).resolve() for i in sys.argv[1:]]
app=source/'CloudBrook-Private'
def h(f):return hashlib.sha256(f.read_bytes()).hexdigest()
b=json.loads((source/'production.json').read_bytes())
assert h(app/'play.mjs')==b['isolatedLauncher']=='24ac29280b68077f01d4e621daecaa17e1d00527f40514b65349ecbab313cb50'
assert h(binary)=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
assert b['source']=='34267cc88a3c14bd32276e876be7d350b503556814c215638df50d0540e6d145' and b['typecheck']
assert b['manifest']=='574e2a40605c3647f4a923c9104b78c85f83a2d3c0a764126ae6c4fca6fe28ee'
assert b['identicalAssets']==70 and b['effective']==57 and b['pins']==102
assert subprocess.check_output(['node','play.mjs','--verify'],cwd=app,text=True).strip()=='OK 101 '+b['manifest']
subprocess.run(['node','--check',home/'touch-dive.mjs'],check=True)
assert all(b[k]==v for k,v in json.loads((home/'candidate/build.json').read_bytes()).items() if k!='elapsedS')
assert h(app/'Play-High.cmd')=='b167ded1f322e20495853313f5f96ff5bcc02f341b4d65d6847e310fa33dcc62'
assert h(home/'inputs.json')=='b04cb6f948f91749f5aad0483dc77a84283b899acd4c8c617650f8c88f802e85'
proof=json.loads((home/'inputs.json').read_bytes())
assert proof['source']==b['base'] and proof['web']!=b['manifest'] and proof['playFilesMatched']==120 and proof['staticMatched']==70
driver=(home/'touch-dive.mjs').read_text()
assert not any(x in driver for x in ('dispatchEvent(','.click(','.setItem(','.removeItem(','.clear(','.addInitScript(','.route(','setInputFiles','screenshot(','launchPersistentContext','setStorage','Storage.set','game.warp','setCurrentTime('))
assert not out.exists() and not out.is_relative_to(source) and not out.is_relative_to(app)
out.mkdir()
s=dict(source=b['source'],web=b['manifest'],launcher=h(app/'play.mjs'),chromium=h(binary),driver=h(home/'touch-dive.mjs'),attempts=0,exclusive=False,started=False)
def save(): (out/'lease.json').write_text(json.dumps(s,indent=1)+'\n')
def end(msg,code=0):
 s.update(result=msg,exit=code)
 save();print(msg,flush=True);sys.exit(code)
s['freeMiB']=int(next(l.split()[1] for l in Path('/proc/meminfo').read_text().splitlines() if l.startswith('MemAvailable:')))//1024
s['diskMiB']=shutil.disk_usage(out).free//(1024**2)
save()
if s['freeMiB']<4096 or s['diskMiB']<580:end('HOLD / resource limit, NOT RUN',72)
with open('/tmp/windstars-render-serial.lock','a') as lock:
 s['attempts']=1
 try:fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
 except BlockingIOError:end('HOLD / renderer busy, NOT RUN',73)
 s['exclusive']=True;save()
 tasks=subprocess.check_output(['ps','-eo','comm=,state='],text=True)
 if any(t.split()[0].lower() in ('chrome','chromium','headless_shell','chrome-headless','chrome-headless-shell','blender','firefox','xvfb') and t.split()[-1]!='Z' for t in tasks.splitlines() if t.strip()):end('HOLD / active renderer, NOT RUN',74)
 s['started']=True;save()
 a=time.monotonic()
 with open(out/'transcript.log','wb') as f:
  rc=subprocess.run(['timeout','--signal=TERM','--kill-after=12s','325s','nice','-n','12','ionice','-c3','taskset','-c','0-5','node',home/'touch-dive.mjs',source,binary,out/'profile-run'],stdout=f,stderr=subprocess.STDOUT).returncode
 s['elapsedS']=round(time.monotonic()-a,3)
 end('HOLD / incomplete' if rc else 'Completed. Check individual results.',rc)
