"""Extract and verify only the signed-off private QA package in a new isolated directory.
Usage: python3 -B readback.py ZIP ARCHIVE_JSON NEW_RECEIPT_JSON [--full]
Set TMPDIR to any sufficiently large local scratch volume with executable files.
"""
import os,sys,tempfile,json,hashlib,shutil,zipfile,subprocess,time
from pathlib import Path
from rebuild import title,h,safe,sha,web,source,base,oldweb,enc,checkzip,read,local,put,digest,tree
assert __debug__
os.umask(0o077)
here=Path(__file__).resolve().parent
archive,pin,dest=[Path(k).resolve()for k in sys.argv[1:4]]
full=sys.argv[4:]==['--full']
assert len(sys.argv)==4 or full
assert not dest.exists() and dest.parent.is_dir()
meta=read(pin)
assert h(archive)==meta['sha256'] and archive.stat().st_size==meta['bytes']
assert meta['source']==source and meta['manifest']==web
assert meta['filename']==title+'.zip'
start=time.monotonic()
def shell(cwd,*cmd):
 return subprocess.run(cmd,cwd=cwd,env=dict(PATH=os.environ['PATH'],LANG='C.UTF-8',HOME=str(cwd),PYTHONDONTWRITEBYTECODE='1',TMPDIR=os.environ.get('TMPDIR','/tmp')),check=True,stdout=subprocess.PIPE,text=True).stdout.strip()
def verify_player(app,m):
 assert all(h(local(app,k))==v for k,v in m.items())
 assert shell(app,'node','play.mjs','--verify')=='OK 101 '+web
with tempfile.TemporaryDirectory(prefix='ws-bank-extract-')as work:
 w=Path(work);root=w/title;out=w/'rebuilt'
 assert shutil.disk_usage(w).free>(1350 if full else 190)*1024**2
 root.mkdir()
 with zipfile.ZipFile(archive)as z:
  names=z.namelist()
  assert len(names)==len(set(names))==129 and all(k.startswith(title+'/')for k in names)
  assert len({k.casefold()for k in names})==129
  checkzip(z,set(names))
  for k in names:put(root,k[len(title)+1:],z.read(k))
 idx=read(root/'Recovery/inventory.json')
 assert h(root/'Recovery/inventory.json')==meta['archiveManifest']
 assert h(root/'SHA256SUMS')==meta['sha256list']
 assert len(tree(root))==meta['files']==129
 assert set(tree(root))==set(idx['player'])|set(idx['additional'])|{'Recovery/inventory.json','SHA256SUMS'}
 assert h(root/'rebuild.py')==h(here/'rebuild.py')
 assert h(root/'README.zh-CN.txt')==h(here/'PLAY.zh-CN.txt') and h(root/'Landmarks.zh-CN.txt')==h(here/'Landmarks.zh-CN.txt')
 assert h(root/'Recovery/Developer.zh-CN.txt')==h(here/'Developer.zh-CN.txt')
 verify_player(root,idx['player'])
 command=(root/'Play-High.cmd').read_text()
 assert command.splitlines()==['@echo off','cd /d "%~dp0" || exit /b 1','node play.mjs --high']
 launcher=(root/'play.mjs').read_text()
 assert "'R8-63-127K-CloudBrook-Dive-QA-Only','Profile'"in launcher
 assert "'R8-63-127K-Mirror-CloudBrook-20261231','Profile'"not in launcher
 assert h(root/'play.mjs')=='24ac29280b68077f01d4e621daecaa17e1d00527f40514b65349ecbab313cb50'
 assert not any('Profile'in Path(k).parts for k in tree(root))
 # Detect wrong files at the real verification entry, only on this disposable extraction.
 index=root/'web/index.html';payload=index.read_bytes()
 try:
  index.write_bytes(payload+b'\n')
  r=subprocess.run(['node','play.mjs','--verify'],cwd=root,env={'PATH':os.environ['PATH'],'HOME':str(w),'LANG':'C.UTF-8'},capture_output=True)
  assert r.returncode!=0 and '游戏文件不完整'.encode()in r.stderr
 finally:index.write_bytes(payload)
 verify_player(root,idx['player'])
 print('Restored 120 player files, verified startup and mismatch refusal',flush=True)
 checks=shell(root,sys.executable,'-B','rebuild.py','--verify')
 assert 'Verified exact launcher'in checks and web in checks
 print('Verified both offline archives and rollback inputs',flush=True)
 result=dict(source=source,manifest=web,exactArchive=meta['sha256'],size=meta['bytes'],files=129,zipMembersChecked=True,launcherFiles=120,
  extractedOutsideSource=True,profilePresent=False,actualVerifier=True,isolatedProfileTarget=True,changedEntryRejected=True,originalRestored=True,full=full,
  offlineInputHashMatched=True,windowsCmdReadOnly=True,gameplayLaunched=False)
 if full:
  assert not os.statvfs(w).f_flag&os.ST_NOEXEC
  print('Rebuilding from this extraction only',flush=True)
  subprocess.run([sys.executable,'-Bu','rebuild.py',out],cwd=root,env=dict(PATH=os.environ['PATH'],LANG='C.UTF-8',HOME=str(w),PYTHONDONTWRITEBYTECODE='1',TMPDIR=os.environ.get('TMPDIR','/tmp')),check=True)
  details=read(out/'rebuild-result.json')
  assert details['source']==source and details['web']==web
  assert details['original']==base and details['originalWeb']==oldweb
  assert digest(out/'baseline/candidate/coach')==base and digest(out/'candidate/coach')==digest(out/'patched/coach')==source
  assert details['samePlayerFiles']==120 and details['exactReverseAndReapply'] and details['typecheck']
  expected=out/'expected'
  runner=out/'patched/CloudBrook-Private'
  verify_player(runner,idx['player'])
  assert all((runner/k).read_bytes()==(root/k).read_bytes()for k in idx['player'])
  assert all(h(expected/k)==h(out/'patched/web1'/k)for k in ['manifest.json','observed.json'])
  result['reconstruction']=details
  result['byteForBytePlayer']=True
  result['depsInPackage']=True
  result['independentRebuildDirectory']=True
 verify_player(root,idx['player'])
 assert h(archive)==meta['sha256']
result['elapsedS']=round(time.monotonic()-start,3)
with dest.open('xb')as out:out.write(enc(result))
print('OK independent verification',h(dest),result['elapsedS'])
