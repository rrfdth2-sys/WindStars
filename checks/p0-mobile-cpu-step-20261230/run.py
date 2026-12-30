"""Raw inputs stay in a fresh isolated directory. The runner only uses the checked loader and process guards."""
from pathlib import Path
import sys,hashlib,os
assert __debug__ and len(sys.argv)==5
os.umask(0o077)
stage=Path(__file__).resolve().parent
base=(stage.parent/'p0-mobile-fixed-20261230'/'run.py').read_bytes()
assert hashlib.sha256(base).hexdigest()=='302bad7a7d750bba6bcf879f0a98887de9bba68876b014130a5a407ba2b0dda3'
loader=base.decode()
mode=sys.argv[4]
assert mode in ('profile','A','B')
sys.argv[4]='A'
exec(compile(loader.split("s=once(s,'    const beforeArm")[0],"pinned-setup","exec"))
which=mode
if which=='profile':
 s=s[:s.index('const run=async')]+(stage/'sampler.mjs.in').read_text()
else:
 from comparison import prepare
 s=prepare(s,root,which)
exec(compile('out.mkdir()'+loader.split('out.mkdir()')[1],"pinned-launch","exec"))
