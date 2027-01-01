"""Validate the real desktop launcher on a new, disposable extraction only. No rendering."""
from pathlib import Path
from zipfile import ZipFile
import os,sys,hashlib,subprocess,json
if not __debug__: raise SystemExit('enable assertions')
os.umask(0o077)
here=Path(__file__).resolve().parent
archive,test_dir=[Path(p).resolve() for p in sys.argv[1:]]
report=json.loads((here/'package.json').read_bytes())['player']
build=json.loads((here/'build.json').read_bytes())
app_info=json.loads((here/'launcher.json').read_bytes())
assert hashlib.sha256(archive.read_bytes()).hexdigest()==report['sha256']
assert archive.name==report['name'] and not test_dir.exists()
test_dir.mkdir(mode=0o700)
with ZipFile(archive)as z:
 assert len(z.namelist())==123
 assert all(n.startswith(archive.stem+'/') and '..' not in n.split('/') for n in z.namelist())
 z.extractall(test_dir)
app=test_dir/archive.stem
home=test_dir/'lab';home.mkdir()
env={'HOME':str(home),'PATH':os.environ['PATH'],'LANG':'C.UTF-8','TMPDIR':str(home)}
def run(*args):
 return subprocess.run(['node',*args],cwd=app,env=env,capture_output=True,text=True,timeout=30)
def verify():
 r=run('play.mjs','--verify')
 assert r.returncode==0 and r.stdout.strip()=='OK 101 '+app_info['web'],r.stderr[:120]
 assert not list(home.iterdir())
verify()
results={}
for path,needle in [('web/'+build['css'],'游戏文件不完整'),('web/'+build['index'],'游戏文件不完整'),('runtime/index.js','本地浏览器启动组件校验失败'),('Play-High.cmd','请完整解压本版 Play-High.cmd'),('desktop-save.mjs','请完整解压本版 desktop-save.mjs'),('play.mjs','启动器校验失败')]:
 p=app/path;assert p.resolve().is_relative_to(app) and p.is_file() and not p.is_symlink()
 old=p.read_bytes()
 try:
  p.write_bytes(old+b'\n')
  r=run('play.mjs','--verify')
  assert r.returncode==1 and needle in r.stderr and not list(home.iterdir()),(path,r.returncode,r.stderr[:120])
  results[path]=needle
 finally:p.write_bytes(old)
verify()
assert sys.platform=='linux'
tmp=home/'.local/share/WindStars'/app_info['profile']
tmp.mkdir(parents=True)
blank=test_dir/'empty';blank.mkdir()
(tmp/'Profile').symlink_to(blank,target_is_directory=True)
code="""import {openWorld} from './play.mjs';try{await openWorld({test:{directory:process.argv[1],browser:'/no-browser-in-this-check'}});process.exitCode=2}catch(e){if(!e.message.includes('请勿链接或复用旧版本目录'))throw e;console.log('refused')}"""
r=run('--input-type=module','-e',code,str(tmp))
assert r.returncode==0 and r.stdout.strip()=='refused' and not list(blank.iterdir()),r.stderr[:120]
with ZipFile(archive)as z:
 for k in z.namelist():assert (test_dir/k).read_bytes()==z.read(k)
print(json.dumps(dict(beforeAndAfter=True,web=app_info['web'],noProfileOnVerify=True,modifiedCopiesRefused=results,refusedLinkedTestProfile=True,emptyTargetUnchanged=True,browserLaunched=False,windows='NOT RUN'),ensure_ascii=False,indent=1))
