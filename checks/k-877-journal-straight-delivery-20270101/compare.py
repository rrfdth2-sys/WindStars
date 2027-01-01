"""Direct comparisons against the handed-off tree. Does not touch any save data or start a renderer."""
from packlib import *
import sys,subprocess,collections
if not __debug__:raise SystemExit('enable assertions')
here=Path(__file__).resolve().parent
merged,eco,land,replay,receiver,primary,check,prior,outer=map(lambda x:Path(x).resolve(),sys.argv[1:])
rec=load(here/'package.json')
receipt=load(here/'readback.json')
proof=load(replay/'reproduction.json')
assert proof['zipReproducible']and not proof['gameOpened']and proof['sourceRollback']
assert proof['rebuiltZipSHA']==rec['player']['sha256']and proof['rebuiltZipBytes']==rec['player']['bytes']
assert receipt['player']['allMembers']and receipt['developerDelta']['allMembers']
def paths(p,skip=False):
 result={}
 for f in p.rglob('*'):
  name=f.relative_to(p).as_posix()
  if skip and name.split('/')[0]=='node_modules':continue
  assert not f.is_symlink(),name
  if f.is_file():result[name]=f
 return result
def compare(a,b,count,skip=False):
 x,y=paths(a,skip),paths(b,skip)
 assert len(x)==len(y)==count and x.keys()==y.keys(),(a.name,len(x),b.name,len(y))
 total=0;d=hashlib.sha256()
 for n in sorted(x):
  p=x[n];q=y[n]
  assert not p.samefile(q)and p.read_bytes()==q.read_bytes(),n
  d.update(n.encode()+b'\0'+p.read_bytes()+b'\0');total+=p.stat().st_size
 return dict(files=count,bytes=total,tree=d.hexdigest(),differentInodes=True)
def visit(a,b):
 assert a.read_bytes()==b.read_bytes()and not a.samefile(b)
 return h(a)
origin=load(here/'upstream.json')
assert len(origin)==14 and len({q['path']for q in origin})==14
meta={}
base=replay/'terrain';joint=replay/'merged'
for tag,before,after,n in [('terrain',land,base,876),('journal',eco,replay/'journal',877),('merged',merged,joint,877)]:
 block=compare(before/'source/coach',after/'source/coach',n,True)
 assert block['tree']==load(before/'source.json')['source']
 assert (after/'source/coach/node_modules').resolve()==(base/'node_modules').resolve()
 assert not (after/'source/coach/node_modules').samefile(before/'source/coach/node_modules')
 info={key:visit(before/key,after/key)for key in ['source.json','build.json','files.json','launcher.json','production/manifest.json','production/observed.json','source/flags.json']}
 a=load(before/'production/proof.json');b=load(after/'production/proof.json')
 changed=sorted(k for k in set(a)|set(b)if a.get(k)!=b.get(k))
 assert set(changed)<={'elapsedS','maxBuildChildKiB'},changed
 bundles=compare(before/'production/web',after/'production/web',31)
 wrapper=compare(before/'production/runner',after/'production/runner',120)
 meta[tag]=dict(source=block,metadata=info,buildProofVariableFields=changed,compilerTree=bundles,runnerTree=wrapper)
assert meta['merged']['source']['tree']==SOURCE and meta['merged']['metadata']['files.json']==INDEX
libs=compare(land/'node_modules',base/'node_modules',3234)
assets=compare(land/'public',base/'public',70)
game=joint/GAME
player=compare(game,receiver/GAME,123)
assert hashes(directory(game))==hashes(directory(receiver/GAME))
index=load(merged/'files.json')
for name,v in index.items():
 assert visit(merged/GAME/name,game/name)==visit(merged/GAME/name,receiver/GAME/name)==v
assert h(game/'SHA256SUMS')==rec['player']['manifestSHA']
post=[]
for key in ['player','developerDelta']:
 a=primary/rec[key]['name'];b=check/a.name
 assert visit(a,b)==rec[key]['sha256']
 assert all(os.getxattr(a,k)==os.getxattr(b,k)for k in ['user.library-file-id','user.library-file-version'])
 post.append(h(b))
assert h(prior)==rec['priorKept']and h(outer)==TERRAIN_SHA
assert all((game/'web'/n).read_bytes()==p.read_bytes() for n,p in paths(base/'public').items())
assert all((merged/GAME/'web'/n).read_bytes()==p.read_bytes() for n,p in paths(land/'public').items())
for d in [merged/GAME,game,receiver/GAME]:
 assert subprocess.check_output(['node','play.mjs','--verify'],cwd=d,text=True).strip()=='OK 101 '+WEB
assert (receiver/DELTA/'PLAYER-SHA256SUMS').read_bytes()==(game/'SHA256SUMS').read_bytes()
assert (receiver/DELTA/'START.zh-CN.txt').read_bytes()==(game/'README.zh-CN.txt').read_bytes()
print(text(dict(inputsFromGit=len(origin),builds=meta,lockedDependencies=libs,unchangedOriginalResources=assets,
 directRuntimeVsRebuild=len(index),verifiedAllPlayerFiles=player,verifyEntries=101,verifyCount=3,
 savedArchiveRechecks=post,oldPlayerSHA=h(prior),oldRecoverySHA=h(outer),unmodifiedOldInputs=True,source=SOURCE,web=WEB,
 physicalDevice=False,browserOpened=False,gameProfileOpened=False,APK=False)).decode(),end='')
