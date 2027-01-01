"""Package the already-built direct player and a separate developer-only offline restore kit."""
from pathlib import Path,PurePosixPath
import os,json,hashlib,zipfile,sys,re,subprocess
if not __debug__:raise SystemExit('enable assertions')
os.umask(0o077)
land,first,second,old,dst=map(lambda x:Path(x).resolve(),sys.argv[1:])
here=Path(__file__).resolve().parent
assert not dst.exists()
dst.mkdir()
def sha(b):return hashlib.sha256(b).hexdigest()
def items(d):
 return {v.relative_to(d).as_posix():v for v in d.rglob('*')if v.is_file()}
def safe(n):
 p=PurePosixPath(n)
 assert p.as_posix()==n and not p.is_absolute()and not {'..','.git','.env','Profile','Default','userdata','saves','.ssh','.npmrc','.cache'}.intersection(p.parts)
 assert not any(v.startswith('.env')for v in p.parts)
 assert not re.search(r'(?i)\.(apk|keystore|jks|pfx|pem|priv|key|p12|pyc)$',n),n
def read(v):
 if isinstance(v,bytes):return v
 assert v.is_file()and not v.is_symlink()
 return v.read_bytes()
def sums(d):
 return ''.join(sha(read(v))+'  '+k+'\n'for k,v in sorted(d.items())).encode()
def bundle(name,d):
 assert 'SHA256SUMS'not in d
 d['SHA256SUMS']=sums(d)
 p=dst/(name+'.zip')
 with zipfile.ZipFile(p,'x',compression=zipfile.ZIP_DEFLATED,compresslevel=6)as z:
  for k,v in sorted(d.items()):
   safe(k);b=read(v)
   assert not re.search(rb'-----BEGIN (?:RSA |EC |DSA |OPENSSH |ENCRYPTED )?'
                        rb'PRIVATE KEY-----',b),k
   info=zipfile.ZipInfo(name+'/'+k,(2027,1,1,0,0,0));info.create_system=3
   info.external_attr=(0o100755 if not isinstance(v,bytes)and os.access(v,os.X_OK)else 0o100644)<<16
   z.writestr(info,b,compress_type=zipfile.ZIP_STORED if k.startswith("base/") else zipfile.ZIP_DEFLATED,compresslevel=6)
 with zipfile.ZipFile(p)as z:
  assert len(z.namelist())==len(d)
  for k,v in d.items():assert z.read(name+'/'+k)==read(v)
 return dict(name=p.name,bytes=p.stat().st_size,sha256=sha(p.read_bytes()),members=len(d),manifestSHA=sha(d['SHA256SUMS']))
game=first/'WindStars-DryBank-Complete-Terrain-20270101'
source='e1974c08bdba785d4a2599d4f8e4ab5016b7f95a7024aced96cec6887e9bc947'
web='0422212c037701cba183826049e1f759498144af41b561bfd7d8882b89f4dd56'
def j(p):return json.loads(read(p))
def verify(d):
 assert not d.is_symlink() and d.is_dir()
 for p in d.rglob('*'):assert not p.is_symlink()
def catalog(d):return {k:sha(read(v))for k,v in items(d).items()}
verify(game);verify(second/game.name)
assert sha(read(first/'files.json'))=='5bd72a5832ad18b521ff1334e0a6ac3292bc6c7e3422991fd8e85965010eda79'
index=j(first/'files.json')
assert len(index)==121 and index==catalog(game)==catalog(second/game.name)
for name in ['source.json','build.json','launcher.json']:
 assert read(first/name)==read(second/name)==read(land/name)
assert read(first/'files.json')==read(second/'files.json')
assert read(first/'production/manifest.json')==read(second/'production/manifest.json')
src,build,launch=(j(land/k)for k in ('source.json','build.json','launcher.json'))
assert src['source']==launch['source']==build['source']==source and src['defaultOn']
assert build['manifest']==launch['web']==web and not launch['memoryOverlay']
assert launch['profile']=='R8-63-127K-DryBank-Integrated-Terrain-20270101'
assert (index['play.mjs'],index['Play-High.cmd'],index['desktop-save.mjs'])==(launch['launcher'],launch['cmd'],launch['port'])
assert b'node play.mjs --high' in read(game/'Play-High.cmd')
assert launch['profile'].encode() in read(game/'play.mjs')
assert len(items(game/'web'))==101 and len(items(game/'runtime'))==17
assets=catalog(first/'public')
assert len(assets)==70 and all(index['web/'+k]==h for k,h in assets.items())
assert old.name=='WindStars-DryBank-Integrated-Offline-20270101.zip' and old.stat().st_size==88349438
assert sha(read(old))==src['archive']=='7392383b14f97f596851025e10989291d3e9bab9e5b5e704ae6e58f4f658f04b'
with zipfile.ZipFile(old) as z:
 assert len(set(z.namelist()))==len(z.namelist())==5110 and z.testzip()is None
 for k,h in assets.items():assert sha(z.read(old.stem+'/kit/webA/runner/web/'+k))==h
assert sha(read(land/'build-land.py'))=='6e69d2a4214018d711e0d18579a4e0ab6c56c528efb215e96bb30c7ae4d59ba3'
for k,h in src['patches'].items():assert sha(read(land/k))==h
assert subprocess.check_output(['node','play.mjs','--verify'],cwd=game,text=True).strip()=='OK 101 '+web
player=items(game)
player['README.zh-CN.txt']=here/'START.zh-CN.txt'
kit={k:land/k for k in ('terrain.patch','land-pin.patch','rollback.patch','build-land.py','source.json','build.json','launcher.json')}
kit.update({k:here/k for k in ('START.zh-CN.txt','DEVELOPER.zh-CN.txt','rebuild.py')})
kit.update({'base/'+old.name:old,'files.json':first/'files.json','manifest.json':first/'production/manifest.json'})
app=bundle(game.name,player)
kit['PLAYER-SHA256SUMS']=player['SHA256SUMS']
kit['player.json']=(json.dumps(app,indent=1)+'\n').encode()
recovery=bundle('WindStars-DryBank-Terrain-Offline-20270101',kit)
print(json.dumps(dict(player=app,developer=recovery),indent=1))
