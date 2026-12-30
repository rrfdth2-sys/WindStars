"""Source-only experiment. Never installs or writes into the source directory."""
from pathlib import Path
import difflib,hashlib,sys
here=Path(__file__).resolve().parent
flag='VITE_WS_PRIVATE_P0_SWEEP_VECTORS'
dock='src/world/dock-sweep.ts'
sealed='src/world/sealed-cells.ts'
def change(s,a,b):
 assert s.count(a)==1,a
 return s.replace(a,b)
def trial(root,edit=change):
 c=(root/sealed).read_text();d=(root/dock).read_text()
 assert hashlib.sha256(c.encode()).hexdigest()=='95dcb6f92f88a86e00f3708e7f5439bb0253c1d11c46de6f819c2f8cb73987c5'
 assert hashlib.sha256(d.encode()).hexdigest()=='95544fe480c8653e984704e6847b9cb9256aa06a6223078a5347bac07d530456'
 d=edit(d,'let steel:WeakSet<R.RigidBody>|undefined;', (here/'readers.inc').read_text()+'let steel:WeakSet<R.RigidBody>|undefined;')
 d=edit(d,'speed:number,dt:number)=>void)=>{','speed:number,dt:number)=>void,\n    velocity?:(b:R.RigidBody)=>SweepPoint)=>{')
 d=edit(d,'const v=b.linvel(),speed=', 'const v=velocity?velocity(b):b.linvel(),speed=')
 c=edit(c,'import {dockSweep}', 'import {dockSweep,sweepReaders}')
 c=edit(c,'    w.forEachRigidBody(b => {','''    // Invocation-local storage. The owner consumes numeric coordinates
    // synchronously. Nested step entry always gets its own three points.
    const reads=sweepReaders(w);
    w.forEachRigidBody(b => {''')
 c=edit(c,'reuse?.(b,bound,dt,regions,guard?.observe)', 'reuse?.(b,bound,dt,regions,guard?.observe,reads?.velocity)')
 c=edit(c,'const p=b.translation(), n=b.nextTranslation(), v=b.linvel();','''const p=reads?reads.position(b):b.translation(), n=reads?reads.target(b):b.nextTranslation(),
            v=reads?reads.velocity(b):b.linvel();''')
 return {dock:d,sealed:c},flag
if __name__=='__main__':
 root=Path(sys.argv[1]);data,_=trial(root)
 if len(sys.argv)>2:
  import json
  print(json.dumps(data))
 else:
  for k,b in data.items():sys.stdout.writelines(difflib.unified_diff((root/k).read_text().splitlines(True),b.splitlines(True),'a/'+k,'b/'+k))
