"""Content-locked scratch build of a recovered R8-69. Does not edit the upstream build or accept substituted payloads."""
from pathlib import Path
from zipfile import ZipFile
import hashlib,json,sys,os,subprocess,shutil,time
assert __debug__
os.umask(0o077)
SZIP='7a2f9466734facf28ea540f55ecccec07e39c3a18a63ed7cb4f1300f55234170'
WZIP='0c039de41eeb90444675a22a5985cf91869a28508239317f54dae5fe69698671'
SOURCE='87aa56313129457671257ca308a2fafa9a08ff3c3e49364aa21604533746c82f'
WEB='809381dba46ef1643a5ef86352706da4e96d5b29323122f6156e4eb4979e592a'
LOCK='42709e94cc046b50e3cc48bd459e8b8b19d0668e77df05e8fe71bee9c64de30f'
sha=lambda x:hashlib.sha256(x).hexdigest()
def load(f):return json.loads(f.read_bytes())
def write(f,t):f.write_text(json.dumps(t,indent=1,ensure_ascii=False)+'\n')
def inventory(d):
 return {f.relative_to(d).as_posix():f.read_bytes()for f in d.rglob('*') if f.is_file() and 'node_modules'not in f.relative_to(d).parts}
def digest(d):
 h=hashlib.sha256()
 for k,v in sorted(d.items()):h.update(k.encode()+b'\0'+v+b'\0')
 return h.hexdigest()
def manifest(d):
 a=[dict(name=k,bytes=len(v),sha256=sha(v))for k,v in sorted(d.items())]
 return sha(json.dumps(a,separators=(',',':'),ensure_ascii=False).encode())
def put(f,b):
 f.parent.mkdir(parents=True,exist_ok=True)
 with f.open('xb') as h:h.write(b)
def fixed(n):return n not in ['index.html','sw.js']and not n.startswith('assets/')
def unpack(sp,wp,deps,d):
 assert not d.exists()and sha(sp.read_bytes())==SZIP and sha(wp.read_bytes())==WZIP
 assert subprocess.check_output(['node','-v']).strip()==b'v24.24.0'
 assert sha((deps.parent/'package-lock.json').read_bytes())==LOCK
 with ZipFile(sp)as ss,ZipFile(wp)as ww:
  assert ss.testzip()==ww.testzip()==None
  assert len(ss.namelist())==len(set(ss.namelist()))==859
  assert len(ww.namelist())==len(set(ww.namelist()))==129
  def table(z,p):
   assert all(n.startswith(p) and '..'not in Path(n).parts and '\\'not in n and not n.startswith('/') for n in z.namelist())
   return {n[len(p):]:z.read(n) for n in z.namelist()}
  s,w=table(ss,'WindStars-R8-69-Source849/'),table(ww,'WindStars-R8-69/')
 code={k[6:]:v for k,v in s.items()if k.startswith('coach/')}
 web={k[4:]:v for k,v in w.items()if k.startswith('web/')}
 assert digest(code)==SOURCE and len(code)==849 and sha(code['package-lock.json'])==LOCK
 assert len(web)==100 and manifest(web)==WEB
 assert {k:sha(v)for k,v in code.items()}==json.loads(s['source.manifest.json'])
 assert json.loads(s['web.manifest.json'])==[dict(name=k,bytes=len(v),sha256=sha(v)) for k,v in sorted(web.items())]
 for k,ref in [('source.json','c6583b6f69329d4a636e8379b3397f806463bdaf'),('web-coach.json','701742a4e5f951a794fc3682a9640c42132962a1')]:
  assert hashlib.sha1(b'blob '+str(len(s[k])).encode()+b'\0'+s[k]).hexdigest()==ref
 rec=json.loads(s['recipe.json'])
 assert len(rec['flags'])==34 and rec['flags']==json.loads(s['web-coach.json'])['allowList']
 for k,h in rec['pinnedThree'].items():assert sha((deps/'three'/k).read_bytes())==h
 for k,v in rec['versions'].items():
  f=deps/k/'package.json'
  if k=='@napi-rs/canvas' and not f.exists():
   f=Path(subprocess.check_output(['node','-p','require.resolve("@napi-rs/canvas/package.json")']).decode().strip())
  assert load(f)['version']==v,(k,v)
 for n,x in json.loads(s['resources.json']).items():
  assert sha(s[x['file']]if 'file'in x else web[x['existingWeb']])==x['sha256']
 assert sum(fixed(k)for k in web)==70
 for k,v in s.items():put(d/k,v)
 for k,v in w.items():put(d/'runner'/k,v)
 for k in web:
  if fixed(k):
   target=d/'public'/k;target.parent.mkdir(exist_ok=True,parents=True);os.link(d/'runner/web'/k,target)
 (d/'coach/node_modules').symlink_to(deps,target_is_directory=True)
 record=subprocess.check_output(['node','play.mjs','--verify'],cwd=d/'runner').decode().strip()
 assert WEB in record,record
 print('verified',len(code),len(web),record,flush=True)
 write(d/'recovery.json',dict(source=SOURCE,web=WEB,sourceFiles=len(code),entryFiles=len(web),sourceZip=SZIP,webZip=WZIP,
  locked=LOCK,recipe=sha(s['recipe.json']),versions=rec['versions'],flags=len(rec['flags']),three=len(rec['pinnedThree']),
  resources=len(json.loads(s['resources.json'])),fixed=sum(fixed(k)for k in web),verify=record))
if __name__=='__main__':unpack(*(Path(p).resolve()for p in sys.argv[1:]))
