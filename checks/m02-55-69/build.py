"""Build an isolated private preview from verified 53. Hard-linked reference files are read-only."""
import hashlib, json, os, re, subprocess, sys
from pathlib import Path
if not __debug__: raise SystemExit('assertions required')
os.umask(0o077)
def h(b):return hashlib.sha256(b).hexdigest()
def read(p):return json.loads(p.read_bytes())
def sha(p):return h(p.read_bytes())
def put(p,b):
    p.parent.mkdir(parents=True,exist_ok=True)
    with p.open('xb') as f:f.write(b)
def inventory(path):
    return {str(p.relative_to(path)):p.read_bytes() for p in path.rglob('*') if p.is_file() and 'node_modules' not in p.parts}
def tree(items):
    d=hashlib.sha256()
    for k in sorted(items,key=lambda key:key.encode()):d.update(k.encode()+b'\0'+items[k]+b'\0')
    return d.hexdigest()
def manifest(items):
    return json.dumps([dict(name=k,bytes=len(v),sha256=h(v)) for k,v in sorted(items.items())],separators=(',',':')).encode()
def normalize(items):
    names={k:re.sub(r'-[a-zA-Z0-9_-]{8}\.(js|css)$',r'.\1',k) for k in items}
    assert len(set(names.values()))==100
    normalized={}
    for k,v in items.items():
        if k.endswith(('.js','.html')):
            for old,new in names.items():
                if old!=new:v=v.replace(Path(old).name.encode(),Path(new).name.encode())
        normalized[names[k]]=v
    return normalized

old,prior,out=map(lambda x:Path(x).resolve(),sys.argv[1:4])
enabled=sys.argv[4:] == ['--on']
assert enabled or sys.argv[4:] == ['--off']
here=Path(__file__).parent.resolve()
assert not out.exists()
root=old/'base'
PIN53='70b745f2b2eba2585522f627b307183d5fc98a9eb9adb89a76a8b76af300f5d4'
PIN69='809381dba46ef1643a5ef86352706da4e96d5b29323122f6156e4eb4979e592a'
assert sha(root/'recipe.json')=='ddb196216162d709f2f1c582aaf5440b42f73c7e8ad45ac09856a6d355d5d519'
assert sha(prior/'runner/play.mjs')=='bead7d72fe92abfe74744451ef57219c15cf0ce041a76d2fa679465ac68ae4ad'
src=prior/'coach'
base=inventory(src)
oldWeb=inventory(prior/'runner/web')
assert tree(base)=='cb1ef60aab8a34835216b697807cf6ab1b2d7898dcdc26ad1f7a56974d59b797'
assert len(base)==849 and h(manifest(oldWeb))==sha(prior/'manifest.json')==PIN53
assert sha(root/'web.manifest.json')==sha(old/'release/off/manifest.json')==PIN69
for folder in [old/'release/off',prior]:
    subprocess.run(['node',str(folder/'runner/play.mjs'),'--verify'],check=True)
cfg=read(root/'recipe.json')
flags=cfg['flags'].copy()
assert len(flags)==34 and flags==read(root/'web-coach.json')['allowList']
flags['WS_M02_UNIFIED_RIDER_SPEED']='1'
fixed=inventory(root/'fixed')
assert len(fixed)==70 and all(oldWeb[k]==v for k,v in fixed.items())
for k,v in read(root/'resources.json').items():
    assert sha(root/v['file'] if 'file' in v else root/'fixed'/v['existingWeb'])==v['sha256'],k
mod=root/'node_modules'
for k,v in cfg['versions'].items():assert read(mod/k/'package.json')['version']==v
for k,v in cfg['pinnedThree'].items():assert sha(mod/'three'/k)==v
out.mkdir()
code=out/'coach'

edited={}
if enabled:
    flags['WS_M02_PRIVATE_DRY_GROUND']='1'
    # Apply a small git-style source diff in a separate scratch tree, with
    # no links to the three files being edited. Every other path is linked.
    changes=['src/main.ts','src/cartography/m02-world-ride.ts','vite.m02-world.config.ts']
    for k in changes:
        put(code/k,base[k])
    patch=(here/'overlay.patch').read_bytes()
    subprocess.run(['git','apply','--check','-'],cwd=code,input=patch,check=True)
    subprocess.run(['git','apply','-'],cwd=code,input=patch,check=True)
    for k in changes:
        edited[k]=(code/k).read_bytes()
        assert edited[k]!=base[k]
    for name in ['m02-dry-step.ts']:
        k='src/cartography/'+name
        assert k not in base
        put(code/k,(here/name).read_bytes())
        edited[k]=(code/k).read_bytes()
for k in base:
    if k in edited:continue
    dst=code/k
    dst.parent.mkdir(parents=True,exist_ok=True)
    os.link(src/k,dst)
(code/'node_modules').symlink_to(mod)
snapshot=inventory(code)
assert snapshot==base|edited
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
raw=manifest(items)
put(out/'manifest.json',raw)

assert len(items)==100 and ((h(raw)!=PIN53) if enabled else (items==oldWeb and h(raw)==PIN53))
same=sum(oldWeb.get(k)==b for k,b in items.items())
a,b=normalize(oldWeb),normalize(items)
assert set(a)==set(b)
changed=sorted(k for k in a if a[k]!=b[k])
assert all(k.endswith('.js') for k in changed),changed
assert all(items[k]==fixed[k] for k in fixed)
buf=(prior/'runner/play.mjs').read_bytes()
if enabled:buf=buf.replace(PIN53.encode(),h(raw).encode()).replace(b'R8-69-M02-53',b'R8-69-M02-55')
put(runner/'play.mjs',buf)
subprocess.run(['node',str(runner/'play.mjs'),'--verify'],env=env,check=True)
assert inventory(src)==base and inventory(code)==snapshot and inventory(prior/'runner/web')==oldWeb
assert inventory(prior/'runner/runtime')==inventory(runner/'runtime')
audit=dict(status='PASS',privateGround=enabled,reference=PIN53,off69=PIN69,baseSource=tree(base),source=tree(snapshot),flags=len(flags),
  changedSource={k:h(v) for k,v in edited.items()},files=len(items),web=h(raw),launcher=h(buf),unchangedFiles=same,
  contentChanges=changed,static=len(fixed),runtime=len(inventory(runner/'runtime')),unchanged53=True,launcherVerified=True)
put(out/'result.json',(json.dumps(audit,indent=2)+'\n').encode())
print(json.dumps(audit))
