"""Independent CSS-only M02-53 build on the verified M02-52 output. No writes to linked originals."""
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
old,out=map(lambda x:Path(x).resolve(),sys.argv[1:])
assert not out.exists()
root=old/'base'
prior=old/'release/on'
off=old/'release/off'
PIN52='4056bc3b7dd841edbe46e3c5bf16a7adb9cea1ab195468c9de1fcfcef7634069'
PIN69='809381dba46ef1643a5ef86352706da4e96d5b29323122f6156e4eb4979e592a'
assert sha(root/'recipe.json')=='ddb196216162d709f2f1c582aaf5440b42f73c7e8ad45ac09856a6d355d5d519'
assert sha(prior/'runner/play.mjs')=='fd7df2aba0a151cf6eec99a76c5775e3deb85143d10b5b3f32e0b7a977b137d2'
src=prior/'coach'
base=inventory(src)
oldWeb=inventory(prior/'runner/web')
assert tree(base)=='433b67058b4fe7fd185d281794b5307542eb8ff782c6cef1549f3f7084cfe50b'
assert len(base)==849 and h(manifest(oldWeb))==sha(prior/'manifest.json')==PIN52
assert h(manifest(inventory(off/'runner/web')))==h(manifest(inventory(old/'original/runner/web')))==sha(root/'web.manifest.json')==PIN69
for folder in [off,prior]:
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
css='src/style.css'
delta=Path(__file__).with_name('rail.css').read_bytes()
assert h(base[css])=='33cb9fd4e41307b80e5aa20bb24bceb365b6e71a0f20fab3dfebf79b6cd9a8ef'
for k,v in base.items():
    dst=code/k
    dst.parent.mkdir(parents=True,exist_ok=True)
    if k==css:put(dst,v+b'\n'+delta)
    else:os.link(src/k,dst)
(code/'node_modules').symlink_to(mod)
snapshot=inventory(code)
assert [k for k in base if base[k]!=snapshot[k]]==[css]
assert snapshot[css].removesuffix(b'\n'+delta)==base[css]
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
assert len(items)==100 and h(raw) not in {PIN52,PIN69}
same=sum(oldWeb.get(k)==b for k,b in items.items())
a,b=normalize(oldWeb),normalize(items)
assert set(a)==set(b)
changed=[k for k in a if a[k]!=b[k]]
assert changed==['assets/index.css'],changed
assert all(items[k]==fixed[k] for k in fixed)
buf=(prior/'runner/play.mjs').read_bytes().replace(PIN52.encode(),h(raw).encode()).replace(b'R8-69-M02-52',b'R8-69-M02-53')
put(runner/'play.mjs',buf)
subprocess.run(['node',str(runner/'play.mjs'),'--verify'],env=env,check=True)
assert inventory(src)==base and inventory(code)==snapshot and inventory(prior/'runner/web')==oldWeb
assert inventory(prior/'runner/runtime')==inventory(runner/'runtime')
audit=dict(status='PASS',reference=PIN52,offAndOriginal=PIN69,baseSource=tree(base),source=tree(snapshot),flags=len(flags),
    changedSource=[css],delta=h(delta),identicalSource=len(base)-1,files=len(items),web=h(raw),launcher=h(buf),unchangedFiles=same,
    referencesOnly=len(items)-same-1,contentChanges=changed,addedCssBytes=len(b[changed[0]])-len(a[changed[0]]),
    static=len(fixed),runtime=len(inventory(runner/'runtime')),normalizedJS=sum(k.endswith('.js') for k in a),
    unchangedOriginal69AndOff=True,unchanged52=True,launcherVerified=True)
put(out/'result.json',(json.dumps(audit,indent=2)+'\n').encode())
print(json.dumps(audit))
