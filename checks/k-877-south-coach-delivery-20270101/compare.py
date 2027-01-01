"""Compare the just-retrieved 123 entries to the independent build. Never run a game or touch a real profile."""
from release import *
os.umask(0o077)
here=Path(__file__).resolve().parent
private,readback,reconstructed,baseline,accepted,terrain,old,original,negative=[Path(a).resolve() for a in sys.argv[1:]]
prior=inputs(terrain,old)
assert h(original)==PREVIEW
delivery=load(here/'package.json')
audit=load(here/'readback.json')
report=load(reconstructed/'reproduction.json')
priorRoot=reconstructed/'previous'
merged=priorRoot/'merged'
after=reconstructed/'candidate'
app=after/PLAYER
dev=readback/EXTRA
pin=load(dev/'inputs.json')
assert report['emptyDestination']and report['offline']and report['source']==NEW and report['web']==TARGET
assert report['gameOpened']==audit['gameOpened']==False
assert report['reverseStack']==pin['diff']['reverse'] and report['reverseStack'][1]==SOURCE and len(report['reverseStack'])==4
assert report['previous']==load(priorRoot/'reproduction.json') and report['previous']['zipReproducible']
assert report['previous']['rebuiltZipSHA']==h(original)
assert report['previous']['rebuiltZipBytes']==original.stat().st_size
assert report['previous']['source']==SOURCE and report['previous']['web']==WEB
for src,other,expected in [(baseline,merged,SOURCE),(accepted,after,NEW)]:
 a,x=tree(src/'source/coach');b,y=tree(other/'source/coach')
 assert a==b==expected and x==y and len(x)==877
 assert all(not (src/'source/coach'/k).samefile(other/'source/coach'/k) for k in x)
 for k in [*PINNED,'production/manifest.json','production/observed.json']:
  assert (src/k).read_bytes()==(other/k).read_bytes(),k
assert check_source(merged,after,prior)==check_source(baseline,accepted,prior)==pin['diff']
assert inspect_build(accepted,prior)==inspect_build(after,prior)==pin['outputs']
assert h(merged/'files.json')==INDEX and h(after/'files.json')==NEW_FILES
assert h(after/'source/flags.json')==h(merged/'source/flags.json')==pin['diff']['flags']
assert load(dev/'player.json')==delivery['player']
resolved=load(dev/'files.json')
copy=directory(readback/PLAYER);built=directory(app);oldFiles=directory(merged/GAME)
assert len(copy)==len(built)==len(oldFiles)==123 and copy==built
for group in [copy,built,oldFiles]:verified(group)
assert all(not (readback/PLAYER/k).samefile(app/k)for k in copy)
assert sha(copy['SHA256SUMS'])==delivery['player']['manifestSHA']==report['playerManifest']
assert sha(oldFiles['SHA256SUMS'])==prior['player']['manifestSHA']
release,manifest=runtime(app,resolved,prior,True)
assert release==directory(accepted/PLAYER)and manifest==load(dev/'manifest.json')
assets=directory(priorRoot/'terrain/public')
assert len(assets)==70 and hashes(assets)==prior['inputs']['art']
assert all(built['web/'+k]==v==oldFiles['web/'+k]for k,v in assets.items())
assert h(dev/'walk.patch')==WALK and h(dev/'build.py')==BUILDER
assert all(load(dev/name)==load(after/name)for name in PINNED)
members={}
for label,source,meta in [(GAME,oldFiles,prior['player']),(PLAYER,built,delivery['player']),(EXTRA,directory(dev),delivery['developerDelta'])]:
 archive=original if label==GAME else private/'library-check'/meta['name']
 assert archive.stat().st_size==meta['bytes'] and h(archive)==meta['sha256']
 if label!=GAME:
  assert archive.read_bytes()==(private/'archives'/meta['name']).read_bytes()
 with zipfile.ZipFile(archive)as archiveFile:
  assert archiveFile.testzip()is None and archiveFile.namelist()==[label+'/'+k for k in sorted(source)]
  assert len(archiveFile.infolist())==len(source)==meta['members']
  for name,value in source.items():assert value==archiveFile.read(label+'/'+name)
  members[label]=len(source)
# Keep only an independent file-name view in a new directory on the test filesystem.
# Mixed and incomplete files are never written into the original game or restored builds.
assert not negative.exists()
negative.mkdir()
def check(name,substitute=None,skip=None,ok=True):
 dst=negative/name;dst.mkdir()
 for k in release:
  if k==skip:continue
  src=merged/GAME/k if k==substitute else app/k
  path=dst/k;path.parent.mkdir(parents=True,exist_ok=True)
  os.link(src,path)
 env=dict(PATH=os.environ['PATH'],HOME=str(negative),TMPDIR=str(negative),LANG='C.UTF-8')
 r=subprocess.run(['node','play.mjs','--verify'],cwd=dst,env=env,text=True,capture_output=True,timeout=15)
 assert not (negative/'.local').exists() and not (dst/'Profile').exists()
 if ok:
  assert r.returncode==0 and r.stdout.strip()=='OK 101 '+TARGET and not r.stderr
  return r.stdout.strip()
 assert r.returncode==1 and not r.stdout and '启动未完成'in r.stderr
 return 'refused'
positive=check('松岭南站 换乘')
mixed=check('mixed',substitute='web/index.html',ok=False)
partial=check('partial',skip='desktop-save.mjs',ok=False)
assert oldFiles['web/index.html']!=release['web/index.html']
assert oldFiles['Play-High.cmd']==release['Play-High.cmd']and oldFiles['desktop-save.mjs']==release['desktop-save.mjs']
assert directory(merged/GAME)==oldFiles and directory(app)==built
assert h(terrain)==TERRAIN_SHA and h(old)==OLD_DELTA and h(original)==PREVIEW
summary=dict(parent=PARENT,source=NEW,web=TARGET,sourceAndWebCorrect=True,sourceFiles=877,reverseStack=report['reverseStack'],
 previousSourceIndependent=877,candidateSourceIndependent=877,outputsIdentical=pin['outputs'],separatePlayerFiles=len(built),
 allArchiveMembersEqual=members,bytesCompared=sum(map(len,built.values())),launchFiles=len(release),launchBytes=sum(map(len,release.values())),
 webFiles=len(manifest),assetsEqual=len(assets),runtimeFiles=17,unchangedByNameAndDigest=sum(prior['files'].get(k)==v for k,v in resolved.items()),
 checkedDirectFromReadback=audit['verify'],newBuildCheck=report['verify'],command=positive,oldPageWithNewLauncher=mixed,missingSaveBridge=partial,
 offline=True,newProfile=SELF,priorProfile=PROFILE,previousUnchanged=PREVIEW,activeGameLaunched=False,fullWebJourney='NOT RUN',
 phoneAndHardwareFPS='NOT RUN',windowsCmdOnDevice='NOT RUN',newTrackM=0,apk=False)
print(text(summary).decode(),end='')
