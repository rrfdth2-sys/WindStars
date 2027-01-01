"""Check independently materialized bytes and identity. Isolated player and source-extension unpack only."""
from release import *
os.umask(0o077)
here=Path(__file__).resolve().parent
private,work,terrain,old,original,after,walk=[Path(arg).resolve() for arg in sys.argv[1:]]
assert not work.exists()
prior=inputs(terrain,old)
assert h(original)==PREVIEW
work.mkdir()
deliver=load(here/'package.json')
rows=load(here/'transfer.json')['revisions']
assert len(rows)==2
receipts={}
for i,part in enumerate(['player','developerDelta']):
 entry=deliver[part];name=entry['name']
 assert name==[PLAYER+'.zip',EXTRA+'.zip'][i]
 a=private/'archives'/name;b=private/'library-check'/name
 assert not a.is_symlink()and not b.is_symlink()and not a.samefile(b)
 assert a.read_bytes()==b.read_bytes()and h(a)==h(b)==entry['sha256']
 assert a.stat().st_size==b.stat().st_size==entry['bytes']
 assert rows[i]==dict(name=name,writeStatus='succeeded',version=0,independentPathReceived=True,transferIDsMatch=True,
  transferVersionMatches=True,bytesMatch=True,expectedSHA256=entry['sha256'])
 for k in ['user.library-file-id','user.library-file-version']:
  assert os.getxattr(a,k)==os.getxattr(b,k)and os.getxattr(b,k)
 assert os.getxattr(b,'user.library-file-version')==b'0'
 folder=unpack(b,work,b.stem,entry['members'])
 assert h(folder/'SHA256SUMS')==entry['manifestSHA']
 subprocess.run(['sha256sum','--check','--strict','--quiet','SHA256SUMS'],cwd=folder,check=True)
 receipts[part]=dict(**entry,identityMatched=True,version=0,checkedEveryMember=True,separateInode=True,equalBytes=True)
assert os.getxattr(private/'archives'/(PLAYER+'.zip'),'user.library-file-id')!=os.getxattr(private/'archives'/(EXTRA+'.zip'),'user.library-file-id')
app=work/PLAYER;dev=work/EXTRA
assert set(directory(dev))==set(EXT_FILES)
assert load(dev/'player.json')==deliver['player']
for name in ['restore.py','release.py','packlib.py','START.zh-CN.txt','DEVELOPER.zh-CN.txt']:assert h(dev/name)==h(here/name)
for name in ['walk.patch','build.py']:assert h(dev/name)==h(walk/name)
for name in PINNED:assert h(dev/name)==h(after/name)
assert h(dev/'manifest.json')==h(after/'production/manifest.json')==NEW_MANIFEST
assert h(app/'SHA256SUMS')==h(dev/'PLAYER-SHA256SUMS')
assert h(app/'README.zh-CN.txt')==h(dev/'START.zh-CN.txt')
new,web=runtime(app,load(dev/'files.json'),prior,extras=True)
assert new==directory(after/PLAYER)and web==load(dev/'manifest.json')
assert all(not (app/k).samefile(after/PLAYER/k)for k in new)
with zipfile.ZipFile(original)as z:
 assert all(z.read(GAME+'/web/'+k)==new['web/'+k]for k in prior['inputs']['art'])
assert not any(x.name in ['Profile','Default']or x.suffix in ('.sqlite','.apk')for x in work.rglob('*'))
receipts.update(verify='OK 101 '+TARGET,profile=SELF,webEntries=len(web),runtime=17,launchFiles=len(new),art=70,
 allFiles=len(directory(app)),sourceDeltaFiles=len(directory(dev)),previousSHA=h(original),noProfile=True,gameOpened=False)
print(text(receipts).decode(),end='')
