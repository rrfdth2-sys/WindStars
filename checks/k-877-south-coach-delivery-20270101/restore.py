"""Recover the 877 baseline from its two retained private inputs, then build the walking candidate offline."""
from release import *
import shutil
os.umask(0o077)
if len(sys.argv)!=4:raise SystemExit('python3 -B restore.py terrain.zip original-877-delta.zip new-directory')
here=Path(__file__).resolve().parent
terrain,archive877,out=map(lambda arg:Path(os.path.abspath(arg)),sys.argv[1:])
assert all(p.resolve()==p for p in (terrain,archive877,out))
assert not out.exists()and not out.is_symlink()and out.parent.is_dir()and not out.is_relative_to(here)
assert shutil.disk_usage(out.parent).free>=int(1.8*1024**3)
assert platform.system()=='Linux'and platform.machine()=='x86_64'and versions()['node']=='v24.24.0'
ext=directory(here);verified(ext)
assert set(ext)==set(EXT_FILES)and h(here/'packlib.py')==PACK
assert h(here/'build.py')==BUILDER and h(here/'walk.patch')==WALK
pin=load(here/'inputs.json')
assert pin['previousCommit']==PARENT and pin['originalDelta']==OLD_DELTA and pin['terrain']==TERRAIN_SHA
assert pin['source']==NEW and pin['web']==TARGET and pin['previousSource']==SOURCE and pin['previousWeb']==WEB
assert h(here/'files.json')==NEW_FILES and h(here/'manifest.json')==NEW_MANIFEST
prior=inputs(terrain,archive877)
out.mkdir()
env=dict(PATH=os.environ['PATH'],HOME=str(out),TMPDIR=str(out),LANG='C.UTF-8',PYTHONDONTWRITEBYTECODE='1',GIT_CONFIG_NOSYSTEM='1',GOMAXPROCS='2',npm_config_offline='true')
def run(script,*args):
 subprocess.run([sys.executable,'-B',script,*args],cwd=out,env=env,check=True,timeout=1100)
print('A. Offline reconstruction of the pinned terrain, journal and straight-bed releases',flush=True)
old=unpack(archive877,out,DELTA,19)
priorRoot=out/'previous'
run(old/'rebuild.py',terrain,priorRoot)
previous=load(priorRoot/'reproduction.json')
assert previous['source']==SOURCE and previous['web']==WEB and previous['allThreeStages']and previous['sourceRollback']
assert previous['runtime']==121 and previous['allPlayerFiles']==123
merged=priorRoot/'merged';oldApp=merged/GAME
oldFiles=directory(oldApp)
verified(oldFiles)
assert len(oldFiles)==123 and sha(oldFiles['SHA256SUMS'])==prior['player']['manifestSHA']
assert hashes({k:v for k,v in oldFiles.items()if k not in ('README.zh-CN.txt','SHA256SUMS')})==prior['files']
# The old builder adds two documents to its output. Stage only its 121
# production files for the original build.py input guard. Do not edit the guard.
work=out/'build-input'
work.mkdir()
shutil.copytree(merged/'source',work/'source',ignore=shutil.ignore_patterns('node_modules'))
mods=(merged/'source/coach/node_modules').resolve()
assert mods.is_dir()and mods.is_relative_to(priorRoot)
(work/'source/coach/node_modules').symlink_to(mods,target_is_directory=True)
for f in PINNED:shutil.copyfile(merged/f,work/f)
for name in prior['files']:
 dst=work/GAME/name
 dst.parent.mkdir(parents=True,exist_ok=True)
 os.link(oldApp/name,dst)
assert hashes(directory(work/GAME))==prior['files']
assert tree(work/'source/coach')[0]==SOURCE and h(work/'files.json')==INDEX
kit=priorRoot/'terrain/private-input'/BASE/'kit'
assert h(kit.parent/'SHA256SUMS')==pin['toolsLock']and h(kit/'tools/build128.py')==pin['toolsBuild']
print('B. Apply and reverse two-file walk patch, rebuild high-quality production game',flush=True)
candidate=out/'candidate'
run(here/'build.py',work,kit,candidate)
assert check_source(merged,candidate,prior)==pin['diff']
assert inspect_build(candidate,prior)==pin['outputs']
for name in PINNED:assert (candidate/name).read_bytes()==ext[name],name
assert (candidate/'production/manifest.json').read_bytes()==ext['manifest.json']
app=candidate/PLAYER
files,web=runtime(app,load(here/'files.json'),prior)
assert web==load(here/'manifest.json')
assert len(files)==121 and sum(map(len,files.values()))==pin['launchBytes']
for k,v in [('README.zh-CN.txt','START.zh-CN.txt'),('SHA256SUMS','PLAYER-SHA256SUMS')]:
 with (app/k).open('xb')as f:f.write(ext[v])
final=directory(app);verified(final)
player=load(here/'player.json')
assert player['name']==PLAYER+'.zip'and len(final)==player['members']==123
assert sha(final['SHA256SUMS'])==player['manifestSHA']
check=subprocess.check_output(['node','play.mjs','--verify'],env=env,cwd=app,text=True).strip()
assert check=='OK 101 '+TARGET
subprocess.run(['sha256sum','--check','--strict','--quiet','SHA256SUMS'],cwd=app,check=True)
assert ext==directory(here) and h(terrain)==TERRAIN_SHA and h(archive877)==OLD_DELTA and directory(oldApp)==oldFiles
assert tree(work/'source/coach')[0]==SOURCE
report=dict(offline=True,emptyDestination=True,previous=previous,previousInputUntouched=True,source=NEW,web=TARGET,
 sourceFiles=877,dependencies=3234,pins=103,reverseStack=pin['diff']['reverse'],repeatedApplyRefused=True,identicalSourceFiles=875,
 playerDirectory=PLAYER,profile=SELF,launch=121,launchBytes=sum(map(len,files.values())),allPlayerFiles=len(final),
 runtime=17,art=70,webItems=len(web),files=NEW_FILES,playerManifest=player['manifestSHA'],verify=check,gameOpened=False,versions=versions())
with (out/'reproduction.json').open('xb')as f:f.write(text(report))
print(check)
print('Verified 877 source files, 121 launch members, 70 fixed assets and 123 player members. No new ZIP written.',flush=True)
