"""Bounded offline Chromium lab. Uses only 970cda6's anonymous test HOME and a separate disposable receiver."""
from pathlib import Path
import sys,os,hashlib,json,re,subprocess,time,shutil
if not __debug__:raise SystemExit('assertions required')
os.umask(0o077)
here=Path(__file__).resolve().parent
app,browser,old,work,prior,src=[Path(os.path.abspath(k))for k in sys.argv[1:7]]
def digest(b):return hashlib.sha256(b).hexdigest()
def sha(p):return digest(p.read_bytes())
def load(p):return json.loads(p.read_bytes())
def lines(p):return [json.loads(x)for x in p.read_bytes().splitlines()]
def compact(x):return json.dumps(x,ensure_ascii=False,separators=(',',':')).encode()
def area(p):assert p.is_dir()and not p.is_symlink()and p.resolve()==p and p.stat().st_uid==os.getuid()
def regular(p):assert p.is_file()and not p.is_symlink()and p.resolve()==p and p.stat().st_uid==os.getuid()
def fingerprint(root):
 area(root)
 row=[]
 for p in sorted(root.iterdir()):
  regular(p)
  st=p.stat()
  row.append([p.name,st.st_ino,st.st_mtime_ns,st.st_size,sha(p)])
 return digest(compact(row))
def main():
 info=load(here/'launcher.json')
 full=load(here/'lease.json')
 assert full['attempts']==1 and full['exclusive']==False and full['exit']==73 and full['stages']==[]
 assert full['driver']==sha(here/'journey.mjs') and full['bridge']==info['port']
 assert old==Path('/tmp')/'ws-877-eco-journal-20270101'/'web'
 assert work==Path('/tmp')/'ws-877-journal-desktop-20270101'/'bridge'
 assert src==app.parent/'source/coach'and not work.exists()
 area(work.parent);area(src)
 node=here/'dom.mjs'
 mount=here/'menu.ts'
 expected=load(work.parent/'check/dom-build.json')
 assert expected['source']==info['source']and expected['web']==info['web']and expected['bridge']==info['port']
 assert expected['mount']==sha(mount) and len(expected['inputs'])==8
 for path,key in expected['inputs'].items():assert sha(src/path)==key
 for needle in ('.setItem(','.removeItem(','.clear(','.addInitScript(','.dispatchEvent(','.click(','.restore(','.finish(','.setStorageState(','.setInputFiles(','.reload(','page.setContent(','.evaluateHandle(','.postMessage(','storageState:','DOMStorage.set','localStorage[','FileReader(','new File(','new Blob(','setCurrentTime','Emulation.set'):
  assert needle not in node.read_text()+mount.read_text(),needle
 assert node.read_text().count('await fc.setFiles(sourceFile.file)')==1
 assert node.read_text().count('await page.touchscreen.tap(')==1
 assert '--disable-webgl'in node.read_text()and '--disable-gpu'in node.read_text()
 subprocess.run(['node','--check',node],check=True)
 # Preflight only. Do not acquire any render lease, run the production renderer or create a game instance.
 subprocess.run([sys.executable,'-B',here/'run.py',app,browser,old,work,prior,'--preflight-only'],check=True)
 assert sha(work/'source-check.json')==sha(here/'source-check.json')
 source=old/'.local/share/WindStars'/info['profile']/'Profile'
 db=source/'Default/Local Storage/leveldb'
 target=work/'blank/Profile'
 exported=work/'source-download/Downloads/WindStars/Desktop-DryBank-P1'
 targetSaved=work/'target-download/Downloads/WindStars/Desktop-DryBank-P1'
 assert not os.path.lexists(source/'SingletonLock')
 assert not os.path.lexists(target.parent)
 def original():
  area(db);area(exported)
  q=list(exported.iterdir())
  assert len(q)==1 and re.fullmatch(r'WindStars-save-[0-9a-f]{32}\.json',q[0].name)
  regular(q[0])
  assert not os.path.lexists(source/'SingletonLock')and not(source.parent/'Downloads').exists()
  assert digest(load(q[0])['payload'].encode())==load(here/'source-check.json')['oldReceipt']
  return dict(sourceBucket=fingerprint(db),output=fingerprint(exported),file=sha(q[0]),size=q[0].stat().st_size)
 result=dict(driver=sha(node),mount=sha(mount),precheck=sha(here/'source-check.json'),inputManifest=sha(work.parent/'check/dom-build.json'),
  source=info['source'],web=info['web'],port=info['port'],testOnly=True,distinctProfiles=True,physicalOSPicker=False,webgl=False,
  gameBoot=False,rendererLeaseAttempts=0,filesSuppliedToChooser='original disk export only',stages=[])
 dest=work/'processes.json'
 def report():
  dest.write_text(json.dumps(result,ensure_ascii=False,indent=1)+'\n')
 def ceiling():
  assert int(next(line.split()[1]for line in Path('/proc/meminfo').read_text().splitlines()if line.startswith('MemAvailable:')))>2048*1024
  assert shutil.disk_usage(work).free>500*1048576
 for stage in ('compile','export','restore','cold'):
  ceiling()
  assert not os.path.lexists(source/'SingletonLock')and not os.path.lexists(target/'SingletonLock')
  if stage=='restore':assert not target.parent.exists()
  if stage=='cold':
   area(target/'Default')
   assert not targetSaved.exists() and result['afterReceiverClose']==fingerprint(target/'Default/Local Storage/leveldb')
  if stage in ('restore','cold'):assert original()==result['afterSourceClose']
  if stage!='compile':assert sha(work/'dom-build.json')==result['inputManifest']
  tmp=work/('private-'+stage);tmp.mkdir()
  env={'PATH':os.environ['PATH'],'HOME':str(work),'TMPDIR':str(tmp),'LANG':'C.UTF-8','NODE_ENV':'production','GOMAXPROCS':'1'}
  part=dict(stage=stage,deadlineS=75)
  result['stages'].append(part);report()
  t=time.monotonic()
  with (tmp/'process.log').open('xb')as out:
   rc=subprocess.run(['timeout','--signal=TERM','--kill-after=10s','75s','nice','-n','15','ionice','-c3','node',node,work,browser,app,old,src,stage],cwd=tmp,stdout=out,stderr=subprocess.STDOUT,env=env).returncode
  part.update(exit=rc,durationS=round(time.monotonic()-t,3),isolatedProcessExited=True)
  print(stage,rc,part['durationS'],flush=True)
  p=work/(stage+'.jsonl')
  if p.exists():
   log=lines(p)
   part.update(sha=sha(p),events=len(log),closed=any(x.get('disconnected')and x.get('closed')for x in log if x['tag']=='closed'))
  report()
  if rc:raise SystemExit(rc)
  if stage=='compile':
   assert load(work/'dom-build.json')==expected
   continue
  assert part['closed'] and log[-1]['tag']=='complete'
  assert not os.path.lexists(source/'SingletonLock')and not os.path.lexists(target/'SingletonLock')
  if stage=='export':result['afterSourceClose']=original()
  else:
   assert original()==result['afterSourceClose']
   part.update(sourceDBUnchanged=True,originalFileUnchanged=True)
  if stage=='restore':
   result['afterReceiverClose']=fingerprint(target/'Default/Local Storage/leveldb')
   assert not targetSaved.exists()
  if stage=='cold':
   area(targetSaved)
   assert len(list(targetSaved.iterdir()))==2
   result['afterColdClose']=original()
   result['savedAgain']=sorted([sha(p)for p in targetSaved.iterdir()])
   assert result['afterColdClose']['file']in result['savedAgain']
  report()
 assert subprocess.check_output(['node','play.mjs','--verify'],cwd=app,env=env,text=True).strip()=='OK 101 '+info['web']
 result['closedAll']=True
 report()
if __name__=='__main__':main()
