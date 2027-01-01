"""Offline 876 terrain recovery ZIP + this small delta -> exact 877 source and self-contained desktop directory."""
from packlib import *
import sys,subprocess,shutil,zlib,platform
os.umask(0o077)
if len(sys.argv)!=3:raise SystemExit('python3 -B rebuild.py <terrain-developer.zip> <new-directory>')
here=Path(__file__).resolve().parent
original,out=map(lambda x:Path(os.path.abspath(x)),sys.argv[1:])
assert original.is_file() and not original.is_symlink() and original.resolve()==original
assert not out.exists()and not out.is_symlink() and out.parent.is_dir()and out.resolve()==out and not out.is_relative_to(here)
assert shutil.disk_usage(out.parent).free>=1536*1024**2
assert platform.system()=='Linux'and platform.machine()=='x86_64'
assert subprocess.check_output(['node','-v'],text=True).strip()=='v24.24.0'
contents=directory(here)
assert len(contents)==19
verified(contents)
pins=load(here/'inputs.json')
assert pins['terrainSHA']==h(original)==TERRAIN_SHA
assert original.stat().st_size==pins['terrainBytes']==88385107
assert pins['source']==SOURCE and pins['web']==WEB and h(here/'files.json')==INDEX
assert h(here/'build.py')=='af04872f332fae150b06baa89614915ef9066cc7e74592bd59a9435eb95a6949'
assert h(here/'journal-build.py')=='328c5f70c1526fe3ee8b04fed9233283053ee7e3aa4f2a56a32ba55a6a1fb60c'
assert h(here/'journal.patch')=='bb553a1b8b72df2b56738a35c25fa83c9e6315090a3a40aec79c0ebc87073184'
assert h(here/'straight.patch')=='ebb935bf88055a1d6987224e0088406ccd77caf3351f5c064080ae16636ea552'
out.mkdir()
src=unpack(original,out,TERRAIN,16)
assert h(src/'SHA256SUMS')=='3fd7232dfe354d9154a4e45572de0d63f413e0748eb8b9aa69393499df9c96b0'
assert h(src/'build-land.py')=='6e69d2a4214018d711e0d18579a4e0ab6c56c528efb215e96bb30c7ae4d59ba3'
seed=src/'base'/(BASE+'.zip')
assert h(seed)==pins['innerSHA']=='7392383b14f97f596851025e10989291d3e9bab9e5b5e704ae6e58f4f658f04b'
land=out/'terrain';journal=out/'journal';merged=out/'merged'
env=dict(PATH=os.environ['PATH'],HOME=str(out),TMPDIR=str(out),LANG='C.UTF-8',GIT_CONFIG_NOSYSTEM='1',PYTHONDONTWRITEBYTECODE='1',GOMAXPROCS='2',npm_config_offline='true')
def run(*args):
 subprocess.run([sys.executable,'-B',*args],cwd=out,env=env,check=True,timeout=445)
def verifySet(folder,entries):
 for k,v in entries.items():assert h(folder/k)==v,k
print('1/3 terrain, dependencies and original controls',flush=True)
run(src/'build-land.py',seed,land)
for n in ['source.json','build.json','launcher.json','files.json']:assert h(land/n)==h(src/n),n
assert h(land/'production/manifest.json')==h(src/'manifest.json')
baseline=load(land/'source.json')
assert baseline['rollbackVerified']and baseline['defaultOn']and baseline['source']==pins['terrainSource']
kit=land/'private-input'/BASE/'kit'
assert h(kit.parent/'SHA256SUMS')==pins['kit']and h(kit/'tools/build128.py')==pins['builder']
assert len(pins['art'])==70 and hashes(directory(land/'public'))==pins['art']
print('2/3 journal and reverse checks',flush=True)
run(here/'journal-build.py',land,kit,journal)
verifySet(journal,pins['ecology'])
assert load(journal/'source.json')['source']==pins['journalSource']
print('3/3 straight beds and combined launcher',flush=True)
run(here/'build.py',land,kit,merged,journal)
verifySet(merged,pins['merged'])
for n in ['source.json','build.json','launcher.json','files.json']:assert (merged/n).read_bytes()==(here/n).read_bytes(),n
assert (merged/'production/manifest.json').read_bytes()==(here/'manifest.json').read_bytes()
assert subprocess.check_output([sys.executable,'-B',here/'wiring.py',land,merged],cwd=out,env=env)==(here/'wiring.json').read_bytes()
source=merged/'source/coach'
assert h(source/'package-lock.json')==pins['packageLock']and h(merged/'source/flags.json')==pins['flags']
assert load(merged/'source.json')['reverseStack']==[SOURCE,pins['journalSource'],pins['terrainSource']]
assert load(merged/'source.json')['journalRuntimeCrossChecked']
app=merged/GAME
runfiles=directory(app)
assert len(runfiles)==121 and hashes(runfiles)==load(here/'files.json')
assert all(sha(runfiles['web/'+k])==v for k,v in pins['art'].items())
for a,b in [('START.zh-CN.txt','README.zh-CN.txt'),('PLAYER-SHA256SUMS','SHA256SUMS')]:
 with (app/b).open('xb')as f:f.write(contents[a])
allfiles=directory(app)
verified(allfiles)
expected=load(here/'player.json')
assert sha(allfiles['SHA256SUMS'])==expected['manifestSHA'] and len(allfiles)==expected['members']==123
check=subprocess.check_output(['node','play.mjs','--verify'],env=env,cwd=app,text=True).strip()
assert check=='OK 101 '+WEB
raw=archive(GAME,allfiles)
same=sha(raw)==expected['sha256']and len(raw)==expected['bytes']
if zlib.ZLIB_RUNTIME_VERSION==pins['toolchain']['zlib']and sys.version.split()[0]==pins['toolchain']['python']:assert same
assert h(original)==TERRAIN_SHA and directory(here)==contents
rec=dict(source=SOURCE,web=WEB,verify=check,terrain=baseline['source'],journal=pins['journalSource'],player=expected['name'],
        files=h(merged/'files.json'),entries=101,assets=70,runtime=121,allPlayerFiles=123,sourceFiles=877,dependencies=3234,pins=103,
        manifest=expected['manifestSHA'],rebuiltZipSHA=sha(raw),rebuiltZipBytes=len(raw),zipReproducible=same,gameOpened=False,
        allThreeStages=True,sourceRollback=True,offline=True,
        versions=dict(node='v24.24.0',python=sys.version.split()[0],git=subprocess.check_output(['git','--version'],text=True).strip(),zlib=zlib.ZLIB_RUNTIME_VERSION))
(out/'reproduction.json').write_bytes(text(rec))
print(check)
print('Verified 123 files. Identical ZIP:',same,flush=True)
