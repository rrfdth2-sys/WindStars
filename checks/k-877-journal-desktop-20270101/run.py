"""One nonblocking shared render lease. Three isolated launcher processes. Only the 970cda6 temporary test profile is eligible."""
from pathlib import Path
import sys,os,hashlib,json,re,subprocess,time,shutil,fcntl,tempfile
if not __debug__:raise SystemExit('assertions required')
os.umask(0o077)
here=Path(__file__).resolve().parent
app,browser,old,work,prior=[Path(os.path.abspath(k))for k in sys.argv[1:6]]
info=json.loads((here/'launcher.json').read_bytes())
driver=here/'journey.mjs'
def h(x):return hashlib.sha256(x).hexdigest()
def sha(p):return h(p.read_bytes())
def dump(p,obj):
 with p.open('x')as f:json.dump(obj,f,ensure_ascii=False,indent=1);f.write('\n')
def lines(p):return [json.loads(b)for b in p.read_bytes().splitlines()if b]
def compact(x):return json.dumps(x,separators=(',',':'),ensure_ascii=False).encode()
def pathcheck(p):
 assert p.is_dir()and not p.is_symlink()and p.resolve()==p and p.stat().st_uid==os.getuid()
def filecheck(p):
 assert p.is_file() and not p.is_symlink() and p.resolve()==p and p.stat().st_uid==os.getuid()
assert old==Path('/tmp')/'ws-877-eco-journal-20270101'/'web'
assert info['profile']=='R8-63-127K-Eco-Journal-20270101'
assert info['source']=='2c70af1782e3f8b29d75767b9ff8cb3a83ae0d2c189b2fd5dc6d90936ab0e38e'and info['web']=='94f373cf6d12dc75ce3d63a56b2d94620ac70d517abde264e088aee502eb632b'
assert not work.exists()and not work.is_relative_to(old)and old.resolve()==old and work.resolve()==work
for k in ('launcher.json','build.json'):assert sha(here/k)==sha(prior/k)
pathcheck(old)
assert sha(app/'play.mjs')==info['launcher']and sha(app/'desktop-save.mjs')==info['port']and sha(browser)==info['chromium']
s=driver.read_text()
for blocked in ('.setItem(','.removeItem(','.clear(','.route(','.addInitScript(','.dispatchEvent(','.click(','Storage.set','game.warp','new SaveBook','--disable-webgl','--disable-gpu','setStorageState','setCurrentTime','toDataURL(','screenshot(','setInputFiles','Storage.prototype','setItem(','delete localStorage','Page.reload','touchCancel','Emulation.set','localStorage[','sessionStorage','writeFileSync(file','page.reload('):
 assert blocked not in s,blocked
assert s.count('fc.setFiles(file)')==1 and s.count('openWorld({high:true,test})')==1
subprocess.run(['node','--check',driver],check=True)
for k,d in (('smoke.jsonl','95fa5c0a8a924087145de0d744669abc80eac69399e56845b68f88979ff63274'),('lease.json','50307ea81ed8a26d2dcfb4f56970c6dcf6343efa9d09aced532ca7673db54d4f')):
 filecheck(old/k)
 assert sha(old/k)==sha(prior/k)==d
raw=lines(old/'smoke.jsonl')
def only(cond):
 q=[e for e in raw if cond(e)]
 assert len(q)==1
 return q[0]
assert len([x for x in raw if x['tag']=='boot'])==2
for i in [1,2]:
 b=only(lambda e:e.get('opening')==i and e['tag']=='boot')
 assert b['source']==info['source']and b['web']==info['web']and b['profile']==info['profile']and b['empty']==(i==1)
 c=only(lambda e:e.get('opening')==i and e['tag']=='closed')
 assert c['closed']and c['disconnected']and c['onlyExpected']and not any(c[k] for k in ('loadedErrors','nav','observerFailure','filePicker','download','exportsMade'))
assert raw[-1]==c and only(lambda e:e['tag']=='complete')['trusted']
assert json.loads((old/'lease.json').read_bytes())['exit']==0
previous=only(lambda e:e['tag']=='save'and e['stage']=='revisit')
assert previous['sha']=='0f369dd77669450517b1a15ad35c6fdf52c0ab369ab9c79ed4996fa680306d92'
assert previous['visits']==['windstars.base.trail.summit','windstars.base.journal.windward']
assert previous['stars']==previous['items']==previous['quests']==[]
assert previous['unlocked']==['windstars.base.site.meadow','windstars.base.site.starfall']
src=old/'.local/share/WindStars'/info['profile']
prof=src/'Profile'
db=prof/'Default/Local Storage/leveldb'
destination=src/'Downloads/WindStars/Desktop-DryBank-P1'
for p in (src.parent,src,prof,prof/'Default',db):pathcheck(p)
assert list(src.parent.iterdir())==[src]and list(src.iterdir())==[prof]
assert not os.path.lexists(prof/'SingletonLock')and not (src/'Downloads').exists()
def inventory(root):
 pathcheck(root)
 rows=[]
 for p in sorted(root.iterdir()):
  filecheck(p)
  st=p.stat()
  rows.append([p.name,st.st_ino,st.st_mtime_ns,st.st_size,sha(p)])
 return h(compact(rows))
# Identify a prior anonymous record by its exact, previously published digest.
# Neither select an alternate account nor recover a save from logs.
logs=list(db.glob('*.log'))
assert len(logs)==1
filecheck(logs[0])
assert logs[0].stat().st_size<65536
blob=logs[0].read_bytes()
digests=[]
guide='f83be30066d08af066437408a351c1b1823d84380813d6d14a9a2fefec2ea185'
guideSeen=mirrorSeen=False
for hit in re.finditer(rb'\{',blob):
 pos=hit.start()
 try:d,n=json.JSONDecoder().raw_decode(blob[pos:].decode('ascii','replace'))
 except ValueError:continue
 if not isinstance(d,dict):continue
 sig=h(blob[pos:pos+n])
 if sig==guide:guideSeen=True
 if sig==previous['mirror']:mirrorSeen=True
 if d.get('worldId')=='windstars'and d.get('saveSchemaVersion')==2:
  digests.append(sig)
  if sig==previous['sha']:
   assert d['position']['xyz']==previous['offset']and d['position']['region']==previous['region']
   assert all(d[k]==previous[k]for k in ('stars','quests','items','unlocked','visits'))
   assert d['prefs']['quality']==2 and not d['prefs']['adaptive']
   savedMeta=dict(prefs=h(compact(d['prefs'])),stableClock=h(compact({k:v for k,v in d['clock'].items()if k!='hour'})),guide=guide,bytes=n)
assert digests and digests[-1]==previous['sha']and guideSeen and mirrorSeen
del blob,d,digests
work.mkdir()
metadata=dict(source=info['source'],web=info['web'],priorTrace=sha(old/'smoke.jsonl'),priorExit=sha(old/'lease.json'),twoVerifiedCloses=True,oldReceipt=previous['sha'],mirror=previous['mirror'],offset=previous['offset'],visits=previous['visits'],closedBefore=True,testOnly=True,priorDownloadDirectoryAbsent=True,**savedMeta)
dump(work/'source-check.json',metadata)
print('source matched',metadata['oldReceipt'],flush=True)
if '--preflight-only' in sys.argv[6:]:sys.exit(0)
lease=dict(attempts=0,exclusive=False,stages=[],driver=sha(driver),launcher=info['launcher'],bridge=info['port'],freeMiB=int(next(line.split()[1]for line in Path('/proc/meminfo').read_text().splitlines()if line.startswith('MemAvailable:')))//1024,diskMiB=shutil.disk_usage(work).free//1048576)
def update():
 p=work/'lease.json'
 p.write_text(json.dumps(lease,ensure_ascii=False,indent=1)+'\n')
def end(msg,code):
 lease.update(result=msg,exit=code)
 update();print(msg,flush=True);sys.exit(code)
if lease['freeMiB']<4096 or lease['diskMiB']<900:end('HOLD resources',72)
start=time.monotonic()
env={'PATH':os.environ['PATH'],'HOME':str(work),'TMPDIR':str(work),'LANG':'C.UTF-8','NODE_ENV':'production'}
def verify():
 assert subprocess.check_output(['node','play.mjs','--verify'],cwd=app,env=env,text=True).strip()=='OK 101 '+info['web']
verify()
# Hold exactly one nonblocking lease for all sequential openings. No other renderer is stopped.
with open('/tmp/windstars-render-serial.lock','a')as lock:
 lease['attempts']=1
 try:fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
 except BlockingIOError:end('HOLD renderer busy',73)
 lease['exclusive']=True;update()
 names=subprocess.check_output(['ps','-eo','comm=,state='],text=True).splitlines()
 if any(n.split()[0].lower()in ('chrome','chromium','headless_shell','chrome-headless','chrome-headless-shell','blender','firefox','xvfb')and n.split()[-1]!='Z'for n in names if n.strip()):end('HOLD active renderer',74)
 def srcStamps():
  pathcheck(destination)
  files=list(destination.iterdir())
  assert len(files)==1 and re.fullmatch(r'WindStars-save-[a-f0-9]{32}[.]json',files[0].name)
  assert not os.path.lexists(prof/'SingletonLock')
  return dict(db=inventory(db),output=inventory(destination),file=sha(files[0]))
 target=work/'target'
 target.mkdir()
 destProfile=target/'.local/share/WindStars'/info['profile']/'Profile'
 for stage,deadline in [('export',345),('restore',525),('cold',670)]:
  home=old if stage=='export'else target
  if stage=='restore':assert not any(home.iterdir())
  if stage=='cold':pathcheck(destProfile/'Default')
  if stage!='export':
   assert not os.path.lexists(destProfile/'SingletonLock')
   assert srcStamps()==lease['sourceAtClose']
  budget=min(deadline,1390-int(time.monotonic()-start))
  if budget<180:end('HOLD elapsed budget',75)
  tmp=work/('temp-'+stage);tmp.mkdir()
  locals_=dict(env,HOME=str(home),TMPDIR=str(tmp))
  part=dict(stage=stage,budget=budget)
  lease['stages'].append(part);update()
  t=time.monotonic();print('start',stage,flush=True)
  with open(tmp/'log','xb')as dst:
   rc=subprocess.run(['timeout','--signal=TERM','--kill-after=20s',str(budget)+'s','nice','-n','10','ionice','-c3','node',driver,work,browser,app,old,stage],stdout=dst,stderr=subprocess.STDOUT,cwd=tmp,env=locals_).returncode
  part.update(exit=rc,elapsedS=round(time.monotonic()-t,3))
  log=work/(stage+'.jsonl')
  if log.is_file():
   last=lines(log)
   part.update(events=len(last),sha=sha(log),closed=any(r['tag']=='closed'and r['off']and r['closed']for r in last))
  update()
  if rc:end('HOLD '+stage,rc)
  assert part['closed']and last[-1]['tag']=='complete'
  if stage=='export':lease['sourceAtClose']=srcStamps()
  else:
   assert srcStamps()==lease['sourceAtClose']
   assert not os.path.lexists(destProfile/'SingletonLock')
   assert not (destProfile.parent/'Downloads').exists()
   part.update(downloadUnchanged=True,sourceStorageUntouched=True)
  update();verify()
 lease.update(elapsedS=round(time.monotonic()-start,3),sourceAfter=srcStamps(),targetDistinct=True)
 end('Completed, inspect logs',0)
