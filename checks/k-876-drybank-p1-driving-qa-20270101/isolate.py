"""Build fresh test-only directories, borrowing immutable files by link. All mutations are new private files."""
from pathlib import Path
import hashlib,json,subprocess,sys,os,shutil
if not __debug__:raise SystemExit('enable assertions')
os.umask(0o077)
here=Path(__file__).resolve().parent
info=json.loads((here/'build.json').read_bytes())
base,bundle,lab=map(lambda n:Path(n).resolve(),sys.argv[1:])
assert not lab.exists()and not lab.is_relative_to(base)
addon='P1-Driving-QA'
def sha(b):return hashlib.sha256(b).hexdigest()
def digest(p):return sha(p.read_bytes())
def inv(root):
 seq={p.relative_to(root).as_posix():digest(p)for p in sorted(root.rglob('*'))if p.is_file()and not p.is_symlink()}
 return seq
orig=inv(base)
assert len(orig)==124 and all(orig[k]==v for k,v in info['guarded'].items())
items={k:a['sha256']for k,a in info['added'].items()}
assert inv(bundle)==items and bundle.name==addon
assert (bundle/'Play-Driving-QA.cmd').read_bytes().splitlines()[3]==b'node driving.mjs --high'
lab.mkdir(parents=True)
testHome=lab/'empty-home';testHome.mkdir()
env={'HOME':str(testHome),'PATH':os.environ['PATH'],'LANG':'C.UTF-8','TMPDIR':str(lab),'NODE_ENV':'production'}
def launch(root,rel,ok=None,why=None,high=False):
 r=subprocess.run(['node',str(root/rel),'--high'if high else'--verify'],cwd=root,env=env,stdout=subprocess.PIPE,stderr=subprocess.PIPE,timeout=25)
 text=(r.stdout+r.stderr).decode()
 if ok:assert r.returncode==0 and text.strip()=='OK 101 '+ok,(rel,text[:180])
 else:assert r.returncode!=0 and 'OK 101'not in text and why in text and '正在加载' not in text,(rel,why,text[:350])
 assert not list(testHome.iterdir())
 return r.returncode
def case(name,omit=(),over=None,rename=addon,more=None,reason=None,high=False):
 d=lab/name;d.mkdir()
 p=Path(rename)
 material={k:base/k for k in orig}
 material.update({(p/k).as_posix():bundle/k for k in items})
 for n,src in material.items():
  if n in omit:continue
  x=d/n;x.parent.mkdir(parents=True,exist_ok=True)
  if over and n in over:
   with x.open('xb')as f:f.write(over[n])
  elif n in orig:os.link(src,x)
  else:shutil.copyfile(src,x)
 if more:
  q=d/more;q.parent.mkdir(exist_ok=True,parents=True)
  with q.open('xb')as f:f.write(b'extra')
 cmd=(p/'driving.mjs').as_posix()
 if reason:
  records.append(dict(case=name,mode='high'if high else'verify',exit=launch(d,cmd,why=reason,high=high),rejected=True,profileCreated=False))
  return
 assert inv(d)=={**orig,**{addon+'/'+k:v for k,v in items.items()}}
 for n,h in [('play.mjs',info['stockWeb']),('desktop.mjs',info['p1']),(cmd,info['web']),(cmd,info['web'])]:launch(d,n,ok=h)
 (d/addon).rename(lab/'detached')
 assert inv(d)==orig
 for n,h in [('play.mjs',info['stockWeb']),('desktop.mjs',info['p1'])]:launch(d,n,ok=h)
 (lab/'detached').rename(d/addon);launch(d,cmd,ok=info['web'])
 return d
records=[]
good=case('原世界 + P1')
css='web/'+info['css']
prefix=addon+'/'
newcss=(bundle/'p1-driving.css').read_bytes()
case('dry-only',omit=list(info['guarded'])[:4],reason='ENOENT')
case('wrong-p1-launcher',over={'desktop.mjs':(base/'play.mjs').read_bytes()},reason='需要原 DryBank')
case('bad-p1-shell',over={'Play-Desktop.cmd':b''},reason='需要原 DryBank')
case('bad-p1-save',over={'desktop-save.mjs':b''},reason='需要原 DryBank')
case('bad-p1-data',over={'desktop-update.json':b'[]'},reason='需要原 DryBank')
case('bad-stock-launcher',over={'play.mjs':b''},reason='需要原 DryBank')
case('bad-stock-cmd',over={'Play-High.cmd':b''},reason='需要原 DryBank')
case('wrong-game',over={'web/index.html':b''},reason='游戏文件不完整')
case('altered-runtime',over={'runtime/index.js':b''},reason='本地浏览器启动组件校验失败')
case('already-applied',over={css:(base/css).read_bytes()+b'\n'+newcss},reason='游戏文件不完整',high=True)
case('missing-css',omit=[prefix+'p1-driving.css'],reason='增量文件缺失')
case('truncated-css',over={prefix+'p1-driving.css':newcss[:-1]},reason='驾驶样式缺失',high=True)
case('duplicate-css',over={prefix+'p1-driving.css':newcss+newcss},reason='驾驶样式缺失')
case('nested',more=prefix+addon+'/p1-driving.css',reason='增量文件缺失')
case('renamed',rename=addon+' (2)',reason='请只放置')
case('changed-qa-cmd',over={prefix+'Play-Driving-QA.cmd':b''},reason='驾驶 QA 入口不匹配')
case('changed-qa-launcher',over={prefix+'driving.mjs':(bundle/'driving.mjs').read_bytes()+b'\n'},reason='驾驶 QA 启动器校验失败')
assert len(records)==17 and inv(base)==orig and inv(bundle)==items and not list(testHome.iterdir())
print(json.dumps(dict(verifiedOnceAndAgain=True,cmd='node driving.mjs --high',rootFiles=len(orig),added=len(items),rollbackRestored=len(orig),reapplyClean=True,allOriginalsUnchanged=True,noProfileAccessInVerify=True,rejected=records),ensure_ascii=False,indent=1))
