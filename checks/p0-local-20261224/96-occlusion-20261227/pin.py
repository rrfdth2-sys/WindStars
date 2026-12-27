"""Read-only pinning of the authorized source, Web and launcher, adapted from 91."""
import hashlib,json,os,subprocess,sys
from pathlib import Path
if not __debug__:raise SystemExit("assertions required")
os.umask(0o077)
BASE='f9ce431b961a466cb44cfa655973a391966fcc55'
SRC='87aa56313129457671257ca308a2fafa9a08ff3c3e49364aa21604533746c82f'
WEB='809381dba46ef1643a5ef86352706da4e96d5b29323122f6156e4eb4979e592a'
LAUNCH='146eb26a0792e392f69900dc202acbcd9479891db1453f606d20ef9bfc30bdbf'
RECIPE='ddb196216162d709f2f1c582aaf5440b42f73c7e8ad45ac09856a6d355d5d519'
def h(b):return hashlib.sha256(b).hexdigest()
def sha(p):return h(p.read_bytes())
def read(p):return json.loads(p.read_bytes())
def blob(p):
 b=p.read_bytes()
 return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
def put(p,b):
 p.parent.mkdir(exist_ok=True,parents=True)
 with p.open('xb') as f:f.write(b)
def tree(items):
 d=hashlib.sha256()
 for k in sorted(items,key=lambda n:n.encode()):d.update(k.encode()+b'\0'+items[k]+b'\0')
 return d.hexdigest()
def files(path):return {str(p.relative_to(path)):p.read_bytes() for p in path.rglob('*') if p.is_file() and 'node_modules' not in p.parts}
def manifest(items):return json.dumps([dict(name=k,bytes=len(v),sha256=h(v)) for k,v in sorted(items.items())],separators=(',',':')).encode()
here=Path(__file__).resolve().parent
old,out=map(lambda s:Path(s).resolve(),sys.argv[1:3])
mode=sys.argv[3]
assert mode == 'inputs' and not out.exists()
root=old/'base'
runner0=old/'original/runner'
pin=read(root/'web-coach.json')
assert blob(root/'web-coach.json')=='701742a4e5f951a794fc3682a9640c42132962a1'
assert blob(root/'source.json')=='c6583b6f69329d4a636e8379b3397f806463bdaf'
assert sha(root/'recipe.json')==pin['recipe']==RECIPE
cfg=read(root/'recipe.json')
flags=cfg['flags'].copy()
assert flags==pin['allowList'] and len(flags)==34
orig=files(runner0/'web')
assert len(orig)==100 and h(manifest(orig))==sha(root/'web.manifest.json')==pin['manifest']['sha256']==WEB
assert sha(root/'play.mjs')==sha(runner0/'play.mjs')==LAUNCH
subprocess.run(['node',str(runner0/'play.mjs'),'--verify'],check=True)
src=root/'coach'
base=files(src)
assert len(base)==849 and tree(base)==pin['source']==cfg['result']['sha256']==SRC
assert {k:h(v) for k,v in base.items()}==read(root/'source.manifest.json')
fixed=files(root/'fixed')
assert len(fixed)==70 and all(orig[k]==v for k,v in fixed.items())
runtime=files(root/'runtime')
assert len(runtime)==17 and runtime==files(runner0/'runtime')
resources=read(root/'resources.json')
for k,v in resources.items():assert sha(root/v['file'] if 'file' in v else root/'fixed'/v['existingWeb'])==v['sha256'],k
mod=root/'node_modules'
for k,v in cfg['versions'].items():assert read(mod/k/'package.json')['version']==v
for k,v in cfg['pinnedThree'].items():assert sha(mod/'three'/k)==v
out.mkdir()
report=dict(commit=BASE,mode=mode,baseline=SRC,original=WEB,launcher69=LAUNCH,recipe=RECIPE,sourceFiles=len(base),fixed=len(fixed),
 runtime=len(runtime),bindings=len(resources),versions=cfg['versions'],threePins=len(cfg['pinnedThree']),flags=len(flags),
 originalBytes=sum(map(len,orig.values())),originalFiles=len(orig),originalCLI=True,
 sourceReceiptBlob=blob(root/'source.json'),webReceiptBlob=blob(root/'web-coach.json'),
 scope='Web only. No reconstruction of private field or REC, no signing, release or installation.')
def finish():
 put(out/'result.json',(json.dumps(report,indent=2)+'\n').encode())
 print(json.dumps(report),flush=True)
if mode=='inputs':
 finish();sys.exit(0)
