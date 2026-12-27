"""Compile the production JS/CSS against verified, already-clean 69 Web files. No asset generation."""
from prepare import *
import subprocess
here=Path(__file__).resolve().parent
root,out=map(lambda v:Path(v).resolve(),sys.argv[1:3])
mode=sys.argv[3] if len(sys.argv)>3 else 'original'
assert mode in ['original','off','on'] and not out.exists()
assert sha(root/'recipe.json')==RECIPE and sha(root/'web.manifest.json')==WEB
cfg=read(root/'recipe.json')
flags=cfg['flags'].copy()
assert len(flags)==34 and flags==read(root/'web-coach.json')['allowList']
assert sha(root/'play.mjs')==LAUNCH
src=root/'coach'
def inventory(path): return {str(f.relative_to(path)):f.read_bytes() for f in path.rglob('*') if f.is_file() and 'node_modules' not in f.parts}
base=inventory(src)
assert len(base)==849 and tree(base)==SRC
orig=read(root/'web.manifest.json')
fixed=inventory(root/'fixed')
assert len(fixed)==70 and {k:h(v) for k,v in fixed.items()}=={x['name']:x['sha256'] for x in orig if not x['name'].startswith('assets/') and x['name']!='index.html'}
for k,v in read(root/'resources.json').items():
    assert sha(root/v['file'] if 'file' in v else root/'fixed'/v['existingWeb'])==v['sha256'],k
mod=root/'node_modules'
for k,v in cfg['versions'].items():assert read(mod/k/'package.json')['version']==v
for k,v in cfg['pinnedThree'].items():assert sha(mod/'three'/k)==v
out.mkdir()
code=out/'coach'
code.mkdir()
for k in base:
    dst=code/k
    dst.parent.mkdir(parents=True,exist_ok=True)
    os.link(src/k,dst)
(code/'node_modules').symlink_to(mod)
change=[]
if mode!='original':
    subprocess.run(['python3',str(here/'overlay.py'),str(code),mode],check=True)
    if mode=='on': flags['WS_M02_UNIFIED_RIDER_SPEED']='1'
snapshot=inventory(code)
change=sorted(k for k in base.keys()|snapshot.keys() if base.get(k)!=snapshot.get(k))
assert tree(inventory(src))==SRC
if mode=='on':
    original=read(out.parent/'off'/'result.json')
    assert original['web']==WEB and original['mode']=='off' and original['count']==849
district=root/'inputs/field-habitat-v1/districts.json'
flora=root/'inputs/flora.json'
env=dict(PATH=os.environ['PATH'],HOME=str(out),NODE_ENV='production',WS_M02_DISTRICTS=str(district),
 WS_M02_DISTRICT_SHA256=sha(district),WS_M02_PUBLIC=str(root/'fixed'),WS_PRIVATE_C03_MODEL=str(root/'fixed/liora.glb'),
 WS_U01_FLORA_INSTANCES=str(flora),WS_U01_FLORA_SHA256=sha(flora),WS_U01_RETURN_COLD=sha(root/'fixed/v01f/return-closed.json'),
 WS_M02_SHAFT_PIN=sha(root/'fixed/v01f/ridge-tide-site.json'),WS_U01_RETURN_MOUTH_PILOT='lap')
for k in 'M02_UNIFIED M02_DUAL M02_THROUGH U01_JOINT U01_G U01_REGIONAL U01_NORTH U01_SIGHT U01_V2_COPY U01_G_MANUAL_LIFT U01_G_S43'.split():
    env['WS_'+k]='1'
env.update(flags)
assert subprocess.check_output(['node','-v'],env=env).decode().strip()=='v24.24.0'
runner=out/'runner'
web=runner/'web'
js="""import {build} from 'vite';import {resolve} from 'node:path';
await build({configFile:resolve('vite.m02-world.config.ts'),mode:'production',logLevel:'warn',
 build:{outDir:process.argv[1],copyPublicDir:false,emptyOutDir:false}});"""
subprocess.run(['node','--input-type=module','-e',js,str(web)],cwd=code,env=env,check=True)
for k in fixed:
    (web/k).parent.mkdir(exist_ok=True,parents=True)
    os.link(root/'fixed'/k,web/k)
for k in inventory(root/'runtime'):
    (runner/'runtime'/k).parent.mkdir(exist_ok=True,parents=True)
    os.link(root/'runtime'/k,runner/'runtime'/k)
items=inventory(web)
manifest=[dict(name=k,bytes=len(items[k]),sha256=h(items[k])) for k in sorted(items)]
raw=json.dumps(manifest,separators=(',',':')).encode()
put(out/'manifest.json',raw)
same=sum(x in orig for x in manifest)
print('Web',mode,len(items),sum(len(b) for b in items.values()),same,h(raw),flush=True)
assert len(items)==100 and all(items[k]==v for k,v in fixed.items())
if mode!='on': assert raw==(root/'web.manifest.json').read_bytes()
else: assert h(raw)!=WEB and same>=70 and items[next(k for k in items if k.endswith('.css'))] and any('目标车速'.encode() in b and b'm02SpeedPanel' in b for k,b in items.items() if k.endswith('.js'))
buf=(root/'play.mjs').read_bytes()
if mode=='on': buf=buf.replace(WEB.encode(),h(raw).encode()).replace(b'R8-69',b'R8-69-M02-52')
put(runner/'play.mjs',buf)
subprocess.run(['node',str(runner/'play.mjs'),'--verify'],env=env,check=True)
assert tree(inventory(src))==SRC and inventory(code)==snapshot
result=dict(mode=mode,original=SRC,source=tree(snapshot),count=len(snapshot),changed=change,
 flags=len(flags),web=h(raw),files=len(manifest),bytes=sum(x['bytes'] for x in manifest),fixed=70,same=same,
 launcher=h(buf),identicalTo69=raw==(root/'web.manifest.json').read_bytes(),
 modifiedWeb=[x['name'] for x in manifest if x not in orig],launcherVerified=True)
put(out/'result.json',(json.dumps(result,indent=2)+'\n').encode())
print(json.dumps(result),flush=True)
