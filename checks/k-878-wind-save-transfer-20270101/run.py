"""One exclusive lease. Export, import and cold restart use separate Chromium processes."""
from pathlib import Path
import fcntl,sys,os,subprocess,time,shutil,json
from identity import identity,read,digest,sha
if not __debug__:raise SystemExit('enable checks')
os.umask(0o077)
here=Path(__file__).resolve().parent
args=list(map(Path,sys.argv[1:]))
work,seed,last,winglog,island,oldcold,wing,oldapp,newapp,pack,browser=args
driver=here/'transfer.mjs'
assert not any(work.iterdir()) and identity(*args)==read(here/'identity.json')
info=read(here/'identity.json')
assert all(x not in driver.read_text() for x in ['.setItem(','.removeItem(','.clear(','.dispatchEvent(','.click(','.route(','.addInitScript(','.setStorageState(','.reload(','.goto(','--disable-webgl','DOMStorage.set','window.game','store.set','localStorage['])
subprocess.run(['node','--check',driver],check=True)
def memory():
 return int(next(s.split()[1]for s in Path('/proc/meminfo').read_text().splitlines()if s.startswith('MemAvailable:')))//1024
def disk():return shutil.disk_usage(work).free//1048576
lease=dict(driver=digest(driver),identity=digest(here/'identity.json'),source=info['oldWeb'],target=info['newWeb'],entered=False,attempts=0,exclusive=False,freeMiB=memory(),tmpMiB=disk(),sessions=[])
def write():(work/'lease.json').write_text(json.dumps(lease,indent=1)+'\n')
def end(label,code):
 lease.update(result=label,exit=code);write();print(label,flush=True);sys.exit(code)
if memory()<4096 or disk()<900:end('HOLD / resources',72)
old=seed/'.local/share/WindStars'/info['oldProfile'];recv=work/'receiver';new=recv/'.local/share/WindStars'/info['newProfile']
log=old/'Profile/Default/Local Storage/leveldb/000003.log'
assert not (old/'Downloads').exists() and digest(log)==info['oldDisk']
def unlocked(folder):return not any((folder/'Profile').glob('Singleton*'))
def dbStamp(root):
 top=root/'Profile/Default/Local Storage/leveldb'
 return {f.name:digest(f)for f in top.iterdir()if f.is_file()}
with open('/tmp/windstars-render-serial.lock','a')as lock:
 lease['attempts']=1
 try:fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
 except BlockingIOError:end('HOLD / renderer busy',73)
 lease['exclusive']=True;write()
 names=subprocess.check_output(['ps','-eo','comm=,state='],text=True).splitlines()
 if any(n.split()[0].lower() in ('chrome','chromium','headless_shell','chrome-headless','chrome-headless-shell','blender','firefox','xvfb')and n.split()[-1]!='Z'for n in names if n.strip()):end('HOLD / other renderer',74)
 assert unlocked(old) and not recv.exists() and identity(*args)==info
 recv.mkdir();start=time.monotonic()
 lease['entered']=True;write()
 for stage,cap in [('export',258),('import',365),('cold',253)]:
  assert unlocked(old) and unlocked(new)
  if stage!='export':assert dbStamp(old)==stamp and digest(chosen)==filehash
  if stage=='cold':assert dbStamp(new)==preclose
  remain=int(705-(time.monotonic()-start))
  if remain<102 or memory()<3500 or disk()<450:end('HOLD / bounded time or resources',75)
  t=time.monotonic()
  details=dict(stage=stage,freeMiB=memory(),tmpMiB=disk(),limit=min(cap,remain))
  lease['sessions'].append(details);write()
  folder=work/('temp-'+stage);folder.mkdir()
  env=dict(PATH=os.environ['PATH'],HOME=str(seed if stage=='export'else recv),TMPDIR=str(folder),NODE_ENV='production',LANG='C.UTF-8')
  with (work/(stage+'.log')).open('xb')as f:
   code=subprocess.run(['timeout','--signal=TERM','--kill-after=12s',str(details['limit'])+'s','nice','-n','10','ionice','-c3','node',driver,stage,work,seed,oldapp,newapp,browser],cwd=work,env=env,stdout=f,stderr=subprocess.STDOUT).returncode
  details.update(exit=code,seconds=round(time.monotonic()-t,3),unlocked=unlocked(old)and unlocked(new))
  print(details,flush=True);write()
  if code or not details['unlocked']:end('HOLD / '+stage,code or 76)
  if stage=='export':
   stamp=dbStamp(old)
   chosen,=(old/'Downloads/WindStars/Desktop-DryBank-P1').glob('WindStars-save-*.json')
   filehash=digest(chosen);lease.update(exportSHA=filehash,oldAfterExport=digest(log),sourceLogPrefix=sha(log.read_bytes()[:7154])==info['oldDisk'])
   assert lease['sourceLogPrefix']
  if stage=='import':preclose=dbStamp(new)
  assert stamp==dbStamp(old)and digest(chosen)==filehash
  write()
 lease.update(originalUntouchedByReceiver=True,sameFile=True,elapsedSeconds=round(time.monotonic()-start,3))
 end('Finished / audit receipts',0)
