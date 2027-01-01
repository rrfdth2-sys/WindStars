"""Package the already-built direct player and a separate developer-only offline restore kit."""
from pathlib import Path,PurePosixPath
import os,json,hashlib,zipfile,sys,re,subprocess
if not __debug__:raise SystemExit('enable assertions')
os.umask(0o077)
base,game,dst=map(lambda x:Path(x).resolve(),sys.argv[1:])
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
   z.writestr(info,b,compress_type=zipfile.ZIP_DEFLATED,compresslevel=6)
 with zipfile.ZipFile(p)as z:
  assert len(z.namelist())==len(d)
  for k,v in d.items():assert z.read(name+'/'+k)==read(v)
 return dict(name=p.name,bytes=p.stat().st_size,sha256=sha(p.read_bytes()),members=len(d),manifestSHA=sha(d['SHA256SUMS']))
player=items(game);assert len(player)==121
player['README.zh-CN.txt']=here/'START.zh-CN.txt'
assert subprocess.check_output(['node','play.mjs','--verify'],cwd=game,text=True).strip()=='OK 101 '+json.loads((here/'build.json').read_bytes())['manifest']
app=bundle(game.name,player)
kit={'kit/'+p:q for p,q in items(base/'kit').items()};assert len(kit)==4217
code={'candidate/'+p:q for p,q in items(base/'source').items()if not p.startswith('coach/node_modules/')}
assert len(code)==877
launch={'launcher/'+p:q for p,q in player.items()if '/'not in p}
assert len(launch)==5
delta={'delta/'+p:here/p for p in ('preview.patch','p1-driving.patch','drive-pin.patch')}
extras={p:here/p for p in ('source.json','build.json','launcher.json','rebuild.py','DEVELOPER.zh-CN.txt')}
extras['manifest.json']=base/'production/manifest.json'
extras['executables.json']=(json.dumps(sorted(k for k,v in items(base/'kit/node_modules').items()if os.access(v,os.X_OK)))+'\n').encode()
recovery=bundle('WindStars-DryBank-Integrated-Offline-20270101',kit|code|launch|delta|extras)
print(json.dumps(dict(player=app,developer=recovery),ensure_ascii=False,indent=1))
