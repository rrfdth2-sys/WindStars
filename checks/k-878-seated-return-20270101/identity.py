"""Check the unmodified input files. Supply the source tree, delivered app dir, and player ZIP. Offline, no profile access."""
import sys,json,hashlib,struct,zipfile,subprocess
from pathlib import Path
if not __debug__:raise SystemExit('enable assertions')
src,app,archive=[Path(k).resolve() for k in sys.argv[1:]]
sha=lambda b:hashlib.sha256(b).hexdigest()
def tree(root,source=False):
 data={}
 for child in root.iterdir():
  if source and child.name=='node_modules':continue
  for p in [child] if child.is_file() else child.rglob('*'):
   if p.is_file():
    assert not p.is_symlink() and p.resolve().is_relative_to(root)
    data[p.relative_to(root).as_posix()]=p
 return {k:data[k]for k in sorted(data)}
source=tree(src,True)
assert len(source)==878
g=hashlib.sha256()
for k,v in source.items():g.update(k.encode()+b'\0'+v.read_bytes()+b'\0')
assert g.hexdigest()=='60324d9f6141d3f3eec49150504e12092735899e57c7536342d22e2b51e68041'
files=tree(app)
digest=sha(archive.read_bytes())
assert digest=='9f78efdfd1883367e07d41b8003871ede28438dc034e4817d6bee4854d60ec1f'
with zipfile.ZipFile(archive)as z:
 assert len(z.infolist())==len(files)==123 and len(set(z.namelist()))==123
 for k,p in files.items():assert z.read('WindStars-South-Foothill-20270101/'+k)==p.read_bytes()
assert sha(files['SHA256SUMS'].read_bytes())=='36572f7ea2191a7ceefe057e51280372660ea6fe3f6bf33a26f5020205198b5a'
assert subprocess.check_output(['node','play.mjs','--verify'],cwd=app,text=True).strip()=='OK 101 4599d12e3a3eeb3afeca38e49fab5e29e6da3d33bab5d6d58dc8f2110919608f'
data=files['web/liora.glb'].read_bytes()
magic,v,size,length,t=struct.unpack('<4sIII4s',data[:20])
assert magic==b'glTF' and v==2 and size==len(data) and t==b'JSON'
hero=json.loads(data[20:20+length])
clips=[clip['name'] for clip in hero['animations']]
bones=[len(s['joints']) for s in hero['skins']]
assert bones==[65]and len(set(clips))==len(clips)==28 and set('idle walk run jump fall land brake dodge'.split())<=set(clips)
assert all(a['channels']and a['samplers'] for a in hero['animations'])
assert sha(data)=='cc2b0e4f5699d6973fbde738722dda8aba452e8c2ccc44f9082b25e010363826'
entry,=[k for k in files if k.startswith('web/assets/index-')and k.endswith('.js')]
assert entry=='web/assets/index-BW1nn5aU.js'
entrySHA=sha(files[entry].read_bytes())
assert entrySHA=='f0f692e4d82942f4a2c054827f15302ae0951a0a4b330f12e80ba9ad61f02413'
assert len(files)==123 and len([k for k in files if k.startswith('web/')])==101
summary=dict(verifiedWeb='4599d12e3a3eeb3afeca38e49fab5e29e6da3d33bab5d6d58dc8f2110919608f',inventory=sha(files['SHA256SUMS'].read_bytes()),module=entry,entrySHA=entrySHA,source=g.hexdigest(),sourceFiles=len(source),
 controls={k:sha(source[k].read_bytes())for k in ('src/main.ts','src/game.ts','src/character.ts','index.html','src/style.css','src/cartography/m02-coach-service.local.ts','src/cartography/m02-transfer-native-fixture.ts','src/cartography/m02-docked-passenger.local.ts','src/cartography/m02-dual-entry.ts','src/cartography/m02-world-ride.ts','src/physics.ts','src/world/rail-footing.ts','src/preview/m04-tour/guide.ts')},
 player=digest,allFileBytesMatchZIP=len(files),web=sum(k.startswith('web/')for k in files),
 runtime=sum(k.startswith('runtime/')for k in files),entry='node play.mjs --high',
 cmd=sha(files['Play-High.cmd'].read_bytes()),launcher=sha(files['play.mjs'].read_bytes()),
 actor=sha(data),actorBytes=size,skinJoints=bones,animations=clips,observedMotionSubsetOnly=True)
assert summary['web']==101 and summary['runtime']==17
print(json.dumps(summary,indent=1))
