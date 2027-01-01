"""Independently compare the two builds. Check malformed mixed releases in new artifact-only directory views."""
from release import *
os.umask(0o077)
here=Path(__file__).resolve().parent
pkg,stage,rebuilt,pre,post,terrain,journal,south,original,negative=[Path(k).resolve()for k in sys.argv[1:]]
prior=checkbase(terrain,journal,south)
delivery=load(here/'package.json')
r=load(rebuilt/'reproduction.json')
previous=rebuilt/'previous/candidate'
candidate=rebuilt/'candidate'
old=previous/OLD_PLAYER
app=candidate/PLAYER
ext=stage/EXTRA
assert h(original)==OLD and r['previousUnchanged']and r['offline']and r['emptyDestination']and not r['gameOpened']
assert r['source']==B and r['web']==Z and r['priorSource']==A and r['priorWeb']==W
assert r['priorRollback']==prior['stack']and r['reverseStack']==[B,*prior['stack']]
assert r['repeatedApplyRefused']and r['art']==70 and r['allPlayerFiles']==123
assert r['priorInputs']==delivery['originalKits']==[TERRAIN_SHA,JOURNAL,SOUTH]
for left,right,identity,count in [(pre,previous,A,877),(post,candidate,B,878)]:
 l,x=tree(left/'source/coach');m,y=tree(right/'source/coach')
 assert l==m==identity and x==y and len(x)==count
 for k in x:
  p=left/'source/coach'/k;q=right/'source/coach'/k
  assert not p.samefile(q)and p.read_bytes()==q.read_bytes()
 for k in (*CHECKED,'production/manifest.json','production/observed.json','source/flags.json'):
  assert (left/k).read_bytes()==(right/k).read_bytes(),k
assert h(candidate/'files.json')==FILES and h(ext/'manifest.json')==MANIFEST
assert load(ext/'player.json')==delivery['player']
pin=load(ext/'inputs.json')
assert payload(pre,post,prior)==pin and source(previous,candidate)==pin['retained']
oldFiles=directory(old)
assert oldFiles==directory(pre/OLD_PLAYER)
assert sha(oldFiles['SHA256SUMS'])==prior['oldManifest']
built=directory(app)
assert built==directory(stage/PLAYER)
assert h(app/'SHA256SUMS')==delivery['player']['manifestSHA']==r['playerManifest']
for obj in [built,oldFiles,directory(ext)]:verified(obj)
assert len(built)==len(oldFiles)==123 and len(directory(ext))==len(PARTS)==16
assert all(not (stage/PLAYER/k).samefile(app/k)for k in built)
release,manifest=runtime(app,load(ext/'files.json'),prior,True)
assert release==directory(post/PLAYER)and manifest==load(ext/'manifest.json')
assets=directory(rebuilt/'previous/previous/terrain/public')
assert len(assets)==70 and hashes(assets)==prior['art']
assert all(built['web/'+k]==v==oldFiles['web/'+k]for k,v in assets.items())
assert h(ext/'dock.patch')==PATCH and h(ext/'build.py')==BUILDER
for k in CHECKED:assert (ext/k).read_bytes()==(candidate/k).read_bytes()
def pack(p,label,entries):
 with zipfile.ZipFile(p)as z:
  assert z.testzip()is None and z.namelist()==[label+'/'+k for k in sorted(entries)]
  for k,b in entries.items():assert z.read(label+'/'+k)==b
pack(original,OLD_PLAYER,oldFiles)
for part,label,group in [('player',PLAYER,built),('developerDelta',EXTRA,directory(ext))]:
 meta=delivery[part]
 p=pkg/meta['name']
 assert h(p)==meta['sha256']and p.stat().st_size==meta['bytes']
 pack(p,label,group)
# Keep only an independent file-name view in a new directory on the test filesystem.
# Mixed and incomplete files are never written into the original game or restored builds.
assert not negative.exists()
negative.mkdir()
def check(name,substitute=None,skip=None,ok=True):
 dst=negative/name;dst.mkdir()
 for k in release:
  if k==skip:continue
  src=old/k if k==substitute else app/k
  path=dst/k;path.parent.mkdir(parents=True,exist_ok=True)
  os.link(src,path)
 env=dict(PATH=os.environ['PATH'],HOME=str(negative),TMPDIR=str(negative),LANG='C.UTF-8')
 r=subprocess.run(['node','play.mjs','--verify'],cwd=dst,env=env,text=True,capture_output=True,timeout=15)
 assert not (negative/'.local').exists() and not (dst/'Profile').exists()
 if ok:
  assert r.returncode==0 and r.stdout.strip()=='OK 101 '+Z and not r.stderr
  return r.stdout.strip()
 assert r.returncode==1 and not r.stdout and '启动未完成'in r.stderr
 return 'refused'
positive=check('山麓站台 中文 空格')
mixed=check('mixed',substitute='web/index.html',ok=False)
partial=check('partial',skip='desktop-save.mjs',ok=False)
assert oldFiles['web/index.html']!=release['web/index.html']
assert oldFiles['Play-High.cmd']==release['Play-High.cmd']and oldFiles['desktop-save.mjs']==release['desktop-save.mjs']
assert directory(old)==oldFiles and directory(app)==built
assert h(original)==OLD and checkbase(terrain,journal,south)==prior
report=dict(source=B,web=Z,sourceFiles=878,priorFiles=877,identicalPriorBuild=True,identicalNewBuild=True,
  sameLogicalFilesDifferentInodes=True,byteEqualPlayerMembers=len(built),byteEqualRunFiles=len(release),byteEqualWeb=len(manifest),
  playerBytesExtracted=sum(map(len,built.values())),launchBytes=sum(map(len,release.values())),manifest=MANIFEST,files=FILES,
  fixedArt=len(assets),unchangedByNameAndDigest=sum(prior['files'].get(k)==v for k,v in load(ext/'files.json').items()),
  verifiedOriginal=OLD,verifiedPrerequisites=r['priorInputs'],reverseStack=r['reverseStack'],
  command=positive,priorHTMLWithNewLauncher=mixed,missingDesktopBridge=partial,independentProfile=SELF,preservedProfile=OLD_PROFILE,
  fullWebJourney='NOT RUN',windowsCmdOnDevice='NOT RUN',android='NOT RUN',hardwareFPS='NOT RUN',newTrackM=0,apk=False)
print(text(report).decode(),end='')
