"""Recover only already archived Web identities. No package creation or change to host/build tools."""
from pathlib import Path
import hashlib,sys,json,os,zipfile,subprocess
if not __debug__: raise SystemExit('assertions required')
os.umask(0o077)
H=Path(__file__).resolve().parent.parent
root,pack,deps,canvas,out=map(lambda x:Path(x).resolve(),sys.argv[1:])
def h(x):return hashlib.sha256(x).hexdigest()
def get(x):return json.loads(x.read_bytes())
def sha(x):return h(x.read_bytes())
def inv(files):
    v=hashlib.sha256()
    for k in sorted(files,key=lambda n:n.encode()):
        v.update(k.encode()+b'\0'+files[k].read_bytes()+b'\0')
    return v.hexdigest()
def new(p,b):
    p.parent.mkdir(exist_ok=True,parents=True)
    with p.open('xb') as f:f.write(b)
def link(p,source):
    p.parent.mkdir(exist_ok=True,parents=True)
    os.link(source,p)
def inside(name):
    return not name.startswith('/') and '..' not in Path(name).parts
assert sha(pack)=='0c039de41eeb90444675a22a5985cf91869a28508239317f54dae5fe69698671'
assert sha(root/'recipe.json')=='ddb196216162d709f2f1c582aaf5440b42f73c7e8ad45ac09856a6d355d5d519'
recipe=get(root/'recipe.json')
for k,v in recipe['versions'].items():
    assert get((canvas if k=='@napi-rs/canvas' else deps/k)/'package.json')['version']==v,k
for k,v in recipe['pinnedThree'].items():assert sha(deps/'three'/k)==v
orig=get(root/'source.manifest.json')
assert len(orig)==849 and all(inside(k) for k in orig)
base={k:root/'coach'/k for k in orig}
assert {k:sha(p) for k,p in base.items()}==orig and inv(base)=='87aa56313129457671257ca308a2fafa9a08ff3c3e49364aa21604533746c82f'
assert sha(root/'web.manifest.json')=='809381dba46ef1643a5ef86352706da4e96d5b29323122f6156e4eb4979e592a'
manifest=get(root/'web.manifest.json')
assert len(manifest)==100 and len(recipe['flags'])==34
if not out.exists():out.mkdir()
else:assert set(v.name for v in out.iterdir())=={'83','runtime','fixed'} and not (out/'83/WindStars-R8-83').exists()
z=zipfile.ZipFile(pack)
def zread(k):return z.read('WindStars-R8-69/'+k)
launcher=zread('play.mjs')
assert h(launcher)=='146eb26a0792e392f69900dc202acbcd9479891db1453f606d20ef9bfc30bdbf'
runtime={k.split('/',1)[1]:z.read(k) for k in z.namelist() if k.startswith('WindStars-R8-69/runtime/')}
assert len(runtime)==17
for k,b in runtime.items():
    assert inside(k)
    if (out/k).exists():assert (out/k).read_bytes()==b
    else:new(out/k,b)
for d in manifest:
    k=d['name'];data=zread('web/'+k)
    assert inside(k) and len(data)==d['bytes'] and h(data)==d['sha256']
    if not k.startswith('assets/') and k!='index.html':
        if (out/'fixed'/k).exists():assert (out/'fixed'/k).read_bytes()==data
        else:new(out/'fixed'/k,data)
resources=get(root/'resources.json')
assert len(resources)==5
for k,v in resources.items():
    p=root/v['file'] if 'file' in v else out/'fixed'/v['existingWeb']
    assert sha(p)==v['sha256']
fixed=[p.relative_to(out/'fixed') for p in (out/'fixed').rglob('*') if p.is_file()]
assert len(fixed)==70
district=root/'inputs/field-habitat-v1/districts.json'
flora=root/'inputs/flora.json'
env={'PATH':os.environ['PATH'],'HOME':str(out),'NODE_ENV':'production','WS_M02_DISTRICTS':str(district),
     'WS_M02_DISTRICT_SHA256':sha(district),'WS_M02_PUBLIC':str(out/'fixed'),'WS_PRIVATE_C03_MODEL':str(out/'fixed/liora.glb'),'WS_U01_FLORA_INSTANCES':str(flora),
     'WS_U01_FLORA_SHA256':sha(flora),'WS_U01_RETURN_COLD':sha(out/'fixed/v01f/return-closed.json'),
     'WS_M02_SHAFT_PIN':sha(out/'fixed/v01f/ridge-tide-site.json'),'WS_U01_RETURN_MOUTH_PILOT':'lap'}
for k in 'M02_UNIFIED M02_DUAL M02_THROUGH U01_JOINT U01_G U01_REGIONAL U01_NORTH U01_SIGHT U01_V2_COPY U01_G_MANUAL_LIFT U01_G_S43'.split():
    env['WS_'+k]='1'
flags=recipe['flags'].copy()
results=[]
for idx,patch,pin,src,web,play in [
    ('83','motion-on-69.patch','da1506976905812017968e651172b798e0d58df65943e4570300b85e9ed4bd3d','8e778eaaf8fd7584e9e202a3eb21ce3e5d0cb812aa0a0df8ccd4735f12fcf433','21f94fd8d7e279ea0140755b1c459b9f6f659c8ec830a925b1d45ca50d484484','cc910f7a4ddcfb309dc9e33370ec793102057cbf6a648fa16e1fba5c45c0c090'),
    ('85','cabin-on-83.patch','e68809593b3605faccb21384f4b31e066444aadf44c9afdf3a2a4012abacb8fa','f756510e662f79334c4574245ee3b8e339555c117328c50d3c8499848f257a2f','c38473ffcd8e8e2d63ac82e57908296b4c81cf4928c32fff820eec01b61f9754','74636e77a3f098b42e6fe417f2eec1a813604585810327d8b762460331e9a5b8')]:
    p=H/(idx+'-r8')/patch
    assert sha(p)==pin
    work=out/idx
    code=work/'coach'
    first=not code.exists()
    if first:
        for k,v in base.items():link(code/k,v)
    for opt in ([['--check'],[]] if first else []):
        subprocess.run(['git','apply','--whitespace=error-all',*opt,'-'],input=p.read_bytes(),cwd=code,check=True)
    files={v.relative_to(code).as_posix():v for v in code.rglob('*') if 'node_modules' not in v.parts and v.is_file()}
    assert len(files)==850 and inv(files)==src
    assert inv(base)==(results[-1]["source"] if results else "87aa56313129457671257ca308a2fafa9a08ff3c3e49364aa21604533746c82f")
    base=files
    mod=code/'node_modules';mod.mkdir(exist_ok=True)
    for dep in (deps.iterdir() if first else []):
        if not dep.name.startswith('.') and dep.name!='@napi-rs':(mod/dep.name).symlink_to(dep.resolve())
    if first:(mod/'@napi-rs').mkdir()
    if first:(mod/'@napi-rs/canvas').symlink_to(canvas)
    flags['VITE_WS_PRIVATE_P0_'+('MOTION_83' if idx=='83' else 'CABIN_85')]='1'
    if idx=='85':assert flags==get(H/'85-r8/production.json')['allowList']
    print('source verified',idx,src,len(flags),flush=True)
    runner=work/('WindStars-R8-'+idx)
    dst=runner/'web'
    js="""import {build} from 'vite';import {resolve} from 'node:path';
await build({configFile:resolve('vite.m02-world.config.ts'),mode:'production',logLevel:'warn',
 build:{outDir:process.argv[1],copyPublicDir:false,emptyOutDir:false}});"""
    subprocess.run(['node','--input-type=module','-e',js,str(dst)],cwd=code,env={**env,**flags},check=True)
    for k in fixed:link(dst/k,out/'fixed'/k)
    for k in runtime:link(runner/k,out/k)
    buf=launcher.replace(b'R8-69',('R8-'+idx).encode()).replace(sha(root/'web.manifest.json').encode(),web.encode())
    assert h(buf)==play
    new(runner/'play.mjs',buf)
    items=[dict(name=v.relative_to(dst).as_posix(),bytes=v.stat().st_size,sha256=sha(v)) for v in sorted(dst.rglob('*')) if v.is_file()]
    items.sort(key=lambda x:x['name'])
    raw=json.dumps(items,separators=(',',':')).encode()
    new(work/'manifest.json',raw)
    print('Web:',len(items),sum(d['bytes'] for d in items),h(raw),flush=True)
    assert h(raw)==web and len(items)==100
    subprocess.run(['node',str(runner/'play.mjs'),'--verify'],env=env,check=True)
    assert inv(files)==src
    results.append(dict(version=idx,files=len(files),source=src,web=web,launcher=play,flags=len(flags),fixed=70,runtime=17,
        webBytes=sum(d['bytes'] for d in items),verified=True))
assert {k:sha(root/'coach'/k) for k in orig}==orig
assert sha(pack)=='0c039de41eeb90444675a22a5985cf91869a28508239317f54dae5fe69698671'
new(out/'identity.json',(json.dumps(results,indent=2)+'\n').encode())

