"""Rebuild only production Web assets against the existing verified 69 inputs. Never write through a link."""
import hashlib,json,os,subprocess,sys
from pathlib import Path
if not __debug__:raise SystemExit("assertions required")
os.umask(0o077)
BASE='f9ce431b961a466cb44cfa655973a391966fcc55'
SRC='87aa56313129457671257ca308a2fafa9a08ff3c3e49364aa21604533746c82f'
WEB='809381dba46ef1643a5ef86352706da4e96d5b29323122f6156e4eb4979e592a'
LAUNCH='146eb26a0792e392f69900dc202acbcd9479891db1453f606d20ef9bfc30bdbf'
RECIPE='ddb196216162d709f2f1c582aaf5440b42f73c7e8ad45ac09856a6d355d5d519'
FLAG='VITE_WS_PRIVATE_P0_STATIC91'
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
assert mode in ('inputs','on','off','reverse') and not out.exists()
root=old/'base'
runner0=old/'original/runner'
pin=read(root/'web-coach.json')
assert blob(root/'web-coach.json')=='701742a4e5f951a794fc3682a9640c42132962a1'
assert blob(root/'source.json')=='c6583b6f69329d4a636e8379b3397f806463bdaf'
assert sha(root/'recipe.json')==pin['recipe']==RECIPE
cfg=read(root/'recipe.json')
flags=cfg['flags'].copy()
assert flags==pin['allowList'] and len(flags)==34 and FLAG not in flags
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
patch=here/'static91.patch'
code=out/'coach'
for k,v in base.items():
 dst=code/k
 dst.parent.mkdir(exist_ok=True,parents=True)
 if k in ('src/main.ts','src/cartography/miner-lanterns.ts'):put(dst,v)
 else:os.link(src/k,dst)
# Give Vite an isolated temporary directory even when the dependencies are shared.
(code/'node_modules').mkdir()
for module in mod.iterdir():
 if not module.name.startswith('.'): (code/'node_modules'/module.name).symlink_to(module)
def apply(reverse):
 cmd=['git','apply','--unidiff-zero']+(['-R'] if reverse else [])
 for opt in (['--check'],[]):subprocess.run([*cmd,*opt,str(patch)],cwd=code,check=True)
apply(False)
updated=files(code)
changes=sorted(k for k in base.keys()|updated.keys() if base.get(k)!=updated.get(k))
assert 'src/world/p0-static91.ts' in changes and set(changes)<={'src/world/p0-static91.ts','src/main.ts','src/cartography/miner-lanterns.ts'},changes
apply(True)
assert files(code)==base and files(src)==base
if mode!='reverse':
 apply(False)
 assert files(code)==updated
if mode=='on':flags[FLAG]='1'
snapshot=files(code)
district=root/'inputs/field-habitat-v1/districts.json'
flora=root/'inputs/flora.json'
env=dict(PATH=os.environ['PATH'],HOME=str(out),NODE_ENV='production',WS_M02_DISTRICTS=str(district),
 WS_M02_DISTRICT_SHA256=sha(district),WS_M02_PUBLIC=str(root/'fixed'),WS_PRIVATE_C03_MODEL=str(root/'fixed/liora.glb'),
 WS_U01_FLORA_INSTANCES=str(flora),WS_U01_FLORA_SHA256=sha(flora),WS_U01_RETURN_COLD=sha(root/'fixed/v01f/return-closed.json'),
 WS_M02_SHAFT_PIN=sha(root/'fixed/v01f/ridge-tide-site.json'),WS_U01_RETURN_MOUTH_PILOT='lap')
for k in 'M02_UNIFIED M02_DUAL M02_THROUGH U01_JOINT U01_G U01_REGIONAL U01_NORTH U01_SIGHT U01_V2_COPY U01_G_MANUAL_LIFT U01_G_S43'.split():
 env['WS_'+k]='1'
env.update(flags)
assert subprocess.check_output(['node','-v'],env=env).decode().strip()==pin['node']=='v24.24.0'
if mode=='on':
 subprocess.run(['node',str(mod/'typescript/bin/tsc'),'--noEmit'],cwd=code,env=env,check=True)
runner=out/'runner'
web=runner/'web'
js="""import {build} from 'vite';import {resolve} from 'node:path';
await build({configFile:resolve('vite.m02-world.config.ts'),mode:'production',logLevel:'warn',
 build:{outDir:process.argv[1],copyPublicDir:false,emptyOutDir:false}});"""
subprocess.run(['node','--input-type=module','-e',js,str(web)],cwd=code,env=env,check=True)
for rootdir,ref,dst in [(root/'fixed',fixed,web),(root/'runtime',runtime,runner/'runtime')]:
 for k in ref:
  (dst/k).parent.mkdir(exist_ok=True,parents=True);os.link(rootdir/k,dst/k)
items=files(web)
raw=manifest(items)
put(out/'manifest.json',raw)
same=sum(orig.get(k)==b for k,b in items.items())
assert all(items[k]==v for k,v in fixed.items())
assert len(items)==100 and files(runner/'runtime')==runtime
if mode=='on':
 assert h(raw)!=WEB and same>=70
 assert any(b'p0-91/' in b for k,b in items.items() if k.endswith('.js'))
else:assert items==orig and h(raw)==WEB
buf=(root/'play.mjs').read_bytes()
if mode=='on':buf=buf.replace(WEB.encode(),h(raw).encode()).replace(b'R8-69',b'R8-69-P0-91')
put(runner/'play.mjs',buf)
subprocess.run(['node',str(runner/'play.mjs'),'--verify'],env=env,check=True)
assert files(code)==snapshot and files(src)==base and files(runner0/'web')==orig
report.update(patch=sha(patch),patchBytes=patch.stat().st_size,changed=changes,inverse=True,flags=len(flags),
 source=tree(snapshot),filesAfter=len(snapshot),web=h(raw),webCount=len(items),webBytes=sum(map(len,items.values())),
 sameWeb=same,launcher=sha(runner/'play.mjs'),verified=True,typechecked=mode=='on',originalIntact=True,identical=items==orig)
finish()
