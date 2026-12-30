"""Exercise the documented commands on an isolated tree. Only three writable donor files are copied."""
import hashlib,json,os,sys,subprocess
from pathlib import Path
if not __debug__:raise RuntimeError('assertions required')
os.umask(0o077)
here=Path(__file__).resolve().parent
stock,prior,target=map(lambda k:Path(k).resolve(),sys.argv[1:])
assert not target.exists() and not any(target.is_relative_to(k) for k in (stock,prior,here))
patch=here/'journals.patch'
assert hashlib.sha256(patch.read_bytes()).hexdigest()=='4afb206555ff192539e406b44df3dee19e3807a0c8db4194d4d1deec2ab14cce'
files=json.loads((here/'compose.json').read_bytes())['outputs']
def guard(path,kind='stock',ok=True):
 r=subprocess.run([sys.executable,'-B',here/'preflight.py',kind,path],text=True,capture_output=True)
 if ok:
  assert r.returncode==0,r.stderr[:180]
  return r.stdout.strip()
 assert r.returncode and 'Wrong tree' in r.stderr
 return r.stderr.split('got ')[-1].strip()
clean=guard(stock)
old=guard(prior,ok=False)
assert 'ec905e4bd494b73227e3715ccc31a2b69407de22d7adc099795fbf03ed393bd8' in old
target.mkdir(parents=True)
writable=[]
for f in stock.rglob('*'):
 k=f.relative_to(stock)
 if not f.is_file() or {'node_modules','.git'}.intersection(k.parts):continue
 dest=target/k
 dest.parent.mkdir(parents=True,exist_ok=True)
 if k.as_posix() in files:
  dest.write_bytes(f.read_bytes());writable.append(k.as_posix())
 else:os.link(f,dest)
assert len(writable)==3
def apply(*args,ok=True):
 r=subprocess.run(['git','apply','--no-index','--whitespace=error',*args,patch],cwd=target,capture_output=True)
 assert (r.returncode==0)==ok,r.stderr[:160]
 return r.returncode
trail=[guard(target)]
apply()
trail.append(guard(target,'candidate'))
code=apply('--check',ok=False)
apply('-R')
trail.append(guard(target))
assert trail[0]==trail[-1]==clean==guard(stock)
assert old==guard(prior,ok=False)
print(json.dumps(dict(steps=trail,stockUntouched=True,disallowedFourSite=old,duplicateDryRunExit=code,
  changedExisting=sorted(writable),directApplyExit=0,directReverseExit=0),indent=1))
