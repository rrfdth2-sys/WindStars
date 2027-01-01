"""Rebuild the private integrated player with locked compiler input and no previous launcher."""
from pathlib import Path
import hashlib,json,shutil,os,subprocess,sys
if not __debug__:raise SystemExit('enable assertions')
os.umask(0o077)
here=Path(__file__).resolve().parent
out=Path(sys.argv[1]).resolve()
assert not out.exists()and out.parent.exists()and not out.is_relative_to(here)
def h(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def j(p):return json.loads(p.read_bytes())
def inventory(p):
 return {k.relative_to(p).as_posix():k for k in sorted(p.rglob('*'))if k.is_file()}
def tree(src):
 d=inventory(src);assert len(d)==876
 g=hashlib.sha256()
 for k,b in sorted(d.items()):g.update(k.encode()+b'\0'+b.read_bytes()+b'\0')
 return g.hexdigest()
def run(*cmd,cwd):
 return subprocess.check_output(cmd,cwd=cwd,text=True,env={'PATH':os.environ['PATH'],'LANG':'C.UTF-8','HOME':str(out),'TMPDIR':str(out),'GIT_CONFIG_NOSYSTEM':'1','PYTHONDONTWRITEBYTECODE':'1'}).strip()
def check():
 d=inventory(here)
 assert all(p.is_file()and not p.is_symlink() and p.resolve().is_relative_to(here)for p in d.values())
 files={k:v for k,v in d.items()if k!='SHA256SUMS'}
 assert (here/'SHA256SUMS').read_text()==''.join(h(v)+'  '+k+'\n'for k,v in sorted(files.items()))
check()
assert run('node','-v',cwd=here)=='v24.24.0'
kit=here/'kit';expected=j(here/'build.json');source=j(here/'source.json')
assert h(kit/'tools/build128.py')==source['inputs']['builder']
assert tree(here/'candidate/coach')==expected['source']==source['source']=='0d63fb280655f4cac9121263348ceba125bb8c8e6b4596a9f05242f5ed1a525a'
assert h(here/'candidate/flags.json')==source['originalFlags']
assert len(inventory(kit/'node_modules'))==3234
out.mkdir(mode=0o700)
work=out/'source';src=work/'coach'
shutil.copytree(here/'candidate',work)
def apply(k,reverse=False):
 key=here/'delta'/k;assert h(key)==source['patches'][k]
 args=['git','apply','--no-index','--whitespace=error']+(['--reverse']if reverse else [])
 run(*args,'--check',key,cwd=src);run(*args,key,cwd=src)
for k,key in [('drive-pin.patch','qaBeforeSourcePin'),('p1-driving.patch','saveOnly'),('preview.patch','base')]:
 apply(k,True);assert tree(src)==source[key]
for k in ('preview.patch','p1-driving.patch','drive-pin.patch'):apply(k)
assert tree(src)==expected['source']
libs=out/'node_modules';shutil.copytree(kit/'node_modules',libs)
for path in j(here/'executables.json'):
 p=libs/path
 assert p.resolve().is_relative_to(libs)and p.is_file()
 p.chmod(0o700)
(src/'node_modules').symlink_to(libs,target_is_directory=True)
public=out/'public'
for k,v in inventory(kit/'webA/runner/web').items():
 if k.startswith('assets/')or k=='index.html':continue
 t=public/k;t.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(v,t)
assert len(inventory(public))==70
built=out/'production'
run(sys.executable,'-B',kit/'tools/build128.py',kit/'Four',work,kit/'inputs',public,kit/'ref',kit/'webA/runner',built,cwd=out)
q=j(built/'proof.json')
for k in ['source','sourceFiles','manifest','pins','effective','storage','rejected','entries','identicalAssets','typecheck','runtime','flagsAdded']:assert q[k]==expected[k],k
assert h(built/'observed.json')==expected['observer']
assert (built/'manifest.json').read_bytes()==(here/'manifest.json').read_bytes()
game=out/'WindStars-DryBank-Complete-P1-20270101'
shutil.copytree(here/'launcher',game)
for k in ('web','runtime'):shutil.copytree(built/'runner'/k,game/k)
assert run('node','play.mjs','--verify',cwd=game)=='OK 101 '+expected['manifest']
assert len(inventory(game))==123
assert (game/'SHA256SUMS').read_text()==''.join(h(p)+'  '+k+'\n'for k,p in sorted(inventory(game).items())if k!='SHA256SUMS')
check()
print(json.dumps(dict(offline=True,privateInputsUnchanged=True,source=q['source'],web=q['manifest'],files=123,art=70,pins=q['pins'],effective=q['effective'],typecheck=q['typecheck'],storage=q['storage'],rejected=q['rejected'],independentRestore=True,rollback=True)))
