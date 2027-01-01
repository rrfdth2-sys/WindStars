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
assert len(source)==877
g=hashlib.sha256()
for k,v in source.items():g.update(k.encode()+b'\0'+v.read_bytes()+b'\0')
assert g.hexdigest()=='94a55e144e25a955e7b8ee03349955dfe90514923c164a205b6e9fb9b6b83735'
files=tree(app)
digest=sha(archive.read_bytes())
assert digest=='ee78b3236a074a2a1677effbb17066a95c6e985b49fa857e8b626cf0d6869792'
with zipfile.ZipFile(archive)as z:
 assert len(z.infolist())==len(files)==123 and len(set(z.namelist()))==123
 for k,p in files.items():assert z.read('WindStars-South-Coach-20270101/'+k)==p.read_bytes()
assert sha(files['SHA256SUMS'].read_bytes())=='e5b5ddf24fb970ca2a46c770800c24aa3a2624bdc3f9468ba995364f15e2fa7e'
assert subprocess.check_output(['node','play.mjs','--verify'],cwd=app,text=True).strip()=='OK 101 aa1a9a9b84ff0e7544be667bb69db53a90ce922565bc8abbad2a937077ad07da'
data=files['web/liora.glb'].read_bytes()
magic,v,size,length,t=struct.unpack('<4sIII4s',data[:20])
assert magic==b'glTF' and v==2 and size==len(data) and t==b'JSON'
hero=json.loads(data[20:20+length])
clips=[clip['name'] for clip in hero['animations']]
bones=[len(s['joints']) for s in hero['skins']]
assert bones==[65]and len(set(clips))==len(clips)==28 and set('idle walk run jump fall land brake dodge'.split())<=set(clips)
assert all(a['channels']and a['samplers'] for a in hero['animations'])
assert sha(data)=='cc2b0e4f5699d6973fbde738722dda8aba452e8c2ccc44f9082b25e010363826'
summary=dict(source=g.hexdigest(),sourceFiles=len(source),
 controls={k:sha(source[k].read_bytes())for k in ('src/main.ts','src/game.ts','src/character.ts','index.html','src/style.css')},
 player=digest,allFileBytesMatchZIP=len(files),web=sum(k.startswith('web/')for k in files),
 runtime=sum(k.startswith('runtime/')for k in files),entry='node play.mjs --high',
 cmd=sha(files['Play-High.cmd'].read_bytes()),launcher=sha(files['play.mjs'].read_bytes()),
 actor=sha(data),actorBytes=size,skinJoints=bones,animations=clips,observedMotionSubsetOnly=True)
assert summary['web']==101 and summary['runtime']==17
print(json.dumps(summary,indent=1))
