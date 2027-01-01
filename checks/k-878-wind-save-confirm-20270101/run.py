"""One receiver, one real chooser and confirmation; a second process only for a cold read."""
from pathlib import Path
import fcntl,json,sys,os,time,hashlib,shutil,subprocess,lzma
if not __debug__:raise SystemExit('checks required')
os.umask(0o077)
sha=lambda b:hashlib.sha256(b).hexdigest()
def digest(f):return sha(f.read_bytes())
def read(f):return json.loads(f.read_bytes())
here=Path(__file__).resolve().parent
work,nwork,seed,base,game,pkg,browser,src=map(Path,sys.argv[1:])
assert work==Path('/tmp')/'ws-k-878-wind-save-confirm-20270101'/'accept'
assert nwork==Path('/tmp')/'ws-k-878-wind-save-transfer-20270101'/'probe'
assert work.resolve()==work and not work.exists()
work.mkdir(mode=0o700)
assert seed.resolve()==seed==Path('/tmp/drybank-p1-wind-island-20270101/game')
assert nwork==nwork.resolve()
assert digest(base/'SHA256SUMS')=='4ea27df7679bdd345947c740f588b19715b4466e3d3302844a3b59673f7af89b'
assert digest(pkg/'SHA256SUMS')=='174cc6e0f5f1e653e034e70dc0932ad8255d455c721ed8b01d524ec621511cbf'
for d in (base,pkg,game):
 subprocess.run(['sha256sum','--quiet','--strict','--check','SHA256SUMS'],cwd=d,check=True)
assert subprocess.check_output([sys.executable,'-B',base/'audit.py'])==(base/'summary.json').read_bytes()
def verify_file():
 assert subprocess.check_output([sys.executable,'-B',base/'check-export.py',seed])==(base/'exported.json').read_bytes()
verify_file()
p=read(base/'identity.json');q=read(base/'sealed.json');prev=read(base/'summary.json')
assert p['newSource']=='5cb5bdcd19431db0ccfe3d9c0e7ce5f7bf16382f828192f9c4afca26a22bb219'
assert p['newWeb']=='781bdc8e9b83e1d8d3b1b0cc7d8eeadac86451729c1a91cbcfea27db0089ac62'
assert digest(browser)==p['browser']and digest(game/'play.mjs')==p['newLauncher']and digest(game/'desktop-save.mjs')==p['bridge']
assert read(pkg/'package.json')['zip']['sha256']==p['zip']=='12e7b2e4111d247a79cbb138076ea8cda91d78b8b4a0699930a9a6028f416a77'
assert digest(game/'SHA256SUMS')==read(pkg/'package.json')['zip']['manifestSHA']
assert game.name==Path(read(pkg/'package.json')['zip']['name']).stem and len([i for i in game.rglob('*')if i.is_file()])==123
assert prev['exportSHA']==q['exported']['sha']=='9f85931eeaf3158256c0b6600146bd6648e75fdd8bec9944f13e937bc837a856'
assert prev['exportBytes']==719 and prev['verifiedNoWriteBeforeConfirmation']and prev['receiverUnlocked']and prev['receiverExit']==124
assert (nwork/'lease.json').read_bytes()==(base/'lease.json').read_bytes()
assert (nwork/'import.jsonl').read_bytes()==lzma.decompress((base/'import.jsonl.xz').read_bytes())
receiver=nwork/'receiver'
world=receiver/'.local/share/WindStars'
profile=world/p['newProfile']/'Profile'
assert profile.resolve()==profile and os.listdir(world)==[p['newProfile']] and profile.is_dir()
assert not receiver.samefile(seed)
db=profile/'Default/Local Storage/leveldb'
journal=db/'000003.log'
def unlocked():return not any(profile.glob('Singleton*'))
def disk():
 assert unlocked() and db.resolve()==db and journal.is_file() and not journal.is_symlink()
 assert not list(db.glob('*.ldb')) and list(db.glob('*.log'))==[journal]and journal.stat().st_size<64000
 return {'sha':digest(journal),'bytes':journal.stat().st_size}
start_disk=disk()
assert start_disk=={'sha':q['receiver']['sha'],'bytes':943}
assert q['receiver']['mainLast']['sha']==prev['newMainPre'] and not q['receiver']['backup']and not q['receiver']['pre2']
inode=profile.stat().st_ino
pins={'src/core/manage.ts':'4e3af22f5ef72899e083e023ea6f87e966097b9bd89a1876bde9b2d7b9e2d8a3','src/core/save.ts':'f4d499313a275ac851865afacda5a8de9ecf3c6b2a7dbd5d23c464c7a227d371','src/main.ts':'e703aadceaf4cae5f5b46180b0dfe7c5c79038eeea714f23bbcb111ded304289'}
for file,h in pins.items():assert digest(src/file)==h
driver=here/'confirm.mjs'
body=driver.read_text()
assert all(t not in body for t in ['.setItem(','.removeItem(','.clear(','.click(','.dispatchEvent(','.route(','.addInitScript(','.reload(','.goto(','setStorageState','--disable-webgl','--disable-gpu','DOMStorage.set','DOMStorage.remove','localStorage[','page.screenshot','Emulation.set','sessionStorage'])
assert body.count("tap(yes,'恢复并重启')")==1 and body.count('fc.setFiles(')==1
subprocess.run(['node','--check',driver],check=True)
en=dict(PATH=os.environ['PATH'],HOME=str(receiver),TMPDIR=str(work),LANG='C.UTF-8',NODE_ENV='production')
assert subprocess.check_output(['node','play.mjs','--verify'],cwd=game,env=en,text=True).strip()=='OK 101 '+p['newWeb']
def memory():return int(next(l.split()[1]for l in Path('/proc/meminfo').read_text().splitlines()if l.startswith('MemAvailable:')))//1024
def space():return shutil.disk_usage(work).free//1048576
evidence=dict(previous='fd5cdd54151ed277c2b99c5311113023b2832317',manifest=digest(base/'SHA256SUMS'),archive=p['zip'],web=p['newWeb'],source=p['newSource'],cmd=digest(game/'Play-High.cmd'),launcher=p['newLauncher'],driver=digest(driver),check=digest(Path(__file__)),pins=pins,browser=p['browser'],oldExport=q['exported'],receiverBefore=start_disk,receiverUnlocked=unlocked(),expectedBlank=q['receiver']['mainLast'],beforeMirror=q['receiver']['mirrorLast'],priorPreviewWrites=0,exclusive=False,attempts=0,windowS=710,processes=[])
def save():(work/'lease.json').write_text(json.dumps(evidence,indent=1)+'\n')
def finish(reason,code):
 evidence.update(reason=reason,exit=code);save();print(reason,flush=True);sys.exit(code)
if memory()<4096 or space()<810:finish('HOLD resources',72)
with open('/tmp/windstars-render-serial.lock','a')as handle:
 evidence['attempts']=1
 try:fcntl.flock(handle,fcntl.LOCK_EX|fcntl.LOCK_NB)
 except BlockingIOError:finish('HOLD busy',73)
 evidence['exclusive']=True;save()
 names=subprocess.check_output(['ps','-eo','comm=,state='],text=True).splitlines()
 if any(n.split()[0].lower()in('chrome','chromium','headless_shell','chrome-headless','chrome-headless-shell','blender','firefox','xvfb')and n.split()[-1]!='Z' for n in names if n.strip()):finish('HOLD other renderer',74)
 verify_file();assert disk()==start_disk
 begin=time.monotonic()
 for stage in ('confirm','cold'):
  budget=int(710-(time.monotonic()-begin))
  if stage=='cold'and (budget<144 or memory()<3500 or space()<480):
   evidence['cold']='NOT RUN / time or resources';break
  limit=min(budget,665 if stage=='confirm'else 325)
  if stage=='cold':assert digest(journal)==evidence['afterConfirm']['sha']
  assert profile.stat().st_ino==inode and unlocked()
  r=dict(stage=stage,budget=limit,freeMiB=memory(),tmpMiB=space(),initial=disk());evidence['processes'].append(r);save()
  tmp=work/('temp-'+stage);tmp.mkdir()
  t=time.monotonic()
  with (work/(stage+'.log')).open('xb')as sink:
   cmd=['timeout','--signal=TERM','--kill-after=8s',str(limit)+'s','nice','-n','10','ionice','-c3','node',driver,stage,work,seed,base,game,browser,receiver,str(limit)]
   code=subprocess.run(cmd,cwd=work,env=dict(en,TMPDIR=str(tmp)),stdout=sink,stderr=subprocess.STDOUT).returncode
  r.update(exit=code,elapsed=round(time.monotonic()-t,3),unlocked=unlocked(),sameDirectory=profile.stat().st_ino==inode)
  save();print(r,flush=True)
  verify_file();evidence['senderAndFileUnchanged']=True;save()
  if not unlocked():finish('HOLD profile lock',76)
  after=disk()
  assert sha(journal.read_bytes()[:r['initial']['bytes']])==r['initial']['sha']
  r.update(final=after,originalPrefixUnchanged=True);save()
  if code:finish('HOLD / '+stage,code)
  if stage=='confirm':
   evidence['afterConfirm']=after
   rows=[json.loads(line)for line in (work/'confirm.jsonl').read_bytes().splitlines()]
   assert any(z['event']=='confirmed'for z in rows)
   assert rows[-1]['event']=='closed' and rows[-1]['closed']and rows[-1]['disconnected']
   save()
 evidence['elapsed']=round(time.monotonic()-begin,3)
 finish('Finished / check independent audit',0)
