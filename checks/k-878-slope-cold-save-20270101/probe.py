"""One bounded resume check, two cold browser sessions at most. Only the pre-verified, closed Chromium test profile. Never supply player data."""
import math,lzma,sys,os,hashlib,json,time,fcntl,subprocess,shutil
from pathlib import Path
if not __debug__:raise SystemExit('enable assertions')
os.umask(0o077)
app,browser,runtime,proof,evidence,prior=[Path(x).resolve() for x in sys.argv[1:]]
# This one-off gate only accepts the independently fingerprinted test run.
old=Path('/tmp')/'ws-k-878-seated-return-20270101'/'web'
oldProfile=old/'.local/share/WindStars/R8-63-127K-South-Foothill-20270101'
assert app==Path('/tmp')/'ws-k-878-slope-cold-save-20270101'/'web'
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
assert not any(t in s for t in ['.setItem(','.removeItem(','.clear(','.route(','.addInitScript(','.dispatchEvent(','.click(','Storage.set','game.warp','new SaveBook','--disable-webgl','--disable-gpu','--disable-software-rasterizer','setStorageState','setCurrentTime','toDataURL(','screenshot(','setInputFiles','Storage.prototype', 'setItem(', 'delete localStorage', 'Page.reload', 'touchCancel','DOMStorage.set','DOMStorage.remove','Input.dispatchKeyEvent','Runtime.evaluate', 'Emulation.set', 'localStorage[', 'sessionStorage'])
subprocess.run(['node','--check',driver],check=True)
candidate=json.loads((proof/'launcher.json').read_text())
launcher=runtime/'play.mjs'

assert sha(proof/'launcher.json')=='8edd1add7dcbe9adb7d87946b31bdc5ad394c21bbb024ab50ae3ea2b3bfef58f'
assert sha(proof/'build.json')=='ecc03de16b9224f793e69c9482395f5d501f286897fa79625af27aa181268ac2'
assert sha(proof/'files.json')=='78086dd9d88a842eef246a715835821ae2eaf5af1429c847b31d16a8941e67fe'
assert {k.relative_to(runtime).as_posix():sha(k)for k in runtime.rglob('*')if k.is_file()}==json.loads((proof/'files.json').read_bytes())
from disk import disk
assert prior==Path('/tmp')/'ws-k-878-silver-return-touch-20270101'/'web'
assert sha(evidence/'SHA256SUMS')=='cbd079df95b149d117de1096ec5c2fa8a496e20449341fee43e5e9217bde6468'
subprocess.run(['sha256sum','--strict','--quiet','--check','SHA256SUMS'],cwd=evidence,check=True)
assert sha(prior/'lease.json')==sha(evidence/'lease.json')=='13e58c65ee4574c7b159a4c1da6d9ae73f498507ffbb96b1ad25f8d54c6cb73b'
assert sha(prior/'receipt.json')=='f304f7d11fa9229dd05df5156365f846eb1105309bf4a6613b68fa38ab592f5c'
assert lzma.decompress((evidence/'receipt-01.xz').read_bytes())==(prior/'receipt.json').read_bytes()
last=json.loads((prior/'receipt.json').read_bytes())
oldLease=json.loads((prior/'lease.json').read_bytes())
assert oldLease['restoredPath']and oldLease['exit']==0 and not oldLease['lockedAfter']
assert last['outcome']=='CHECK-TWO'and last['runs'][0]['clean']and not last['errors']
assert candidate['source']==last['source']and candidate['web']==last['web']
ev=last['events'][-1]
assert ev['name']=='shutdown'and ev['closed']and not ev['connected']and ev['documents']==1
st=last['frames'][-1]
assert st['n']==733 and st['ground']and st['cap']and not st['busy']and st['high']and not st['axis']
base=disk(oldProfile/'Profile')
proofSlot=json.loads((evidence/'storage.json').read_text())
assert base['sha256']==proofSlot['afterSHA']and base['fingerprints']==proofSlot['after']and base['keysSHA']==proofSlot['keysSHA']
assert candidate['profile']=='R8-63-127K-878-Silver-Return-Candidate-20270101'
assert base['latest']['high']and base['latest']['yaw']==0 and base['latest']['layer']=='L0'
oldInput=dict(source=last['source'],web=last['web'],raw=sha(prior/'receipt.json'),lease=sha(prior/'lease.json'),exit=ev,finalStep=st['n'],position=st['p'],layer=st['level'],slot=base['fingerprints'],diskHash=base['sha256'])
src=proof/'source/coach'
pins={'src/main.ts':'e703aadceaf4cae5f5b46180b0dfe7c5c79038eeea714f23bbcb111ded304289',
'src/physics.ts':'357d030288b8bd534c88726ded98878828ada8afdc6521d8947678a8fde139b7',
'src/land.ts':'8abb8cccb91074c66bf09399cc38e700b1670b127d7ec99fde084da9c8a90480',
'src/world/world.ts':'c4f0d5fed89c77c4a7cfd9c9fad4478481c3c0fd5b40fa3c95606f9b3e07351f',
'src/core/save.ts':'f4d499313a275ac851865afacda5a8de9ecf3c6b2a7dbd5d23c464c7a227d371'}
for path,digest in pins.items():assert sha(src/path)==digest
assert sha(runtime/'runtime/lib/coreBundle.js')=='5fff298dfc612b706b890b3a560dea8d6eddf01007fe61f5ff4b90d0ca13b145'
assert sha(runtime/'Play-High.cmd')==candidate['cmd'] and sha(launcher)==candidate['launcher']
assert sha(runtime/'web'/'liora.glb')=='cc2b0e4f5699d6973fbde738722dda8aba452e8c2ccc44f9082b25e010363826'
assert sha(browser)==candidate['chromium']
env={'PATH':os.environ['PATH'],'HOME':str(app),'TMPDIR':str(app),'LANG':'C.UTF-8','NODE_ENV':'production'}
assert subprocess.check_output(['node','play.mjs','--verify'],cwd=launcher.parent,env=env,text=True).strip()=='OK 101 '+candidate['web']
assert not any(app.iterdir())
lease=dict(candidate=candidate['web'],driver=sha(driver),previous=oldInput,build=sha(proof/'launcher.json'),game=sha(proof/'files.json'),hero=sha(runtime/'web'/'liora.glb'),source=candidate['source'],launcher=sha(launcher),cmd=sha(runtime/'Play-High.cmd'),sourceReferences=pins,diskScript=sha(here/"disk.py"),started=False,exclusive=False,attempts=0,freeMiB=int(next(line.split()[1]for line in Path('/proc/meminfo').read_text().splitlines() if line.startswith('MemAvailable:')))//1024,diskMiB=shutil.disk_usage(app).free//1048576)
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
  def dump(idx,record):
   with (app/('disk-%d.json'%idx)).open('x')as f:print(json.dumps(record,indent=1),file=f)
  assert disk(dest/'Profile')==base
  dump(0,base)
  lease['sessions']=[]
  for idx in (1,2):
   left=math.floor(640-(time.monotonic()-t))
   if idx==2 and left<145:
    rc=75;break
   with open(app/('boot-%d.log'%idx),'xb')as dst:
    rc=subprocess.run(['timeout','--signal=TERM','--kill-after=15s',str(min(455 if idx==1 else 185,left))+'s','nice','-n','10','ionice','-c3','node',driver,app,browser,runtime,proof,str(idx)],stdout=dst,stderr=subprocess.STDOUT,env=env,cwd=app).returncode
   rec=dict(number=idx,code=rc,elapsedS=round(time.monotonic()-t,3),unlocked=not any((dest/'Profile').glob('Singleton*')))
   lease['sessions'].append(rec);write()
   if not rec['unlocked']:break
   result=disk(dest/'Profile',base)
   dump(idx,result)
   if rc!=0:break
   assert result['fingerprints'][1:]==oldInput['slot'][1:] and result['writes'][1:]==[0,0]
   assert result['latest']['high']and result['latest']['layer']=='L0'and result['latest']['counts']==[0,0,0,0]
   assert not any((r for r in result['appended']if set(r['changes'])-{'clock.hour','position.xyz'}))
   base=result
 finally:
  assert dest.stat().st_ino==original and not oldProfile.exists()
  dest.rename(oldProfile)
  lease.update(elapsedS=round(time.monotonic()-t,3),restoredPath=oldProfile.stat().st_ino==original,lockedAfter=any((oldProfile/'Profile').glob('Singleton*')))
  write()
 end('HOLD / inspect per-boot receipts' if rc else 'Completed / check per-boot receipts',rc)
