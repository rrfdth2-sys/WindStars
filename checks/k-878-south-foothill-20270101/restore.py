"""Rebuild the complete offline source and player from four immutable inputs. Never open an installed profile."""
from release import *
if len(sys.argv)!=5:raise SystemExit('python3 -B restore.py terrain.zip journal.zip south.zip NEW-ABSOLUTE-DIRECTORY')
os.umask(0o077)
here=Path(__file__).resolve().parent
terrain,journal,south,out=[Path(os.path.abspath(x))for x in sys.argv[1:]]
assert not out.is_symlink()and not out.exists()and out.parent.is_dir()and out.resolve()==out and not out.is_relative_to(here)
assert shutil.disk_usage(out.parent).free>=int(1.85*1024**3)
assert platform.system()=='Linux'and platform.machine()=='x86_64'and versions()['node']=='v24.24.0'
ext=directory(here)
assert set(ext)==PARTS
verified(ext)
assert sha(ext['packlib.py'])==PACK and sha(ext['build.py'])==BUILDER and sha(ext['dock.patch'])==PATCH
assert all(sha(ext[k])==v for k,v in CHECKED.items())and sha(ext['manifest.json'])==MANIFEST
prior=checkbase(terrain,journal,south)
pin=load(here/'inputs.json')
out.mkdir()
env=dict(PATH=os.environ['PATH'],HOME=str(out),TMPDIR=str(out),LANG='C.UTF-8',PYTHONDONTWRITEBYTECODE='1',GIT_CONFIG_NOSYSTEM='1',GOMAXPROCS='2',npm_config_offline='true')
def run(script,*args):
 subprocess.run([sys.executable,'-B',script,*args],cwd=out,env=env,check=True,timeout=1250)
print('A. Rebuild the three unmodified lower stages, including 877 South Coach',flush=True)
old=unpack(south,out,OLD_EXTRA,16)
previous=out/'previous'
run(old/'restore.py',terrain,journal,previous)
report=load(previous/'reproduction.json')
assert report['source']==A and report['web']==W and report['files']=='d1558e38fa5d4cbf63fdfea21e92c8d1743d63ab68d027fa731b62d2a2afa458'
assert report['previousInputUntouched']and report['repeatedApplyRefused']and report['allPlayerFiles']==123
pre=previous/'candidate'
original=directory(pre/OLD_PLAYER);verified(original)
assert sha(original['SHA256SUMS'])==prior['oldManifest'] and len(original)==123
assert hashes({k:b for k,b in original.items()if k not in ('README.zh-CN.txt','SHA256SUMS')})==prior['files']
kit=previous/'previous/terrain/private-input'/BASE/'kit'
assert h(kit.parent/'SHA256SUMS')==prior['kit']and h(kit/'tools/build128.py')==prior['builder']
print('B. Check and reverse only dock.patch. Recompile and compare all outputs',flush=True)
post=out/'candidate'
run(here/'build.py',pre,kit,post)
assert payload(pre,post,prior)==pin
assert all((post/k).read_bytes()==ext[k]for k in CHECKED)
assert (post/'production/manifest.json').read_bytes()==ext['manifest.json']
app=post/PLAYER
for k,v in [('README.zh-CN.txt','START.zh-CN.txt'),('SHA256SUMS','PLAYER-SHA256SUMS')]:
 with (app/k).open('xb')as f:f.write(ext[v])
final=directory(app);verified(final)
player=load(here/'player.json')
assert player['name']==PLAYER+'.zip'and len(final)==player['members']==123
assert sha(final['SHA256SUMS'])==player['manifestSHA']
runtime(app,load(here/'files.json'),prior,True)
check=subprocess.check_output(['node','play.mjs','--verify'],env=env,cwd=app,text=True).strip()
assert check=='OK 101 '+Z
subprocess.run(['sha256sum','--quiet','--check','--strict','SHA256SUMS'],check=True,cwd=app)
assert directory(here)==ext and directory(pre/OLD_PLAYER)==original and checkbase(terrain,journal,south)==prior
assert tree(pre/'source/coach')[0]==A and tree(post/'source/coach')[0]==B
data=dict(offline=True,emptyDestination=True,previousUnchanged=True,source=B,web=Z,profile=SELF,version=versions(),priorPlayer=OLD,
 playerDirectory=PLAYER,sourceFiles=878,unchanged=869,locked=105,dependencies=3234,reverseStack=pin['reverseStack'],repeatedApplyRefused=True,
 launch=121,launchBytes=pin['launchBytes'],allPlayerFiles=len(final),runtime=17,art=70,webItems=101,files=FILES,playerManifest=player['manifestSHA'],
 priorSource=report['source'],priorWeb=report['web'],priorRollback=report['reverseStack'],priorInputs=[TERRAIN_SHA,JOURNAL,SOUTH],verify=check,gameOpened=False)
with (out/'reproduction.json').open('xb')as f:f.write(text(data))
print(check,flush=True)
print('Rebuilt and checked 878 source files, 121 launch members, 70 fixed assets and 123 player files. No ZIP written.')
