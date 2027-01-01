"""Check independently materialized bytes and identity. Isolated player and source-extension unpack only."""
from release import *
os.umask(0o077)
here=Path(__file__).resolve().parent
private,work,terrain,journal,south,original,after,rebuilt,stage=[Path(arg).resolve() for arg in sys.argv[1:]]
assert not work.exists()
prior=checkbase(terrain,journal,south)
assert h(original)==OLD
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
assert set(directory(dev))==PARTS
assert load(dev/'player.json')==deliver['player']
for name in ['restore.py','release.py','packlib.py','START.zh-CN.txt','DEVELOPER.zh-CN.txt']:assert h(dev/name)==h(here/name)
for name in ['dock.patch','build.py']:assert h(dev/name)==h(here/name)
for name in CHECKED:assert h(dev/name)==h(after/name)
assert h(dev/'manifest.json')==h(after/'production/manifest.json')==MANIFEST
assert h(app/'SHA256SUMS')==h(dev/'PLAYER-SHA256SUMS')
assert h(app/'README.zh-CN.txt')==h(dev/'START.zh-CN.txt')
new,web=runtime(app,load(dev/'files.json'),prior,allow_docs=True)
assert new==directory(after/PLAYER)and web==load(dev/'manifest.json')
assert all(not (app/k).samefile(after/PLAYER/k)for k in new)
with zipfile.ZipFile(original)as z:
 assert all(z.read(OLD_PLAYER+'/web/'+k)==new['web/'+k]for k in prior['art'])
assert not any(x.name in ['Profile','Default']or x.suffix in ('.sqlite','.apk')for x in work.rglob('*'))
assert directory(app)==directory(stage/PLAYER)==directory(rebuilt/'candidate'/PLAYER)
assert directory(dev)==directory(stage/EXTRA)
assert all(not (app/k).samefile(rebuilt/'candidate'/PLAYER/k)for k in directory(app))
assert payload(rebuilt/'previous/candidate',after,prior)==load(dev/'inputs.json')
assert len(directory(app))==123
receipts.update(rebuiltComparison=True,verify='OK 101 '+Z,profile=SELF,webEntries=len(web),runtime=17,launchFiles=len(new),art=70,
 allFiles=len(directory(app)),sourceDeltaFiles=len(directory(dev)),previousSHA=h(original),noProfile=True,gameOpened=False)
print(text(receipts).decode(),end='')
