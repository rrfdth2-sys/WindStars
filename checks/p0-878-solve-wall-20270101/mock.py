"""Run the pinned W02 launch double on the emitted W02S launcher, with original 878 directory read-only."""
import hashlib,sys,os,subprocess
from pathlib import Path
if not __debug__:raise RuntimeError('enable assertions')
old,side,root,work=map(lambda x:Path(x).resolve(),sys.argv[1:])
script=(old/'mock-boot.mjs').read_bytes()
assert hashlib.sha256(script).hexdigest()=='48b57d9731fa3d635472fbbcf6e510c7f72573f2f69cff865a2254b592f34ffa'
s=script.decode().replace('const {inventory,root,entry,play}=','process.argv=[process.execPath,"mock.mjs","--verify",argv[2]]\nconst {inventory,root,entry,play}=')
s=s.replace('html.includes(pins.traceEntry)&&!html.includes(pins.sourceEntry)','html.includes(pins.traceEntry)&&!html.includes("__ws878")')
s=s.replace('Unchanged W02 Node','W02S Node')
home=work/'cold-home'
home.mkdir(mode=0o700,parents=True)
path=work/'mock.mjs'
with path.open('x')as f:f.write(s)
subprocess.run(['node',str(path),str(side),str(home),str(root)],env=dict(PATH=os.environ['PATH'],LANG='C.UTF-8',HOME=str(home),TMPDIR=str(home)),stdout=sys.stderr,check=True,timeout=30)
print((home/'mock.json').read_text(),end='')
