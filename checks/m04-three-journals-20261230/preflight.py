"""Read-only source digest and dry run on an isolated diagnostic source tree."""
from pathlib import Path
import hashlib,json,sys,subprocess
if not __debug__: raise RuntimeError('assertions required')
if len(sys.argv)!=3 or sys.argv[1] not in ('stock','candidate'):
 raise SystemExit('preflight.py stock|candidate PRIVATE_SOURCE_ROOT')
kind=sys.argv[1]
root=Path(sys.argv[2]).resolve()
here=Path(__file__).resolve().parent
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
patch=here/'journals.patch'
assert sha(patch)=='4afb206555ff192539e406b44df3dee19e3807a0c8db4194d4d1deec2ab14cce'
assert sha(here/'compose.json')=='9b7506cffd4787ff1067a0ef8039332855a346bf65f490c8fdaa13f2afa4a68d'
m=json.loads((here/'compose.json').read_bytes())
def tree():
 h=hashlib.sha256()
 files={p.relative_to(root).as_posix():p for p in root.rglob('*') if not {'node_modules','.git'}.intersection(p.relative_to(root).parts) and p.is_file()}
 for k,f in sorted(files.items()):h.update(k.encode()+b'\0'+f.read_bytes()+b'\0')
 return len(files),h.hexdigest()
first=tree()
if first!=(861 if kind=='stock'else 870,m[kind]):
 raise SystemExit('Wrong tree or extra files. No changes. Expected '+kind+' '+m[kind]+', got '+str(first))
for key,expected in m['outputs'].items():
 target=root/key
 assert not target.is_symlink() and target.resolve().is_relative_to(root)
 if kind=='candidate':assert sha(target)==expected
reverse=['-R']if kind=='candidate'else []
subprocess.run(['git','apply','--no-index','--whitespace=error','--check',*reverse,patch],cwd=root,check=True)
assert tree()==first
print(kind,first[0],first[1],'dry-run OK',('reverse' if reverse else 'apply'))
