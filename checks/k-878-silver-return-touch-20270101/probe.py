"""One cold boot. Only the pre-verified, closed Chromium test profile. Never supply player data."""
import lzma,sys,os,hashlib,json,time,fcntl,subprocess,shutil
from pathlib import Path
if not __debug__:raise SystemExit('enable assertions')
os.umask(0o077)
app,browser,runtime,proof,evidence=[Path(x).resolve() for x in sys.argv[1:]]
# This one-off gate only accepts the independently fingerprinted test run.
old=Path('/tmp')/'ws-k-878-seated-return-20270101'/'web'
oldProfile=old/'.local/share/WindStars/R8-63-127K-South-Foothill-20270101'
assert app==Path('/tmp')/'ws-k-878-silver-return-touch-20270101'/'web'
assert oldProfile.resolve()==oldProfile and oldProfile.is_dir() and oldProfile.stat().st_uid==os.getuid()
assert not any(p.is_symlink()for p in oldProfile.rglob('*'))
assert not any((oldProfile/'Profile').glob('Singleton*'))
assert [p.name for p in oldProfile.iterdir()]==['Profile']
assert not app.exists()
app.mkdir(mode=0o700)
here=Path(__file__).resolve().parent
driver=here/'smoke.mjs'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
s=driver.read_text()
assert not any(t in s for t in ['.setItem(','.removeItem(','.clear(','.route(','.addInitScript(','.dispatchEvent(','.click(','Storage.set','game.warp','new SaveBook','--disable-webgl','--disable-gpu','--disable-software-rasterizer','setStorageState','setCurrentTime','toDataURL(','screenshot(','setInputFiles','Storage.prototype', 'setItem(', 'delete localStorage', 'Page.reload', 'touchCancel', 'Emulation.set', 'localStorage[', 'sessionStorage'])
subprocess.run(['node','--check',driver],check=True)
candidate=json.loads((proof/'launcher.json').read_text())
launcher=runtime/'play.mjs'

assert sha(proof/'launcher.json')=='8edd1add7dcbe9adb7d87946b31bdc5ad394c21bbb024ab50ae3ea2b3bfef58f'
assert sha(proof/'build.json')=='ecc03de16b9224f793e69c9482395f5d501f286897fa79625af27aa181268ac2'
assert sha(proof/'files.json')=='78086dd9d88a842eef246a715835821ae2eaf5af1429c847b31d16a8941e67fe'
assert {k.relative_to(runtime).as_posix():sha(k)for k in runtime.rglob('*')if k.is_file()}==json.loads((proof/'files.json').read_bytes())
assert sha(old/'lease.json')==sha(evidence/'lease.json')=='77c89669c61865a19291b5cc0bff006658d84661f08b943892f0bba0618a656e'
assert sha(old/'receipt.json')=='f83bf503a6db7ad51141ba9c2a0f72dd7f88fa236581d620a312b2171cea9e7e'
assert lzma.decompress((evidence/'receipt-01.xz').read_bytes())==(old/'receipt.json').read_bytes()
last=json.loads((old/'receipt.json').read_bytes())
assert last['outcome']=='CHECK-ASHORE' and last['runs'][0]['fresh']and last['runs'][0]['clean']and not last['errors']
ev=last['events'][-1]
assert ev['name']=='shutdown'and ev['closed']and not ev['connected'] and ev['documents']==1
st=last['frames'][-1]
assert st['n']==4009 and st['ground']and st['cap'] and not st['busy']and st['high']
db=oldProfile/'Profile'/'Default'/'Local Storage'/'leveldb'
assert [p.name for p in db.glob('*.log')]==['000003.log'] and not list(db.glob('*.ldb'))
assert sha(db/'000003.log')=='bb04f6935b6adac4c80ab55649de432b322fcdf15948cc48e83266eab218d87b'
b=(db/'000003.log').read_bytes()
# Read only the last matching strings in this *exact* small test log. Never export or rewrite values.
pref='windstars.mirror-perf.127k.windstars.u01-g-m02-unified-copy-v2.'
keys=[pref+'windstars.save.2',pref+'wind-stars-v1','windstars.u01-g-copy-v2.wayfinding.1']
def peek(key):
 k=b'_https://appassets.androidplatform.net\0\1'+key.encode()
 i=b.rindex(k)+len(k)
 n=b[i];i+=1
 if n>127:
  assert b[i]<128;n=n%128+b[i]*128;i+=1
 assert b[i]==1
 raw=b[i+1:i+n];assert len(raw)==n-1
 return json.loads(raw),[n-1,hashlib.sha256(raw).hexdigest()]
data=peek(keys[0])[0]
assert data['worldId']=='windstars' and data['saveSchemaVersion']==2 and data['prefs']['quality']==2 and not data['prefs']['adaptive']
assert data['position']['layer']=='L+1' and data['position']['yaw']==0
oldInput=dict(source=last['source'],web=last['web'],raw=sha(old/'receipt.json'),lease=sha(old/'lease.json'),exit=ev,finalStep=st['n'],position=st['p'],layer=st['level'],oldHint=st['guide'],
 testLogSHA=sha(db/'000003.log'),keyHashes=[hashlib.sha256(k.encode()).hexdigest()for k in keys],fingerprints=[peek(k)[1]for k in keys],
 visits=len(data['visits']),stars=len(data['stars']),items=len(data['items']),quests=len(data['quests']),prefs=data['prefs']['quality'],region=data['position']['region'])
assert oldInput['fingerprints'][0][1]=='0695e5e6fc74c0d0f87598996bcc72903779be55fc71f00048f6d1416b452546'
assert sha(runtime/'Play-High.cmd')==candidate['cmd'] and sha(launcher)==candidate['launcher']
assert sha(runtime/'web'/'liora.glb')=='cc2b0e4f5699d6973fbde738722dda8aba452e8c2ccc44f9082b25e010363826'
assert sha(browser)==candidate['chromium']
env={'PATH':os.environ['PATH'],'HOME':str(app),'TMPDIR':str(app),'LANG':'C.UTF-8','NODE_ENV':'production'}
assert subprocess.check_output(['node','play.mjs','--verify'],cwd=launcher.parent,env=env,text=True).strip()=='OK 101 '+candidate['web']
assert not any(app.iterdir())
lease=dict(candidate=candidate['web'],driver=sha(driver),previous=oldInput,build=sha(proof/'launcher.json'),game=sha(proof/'files.json'),hero=sha(runtime/'web'/'liora.glb'),source=candidate['source'],launcher=sha(launcher),cmd=sha(runtime/'Play-High.cmd'),started=False,exclusive=False,attempts=0,freeMiB=int(next(line.split()[1]for line in Path('/proc/meminfo').read_text().splitlines() if line.startswith('MemAvailable:')))//1024,diskMiB=shutil.disk_usage(app).free//1048576)
def write():(app/'lease.json').write_text(json.dumps(lease,indent=1)+'\n')
def end(msg,rc):
 lease.update(result=msg,exit=rc);write();print(msg,flush=True);sys.exit(rc)
if lease['freeMiB']<4096 or lease['diskMiB']<900:end('HOLD / resources',72)
env={'PATH':os.environ['PATH'],'HOME':str(app),'TMPDIR':str(app),'LANG':'C.UTF-8','NODE_ENV':'production'}
with open('/tmp/windstars-render-serial.lock','a')as lock:
 lease['attempts']=1
 try:fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
 except BlockingIOError:end('HOLD / renderer busy',73)
 lease['exclusive']=True;write()
 names=subprocess.check_output(['ps','-eo','comm=,state='],text=True).splitlines()
 if any(n.split()[0].lower() in ('chrome','chromium','headless_shell','chrome-headless','chrome-headless-shell','blender','firefox','xvfb') and n.split()[-1]!='Z'for n in names if n.strip()):end('HOLD / active renderer',74)

 # Temporarily align the same isolated scratch directory with the locked launcher's test name.
 # Preserve its inode; restore the original pathname even on an ordinary renderer failure.
 dest=app/'.local/share/WindStars'/candidate['profile']
 assert not dest.exists() and app.stat().st_dev==oldProfile.stat().st_dev
 dest.parent.mkdir(parents=True,mode=0o700)
 original=oldProfile.stat().st_ino
 lease.update(sameOrigin=True,sameInodeBefore=False,restoredPath=False)
 write();t=time.monotonic();rc=1
 oldProfile.rename(dest)
 try:
  assert dest.stat().st_ino==original
  lease.update(sameInodeBefore=True,started=True);write()
  with open(app/'smoke.log','xb')as dst:
   rc=subprocess.run(['timeout','--signal=TERM','--kill-after=18s','535s','nice','-n','10','ionice','-c3','node',driver,app,browser,runtime,proof],stdout=dst,stderr=subprocess.STDOUT,env=env,cwd=app).returncode
 finally:
  assert dest.stat().st_ino==original and not oldProfile.exists()
  dest.rename(oldProfile)
  lease.update(elapsedS=round(time.monotonic()-t,3),restoredPath=oldProfile.stat().st_ino==original,lockedAfter=any((oldProfile/'Profile').glob('Singleton*')))
  write()
 end('HOLD / inspect receipt.json' if rc else 'Completed / check receipt.json',rc)
