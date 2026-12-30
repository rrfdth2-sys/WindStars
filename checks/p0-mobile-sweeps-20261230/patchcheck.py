"""Validate the isolated source-only patch in a scratch directory, then restore it."""
import hashlib,json,subprocess,sys,tempfile
from pathlib import Path
from partial import trial
assert __debug__
root=Path(sys.argv[1]).resolve()
here=Path(__file__).resolve().parent
file=here/'partial.patch'
after,_=trial(root)
before={k:(root/k).read_text() for k in after}
pins={k:hashlib.sha256(v.encode()).hexdigest() for k,v in before.items()}
assert subprocess.check_output([sys.executable,'-B',here/'partial.py',root])==file.read_bytes()
with tempfile.TemporaryDirectory() as dest:
 tmp=Path(dest)
 for f,data in before.items():
  (tmp/f).parent.mkdir(parents=True,exist_ok=True)
  (tmp/f).write_text(data)
 def apply(*args):
  return subprocess.run(['git','apply','--no-index',*args,file],cwd=tmp,stderr=subprocess.PIPE).returncode
 assert apply('--check')==apply()==0
 assert apply('--check')!=0
 assert {p.relative_to(tmp).as_posix():p.read_text() for p in tmp.rglob('*')if p.is_file()}==after
 assert apply('--check','--reverse')==apply('--reverse')==0
 assert {p.relative_to(tmp).as_posix():p.read_text() for p in tmp.rglob('*')if p.is_file()}==before
assert all((root/k).read_text()==v for k,v in before.items())
print(json.dumps(dict(original=pins,candidate={p:hashlib.sha256(s.encode()).hexdigest()for p,s in after.items()},
 diff=hashlib.sha256(file.read_bytes()).hexdigest(),applyExact=True,duplicateRejected=True,reverseExact=True),indent=1))
