"""Make an isolated runtime copy for the component and CPU tests. Not a production build."""
from pathlib import Path
import sys,os,shutil,subprocess,hashlib,json
from verify import BASE,CANDIDATE
assert __debug__
here=Path(__file__).resolve().parent
def tree(root):
 h=hashlib.sha256()
 fs=[f for t in root.iterdir() if t.name!='node_modules' for f in ([t] if t.is_file() else t.rglob('*')) if f.is_file()]
 for f in sorted(fs,key=lambda f:f.relative_to(root).as_posix()):
  assert not f.is_symlink()
  h.update(f.relative_to(root).as_posix().encode()+b'\0'+f.read_bytes()+b'\0')
 return h.hexdigest()
def prepare(base,tmp):
 assert not tmp.exists() and not tmp.is_relative_to(base) and not tmp.is_relative_to(here)
 meta=json.loads((base/'result.json').read_bytes())
 assert tree(base/'coach')==meta['source']==BASE
 assert subprocess.check_output(['node','-v']).strip()==b'v24.24.0'
 for k,v in meta['versions'].items():assert json.loads((base/'coach/node_modules'/k/'package.json').read_bytes())['version']==v
 tmp.mkdir(mode=0o700)
 code=tmp/'coach'
 shutil.copytree(base/'coach',code,symlinks=True)
 patch=(here/'candidate.patch').read_bytes()
 for extra in [['--check'],[]]:
  subprocess.run(['git','apply','--no-index','--whitespace=error-all',*extra,'-'],input=patch,cwd=code,check=True)
 assert tree(code)==CANDIDATE and tree(base/'coach')==BASE
 # Minimal SSR inputs only. Independent production proof comes from production.py.
 key='VITE_WS_PRIVATE_P0_RETURN_123'
 flags=meta['observed']['effective']
 assert key not in flags
 flags[key]='1'
 (tmp/'result.json').write_text(json.dumps({'source':CANDIDATE,'observed':{'effective':flags}}))
 subprocess.run(['nice','-n','19','node','node_modules/typescript/bin/tsc','--noEmit','--pretty','false'],cwd=code,env={'PATH':os.environ['PATH'],'HOME':str(tmp),'LANG':'C.UTF-8'},check=True)
 assert tree(code)==CANDIDATE and tree(base/'coach')==BASE
 print(CANDIDATE)
if __name__=='__main__':prepare(*[Path(k).resolve() for k in sys.argv[1:3]])
