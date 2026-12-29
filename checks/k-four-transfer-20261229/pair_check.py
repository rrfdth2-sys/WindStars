"""Check the two diffs in either order on exactly two local files, away from the full tree."""
import json,hashlib,sys,itertools,subprocess,tempfile,shutil
from pathlib import Path
if not __debug__:raise RuntimeError('assertions required')
cwd=Path(__file__).resolve().parent
src=Path(sys.argv[1]).resolve();work=Path(sys.argv[2]).resolve()
assert work.is_dir() and work!=src and src not in work.parents
read=lambda file:json.loads((cwd/file).read_bytes())
sha=lambda path:hashlib.sha256(path.read_bytes()).hexdigest()
t=read('crest-types.json');l=read('overlay.json')
names=['src/game.ts','src/style.css']
deltas=['crest.patch','coach-toast.patch']
hashes=[(t['original'],t['checked']),(l['beforeStyle'],l['afterStyle'])]
assert sha(cwd/deltas[0])==read('crest-inputs.json')['patch'] and sha(cwd/deltas[1])==l['patch']
digest=lambda d:[sha(d/n) for n in names]
assert digest(src)==[h[0] for h in hashes]
moves=[]
for fwd,back in itertools.product(itertools.permutations([0,1]),repeat=2):
 state=[0,0]
 with tempfile.TemporaryDirectory(dir=work) as f:
  p=Path(f);(p/'src').mkdir()
  for n in names:shutil.copyfile(src/n,p/n)
  legs=[]
  for idx in [*fwd,*back]:
   opts=['-R'] if state[idx] else []
   for guard in (['--check'],[]):subprocess.run(['git','apply',*opts,*guard,str(cwd/deltas[idx])],cwd=p,check=True)
   state[idx]^=1
   got=digest(p)
   assert got==[h[u] for h,u in zip(hashes,state)]
   assert sorted(v.relative_to(p).as_posix() for v in p.rglob('*') if v.is_file())==names
   legs.append(dict(patch=deltas[idx],reverse=bool(opts),after=got))
  assert state==[0,0] and digest(p)==digest(src)
  moves.append(legs)
assert digest(src)==[h[0] for h in hashes]
print(json.dumps(dict(files=names,unmodified=digest(src),checks=moves),ensure_ascii=False,indent=2))
