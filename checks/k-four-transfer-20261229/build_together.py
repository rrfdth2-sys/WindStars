"""Build a new local test entry for the two narrowly scoped changes, preserving all original guards."""
from pathlib import Path
import hashlib,json,itertools,shutil,subprocess,os,runpy,sys
if not __debug__:raise RuntimeError("assertions required")
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
here=Path(__file__).resolve().parent
base,inputs,public,reference,boot,observer,build,out=map(lambda x:Path(x).resolve(),sys.argv[1:])
assert sha(build)=='6e7d609d5973b0c2f2be51ea4a70f2582a4aaf4d53795c57ae3696d3276de224'
assert sha(observer)=='1a320b76c2e28127291b2d54c781a04264b173f20fee19446d3a8c51f1907543'
tools=runpy.run_path(str(build))
inventory,digest,read,manifest=map(tools.get,('inventory','digest','read','manifest'))
expected=read(observer)
assert len(expected['effective'])==57 and expected['flags']==read(base/'flags.json')
src=base/'coach'
initial=inventory(src)
assert len(initial)==857 and digest(initial)==tools['FOUR']
assert not out.exists() and out.parent.is_dir() and not any(x==out or x in out.parents for x in [src,boot,public])
pair=read(here/'pair.json')
assert pair['files']==['src/game.ts','src/style.css']
names=pair['files']+['tools/m04-69.mjs']
orig=pair['unmodified']+['4cba592dfb6ba14e076c2403d1e59ba3df5ef3128e945e6b1c6a140aab3eea13']
new=pair['checks'][0][1]['after']+['e2771aac68efc30d3512ede29fadb974759498836c188f3ac01fc389d37bdcf4']
assert [sha(src/n) for n in names]==orig
assert new[:2]==['7993754669f1a275eccccd4e6cfab22541daa711879897129121539d53218c31','b0d16b726d6807d8ac44f7474782fb2dde2c618a82bf9fe1f5f90a3bc00d5408']
def pins(folder):
 source=(folder/names[2]).read_text()
 return json.loads(source.split('const proof=')[1].split('\nfunction attachRidge')[0])['files']
def verified(folder,active):
 assert [sha(folder/x) for x in names]==[new[i] if active[i%2] else orig[i] for i in range(3)]
 p=pins(folder)
 assert p==pins(src)|{'src/game.ts':sha(folder/names[0])} and len(p)==83
 assert all(sha(folder/n)==h for n,h in p.items())
 return [int(v) for v in active]
verified(src,[False,False])
game=out/'source';lane=game/'coach';lane.mkdir(mode=0o700,parents=True)
# Never modify a shared inode. Only the three touched files have writable copies.
for n in initial:
 q=lane/n;q.parent.mkdir(exist_ok=True,parents=True)
 assert not (src/n).is_symlink()
 if n in names:shutil.copyfile(src/n,q)
 else:os.link(src/n,q)
mods=lane/'node_modules';mods.mkdir()
for p in (src/'node_modules').iterdir():
 if not p.name.startswith('.'):(mods/p.name).symlink_to(p.resolve(),target_is_directory=p.is_dir())
shutil.copyfile(base/'flags.json',game/'flags.json')
patches=[['crest.patch','crest-pin.patch'],['coach-toast.patch']]
def apply(group,reverse=False):
 for flags in (['--check'],[]):
  a=['git','apply',*flags,*(['-R'] if reverse else []),*[str(here/k)for k in patches[group]]]
  subprocess.run(a,cwd=lane,check=True)
states=[]
for order,undo in itertools.product(itertools.permutations([0,1]),repeat=2):
 enabled=[False,False];observed=[]
 for x in (*order,*undo):
  apply(x,enabled[x]);enabled[x]=not enabled[x];observed.append(verified(lane,enabled))
 assert inventory(lane)==initial
 states.append(observed)
for i in (0,1):apply(i)
verified(lane,[True,True])
dest=out/'build'
tools['build'](base,game,inputs,public,reference,boot,dest)
proof=read(dest/'proof.json')
assert proof['sourceDelta']==sorted(names) and not proof['flagsAdded']
assert read(dest/'observed.json')==expected
assert inventory(src)==initial and digest(inventory(lane))==proof['source']
assert manifest(inventory(boot/'web'))==tools['MANIFEST']
runner=dest/'runner'
assert proof['manifest']==manifest(inventory(runner/'web'))
target=read(here/'overlay.json')['diff'][0][1]['sha256']
assert [sha(p) for p in sorted((runner/'web/assets').glob('*.css'))]==[target]
for k in ['elapsedS','maxBuildChildKiB']:proof.pop(k)
proof.update(original=tools['FOUR'],originalWeb=tools['MANIFEST'],before=dict(zip(names,orig)),after=dict(zip(names,new)),
  diffs={f:sha(here/f)for group in patches for f in group},observer=sha(observer),builder=sha(build),replay=sha(Path(__file__)),
  reversedStates=states,allPinsRechecked=True,flagsExactlyEqual=True,separate=True,notSameBuildEndToEnd=True)
tools['save'](out/'together.json',proof)
print('joint compile and exact rollback verified',proof['manifest'])
