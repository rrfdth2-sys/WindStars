"""Read back two private revisions. Never open a browser, game data or a player profile."""
from pathlib import Path,PurePosixPath
import sys,json,zipfile,hashlib,os,stat,subprocess,shutil
if not __debug__:raise SystemExit('enable assertions')
os.umask(0o077)
here=Path(__file__).resolve().parent
root,tmp,prior,land=[Path(n).resolve()for n in sys.argv[1:]]
assert not tmp.exists() and shutil.disk_usage(tmp.parent).free>1024**3
tmp.mkdir()
def h(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def j(p):return json.loads(p.read_bytes())
def inventory(d):
 files={}
 for f in d.rglob('*'):
  assert not f.is_symlink()
  if f.is_file():files[f.relative_to(d).as_posix()]=h(f)
 return files
def run(folder,*cmd):
 return subprocess.check_output(cmd,cwd=folder,text=True,timeout=330).strip()
records=j(here/'package.json')
result={}
for name,rec in records.items():
 p=root/'archives'/rec['name'];q=root/'library-check'/rec['name']
 assert p.is_file()and q.is_file()and not p.samefile(q)and not p.is_symlink()and not q.is_symlink()
 assert p.stat().st_size==q.stat().st_size==rec['bytes'] and p.read_bytes()==q.read_bytes()
 assert h(p)==h(q)==rec['sha256']
 attrs=('user.library-file-id','user.library-file-version')
 assert all(os.getxattr(p,attr) for attr in attrs)
 tagged=all(attr in os.listxattr(q)and os.getxattr(p,attr)==os.getxattr(q,attr)for attr in attrs)
 with zipfile.ZipFile(q) as z:
  assert z.testzip()is None and len(z.namelist())==len(set(z.namelist()))==rec['members']
  for info in z.infolist():
   n=info.filename
   assert n.startswith(q.stem+'/') and not stat.S_ISLNK(info.external_attr>>16)
   assert PurePosixPath(n).as_posix()==n and '..' not in n.split('/')and '\\'not in n
  z.extractall(tmp)
  assert all(z.read(k)==(tmp/k).read_bytes()for k in z.namelist())
 assert h(tmp/q.stem/'SHA256SUMS')==rec['manifestSHA']
 assert not run(tmp/q.stem,'sha256sum','--check','--quiet','SHA256SUMS')
 result[name]=dict(**rec,readBack=True,separateFile=True,originalLibraryAttributes=True,temporaryCopyAttributeMatch=tagged,allExtractedFilesVerified=True)
game=tmp/Path(records['player']['name']).stem
kit=tmp/Path(records['developer']['name']).stem
assert j(kit/'player.json')==records['player']
assert (game/'README.zh-CN.txt').read_bytes()==(kit/'START.zh-CN.txt').read_bytes()==(here/'START.zh-CN.txt').read_bytes()
assert (game/'SHA256SUMS').read_bytes()==(kit/'PLAYER-SHA256SUMS').read_bytes()
for n in ('rebuild.py','DEVELOPER.zh-CN.txt'):
 assert h(kit/n)==h(here/n)
for n in ('build-land.py','terrain.patch','land-pin.patch','rollback.patch','launcher.json','build.json','source.json'):
 assert h(kit/n)==h(land/n)
web=j(kit/'build.json');app=j(kit/'launcher.json');idx=j(kit/'files.json')
assert len(idx)==121 and inventory(game)=={**idx,**{k:h(game/k)for k in ['SHA256SUMS','README.zh-CN.txt']}}
old=prior/'WindStars-DryBank-Integrated-Offline-20270101.zip'
oldplayer=prior/'WindStars-DryBank-Complete-P1-20270101.zip'
assert h(old)==h(kit/'base'/old.name)==j(land/'rebuild.json')['developer']
assert h(oldplayer)==j(land/'rebuild.json')['oldPlayer']
assert h(game/'play.mjs')==app['launcher']==j(land/'web-summary.json')['launcher']
assert h(game/'Play-High.cmd')==app['cmd'] and h(game/'desktop-save.mjs')==app['port']
assert b'node play.mjs --high' in (game/'Play-High.cmd').read_bytes()
assert app['profile'] in (game/'play.mjs').read_text()
assert h(game/'web'/web['index'])==web['indexSHA']==j(land/'web-summary.json')['compiledMain']
assert h(game/'web'/web['css'])==web['cssSHA']
verify=run(game,'node','play.mjs','--verify')
assert verify=='OK 101 '+web['manifest']
result.update(launcher=app,source=web['source'],compiledMain=web['indexSHA'],css=web['cssSHA'],runtimeManifest=h(kit/'files.json'),verify=verify,baseRechecked=h(old),originalPlayerRechecked=h(oldplayer))
new=tmp/'replayed'
output=run(kit,sys.executable,'-B','rebuild.py',new)
assert 'Verified all 123 player files' in output and verify in output
assert inventory(new/game.name)==inventory(game)
assets=inventory(new/'public')
assert len(assets)==70 and all(h(game/'web'/n)==s for n,s in assets.items())
with zipfile.ZipFile(oldplayer)as z:
 assert all(hashlib.sha256(z.read(oldplayer.stem+'/web/'+n)).hexdigest()==s for n,s in assets.items())
assert j(new/'build.json')==web and j(new/'launcher.json')==app
assert j(new/'source.json')['rollbackVerified']and j(new/'source.json')['defaultOn']
result.update(rebuildStdout=output.splitlines(),unpackedPlayerIdentical=123,offlineInputs=5110,originalAssetsByteIdentical=len(assets),profileOrBrowserOpened=False,windowsHardware='NOT RUN',android='NOT RUN')
print(json.dumps(result,indent=1,ensure_ascii=False))
