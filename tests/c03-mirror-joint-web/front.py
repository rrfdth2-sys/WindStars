"""A display-only forward turn on top of 5655991. Keep the existing lateral and backward behavior."""
from pathlib import Path
import os, sys, json, difflib, subprocess
if not __debug__:raise RuntimeError("assertions required")
os.umask(0o077)
T=Path(__file__).resolve().parent
P=T.parents[1]
sys.path.insert(0,str(T.parent/'c03-mirror-nudge'))
from replay import sha,sub,tree,digest
joint,out=(Path(v).resolve() for v in sys.argv[1:3])
meta=json.loads((P/'checks/c03-mirror-joint-20261230/lineage.json').read_bytes())
before=tree(joint/'coach')
assert digest(before)==meta['source']=='8354f1e8f747af016adcd8c65d4dffc983b5fa04811f6dc31db964d99054a2d8'
src,pin='src/main.ts','tools/m04-69.mjs'
a=before[src].decode()
a=sub(a,'else if(released?.kind==="dodge" && Math.abs(released.x)>Math.abs(released.y) && game.motion.age===0 &&',
        'else if(released?.kind==="dodge" && game.motion.age===0 &&')
a=sub(a,'      dodgeTurn=clamp(Math.atan2(sin(a),cos(a)),-Math.PI/2,Math.PI/2);',
'''      // After a crosswise strike, camera-forward can still be sideways to the actor.
      const across=sin(a),along=cos(a);
      if(Math.abs(released.x)>Math.abs(released.y) ||
         (released.y>Math.abs(released.x) && Math.abs(across)>Math.abs(along)))
        dodgeTurn=clamp(Math.atan2(across,along),-Math.PI/2,Math.PI/2);''')
after=before.copy()
after[src]=a.encode()
after[pin]=sub(before[pin].decode(),sha(before[src]),sha(after[src])).encode()
def pins(d):
    f=json.loads(d[pin].split(b'const proof=')[1].split(b'\nfunction attachRidge')[0])['files']
    assert len(f)==87 and len(d)==861 and all(sha(d[k])==v for k,v in f.items())
    return f
old=pins(before)
assert [k for k,h in pins(after).items() if h!=old[k]]==[src]
assert [k for k in sorted(after) if before[k]!=after[k]]==[src,pin]
out.mkdir()
root=out/'coach'
# The two editable files are private copies. The other inputs are shared, read-only inputs.
for k,v in before.items():
    f=root/k
    f.parent.mkdir(exist_ok=True,parents=True)
    if k in (src,pin): f.write_bytes(v)
    else: os.link(joint/'coach'/k,f)
(root/'node_modules').symlink_to(joint/'coach/node_modules',target_is_directory=True)
(out/'flags.json').write_bytes((joint/'flags.json').read_bytes())
patch=out/'front.patch'
patch.write_text(''.join(''.join(difflib.unified_diff(before[k].decode().splitlines(True),after[k].decode().splitlines(True),
                 fromfile='a/'+k,tofile='b/'+k,n=2))for k in (src,pin)))
if len(sys.argv)>3:assert patch.read_bytes()==Path(sys.argv[3]).read_bytes()
def apply(*args,ok=True):
    r=subprocess.run(['git','apply','--no-index','--whitespace=error',*args,patch],cwd=root,capture_output=True)
    assert (r.returncode==0)==ok,r.stderr[:180]
    if not ok:assert b'patch does not apply' in r.stderr
apply('--check')
apply()
assert tree(root)==after
apply('--check',ok=False)
apply('--reverse')
assert tree(root)==before==tree(joint/'coach')
apply()
subprocess.run(['node','--v8-pool-size=1','node_modules/typescript/bin/tsc','--noEmit','--pretty','false'],cwd=root,check=True)
assert tree(root)==after and tree(joint/'coach')==before
report=dict(parent=digest(before),source=digest(after),game=sha(before['src/game.ts']),patch=sha(patch.read_bytes()),
    files=len(before),pins=87,changed={k:[sha(before[k]),sha(after[k])] for k in (src,pin)},
    restored=digest(before),duplicateRejected=True,typecheck=True)
(out/'turn.json').write_text(json.dumps(report,indent=2)+'\n')
print('display candidate',report['source'],report['patch'])
