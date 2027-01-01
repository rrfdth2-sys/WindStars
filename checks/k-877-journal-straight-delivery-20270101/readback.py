"""Read each exact saved revision in a separate directory and check the installed files. No player profile is opened."""
from packlib import *
import subprocess,sys
os.umask(0o077)
here=Path(__file__).resolve().parent
private,work,base,source,previous=[Path(x).resolve()for x in sys.argv[1:]]
assert not work.exists()
work.mkdir()
archives=load(here/'package.json')
report={}
receipts=load(here/'transfer.json')['revisions']
for seq,key in enumerate(['player','developerDelta']):
 row=archives[key]
 slug=row['name']
 local=private/'archives'/slug;fresh=private/'library-check'/slug
 assert local.is_file()and fresh.is_file()and not local.is_symlink()and not fresh.is_symlink()
 assert not local.samefile(fresh)and local.read_bytes()==fresh.read_bytes()
 assert h(fresh)==h(local)==row['sha256']and fresh.stat().st_size==row['bytes']
 assert receipts[seq]==dict(name=slug,writeStatus='succeeded',version=0,independentPathReceived=True,transferIDsMatch=True,
  transferVersionMatches=True,bytesMatch=True,expectedSHA256=row['sha256'])
 tags=['user.library-file-id','user.library-file-version']
 assert all(os.getxattr(local,k)==os.getxattr(fresh,k)and os.getxattr(local,k)for k in tags)
 assert os.getxattr(fresh,tags[-1])==b'0'
 d=unpack(fresh,work,fresh.stem,row['members'])
 assert h(d/'SHA256SUMS')==row['manifestSHA']
 subprocess.run(['sha256sum','--check','--strict','--quiet','SHA256SUMS'],cwd=d,check=True)
 report[key]=dict(**row,separateInode=True,byteMatch=True,version=0,bothIdentities=True,allMembers=True)
app=work/GAME;kit=work/DELTA
assert load(kit/'player.json')==archives['player']
assert h(base)==load(kit/'inputs.json')['terrainSHA']==TERRAIN_SHA
assert h(previous)==archives['priorKept']
assert h(app/'README.zh-CN.txt')==h(kit/'START.zh-CN.txt')==h(here/'START.zh-CN.txt')
assert h(kit/'PLAYER-SHA256SUMS')==h(app/'SHA256SUMS')
for k in ['rebuild.py','packlib.py','DEVELOPER.zh-CN.txt']:assert h(kit/k)==h(here/k)
for k in ['build.json','source.json','files.json','launcher.json']:assert h(kit/k)==h(source/k)
assert h(kit/'manifest.json')==h(source/'production/manifest.json')
files=load(kit/'files.json')
assert len(files)==121 and h(kit/'files.json')==INDEX
data=directory(app)
runtime=directory(source/GAME)
assert all(data[k]==b and not (app/k).samefile(source/GAME/k)for k,b in runtime.items())
assert hashes(runtime)==files
assert len(data)==123
assert sum(len(b)for b in runtime.values())==36168082
assert 'node play.mjs --high'in data['Play-High.cmd'].decode()
assert PROFILE in data['play.mjs'].decode()and WEB in data['play.mjs'].decode()
verify=subprocess.check_output(['node','play.mjs','--verify'],cwd=app,text=True).strip()
assert verify=='OK 101 '+WEB
art=load(kit/'inputs.json')['art']
assert len(art)==70
with zipfile.ZipFile(previous)as z:
 for n,v in art.items():assert sha(data['web/'+n])==v and z.read(previous.stem+'/web/'+n)==data['web/'+n]
assert not any(f.name=='Profile'or f.suffix.lower()in ('.sqlite','.apk')for f in app.rglob('*'))
report.update(verify=verify,art=70,originalRuntime=121,priorKept=h(previous),groundRecoveryKept=h(base),profile=PROFILE,gameOpened=False)
print(text(report).decode(),end='')
