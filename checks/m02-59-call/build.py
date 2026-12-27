"""Apply only the private station delta to a verified copy of M02-57. No network."""
import hashlib, json, os, subprocess, sys, shutil, re
from pathlib import Path
if not __debug__: raise SystemExit("assertions required")
os.umask(0o077)
def h(b):return hashlib.sha256(b).hexdigest()
def read(p):return json.loads(p.read_bytes())
def sha(p):return h(p.read_bytes())
def inventory(path):
    return {p.relative_to(path).as_posix():p.read_bytes() for p in path.rglob('*') if p.is_file() and 'node_modules' not in p.parts}
def tree(items):
    d=hashlib.sha256()
    for k in sorted(items,key=lambda key:key.encode()):d.update(k.encode()+b'\0'+items[k]+b'\0')
    return d.hexdigest()
def manifest(items):
    return json.dumps([dict(name=k,bytes=len(v),sha256=h(v)) for k,v in sorted(items.items())],separators=(',',':')).encode()
old,prior,out=map(lambda x:Path(x).resolve(),sys.argv[1:4])
enabled=sys.argv[4:]==['--on']
assert enabled or sys.argv[4:]==['--off']
here=Path(__file__).parent.resolve()
root=old/'base'
src=prior/'coach'
base=inventory(src)
oldweb=inventory(prior/'runner/web')
web57='d468554f1e737fdecb1a78fc9c2e075ad9871d317db92593c5ec57d46edd92ac'
assert sha(root/'recipe.json')=='ddb196216162d709f2f1c582aaf5440b42f73c7e8ad45ac09856a6d355d5d519'
assert sha(prior/'runner/play.mjs')=='f7d2ed7802a083cd9d6d76798afefd69b2895785e9de3fe27a736bd0d0d6252b'
assert len(base)==850 and tree(base)=='87a6a3c88099faba1e94bd92b8a95e6f308f421cde85fca5ec0f216e5c381bec'
assert len(oldweb)==100 and h(manifest(oldweb))==sha(prior/'manifest.json')==web57
subprocess.run(['node',str(prior/'runner/play.mjs'),'--verify'],check=True)
cfg=read(root/'recipe.json')
flags={**cfg['flags'],'WS_M02_UNIFIED_RIDER_SPEED':'1','WS_M02_PRIVATE_DRY_GROUND':'1'}
assert len(flags)==36
fixed=inventory(root/'fixed')
assert len(fixed)==70 and all(oldweb[k]==v for k,v in fixed.items())
for k,v in read(root/'resources.json').items():
    assert sha(root/v['file'] if 'file' in v else root/'fixed'/v['existingWeb'])==v['sha256'],k
mod=root/'node_modules'
for k,v in cfg['versions'].items():assert read(mod/k/'package.json')['version']==v
for k,v in cfg['pinnedThree'].items():assert sha(mod/'three'/k)==v
out.mkdir()
code=out/'coach'
shutil.copytree(src,code,ignore=shutil.ignore_patterns('node_modules'))
paths=['src/cartography/m02-dual-entry.ts','src/cartography/m02-jade-mirror-entry.ts','src/cartography/m02-world-ride.ts','src/physics.ts']
if enabled:
    diff=(here/'station.patch').read_bytes()
    for marker in ['--- a/','+++ b/']:
        assert [row[len(marker):] for row in diff.decode().splitlines() if row.startswith(marker)]==paths
    for args in [['--check'],[]]:subprocess.run(['git','apply',*args,'-'],cwd=code,input=diff,check=True)
snapshot=inventory(code)
assert set(snapshot)==set(base)
changed=sorted(k for k in snapshot if snapshot[k]!=base[k])
assert changed==(paths if enabled else [])
(code/'node_modules').symlink_to(mod)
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
shutil.copytree(root/'fixed',web,dirs_exist_ok=True)
shutil.copytree(prior/'runner/runtime',runner/'runtime')
items=inventory(web)
raw=manifest(items)
(out/'manifest.json').write_bytes(raw)
assert len(items)==100 and (h(raw)!=web57 if enabled else items==oldweb and h(raw)==web57)
assert all(items[k]==fixed[k] for k in fixed)
buf=(prior/'runner/play.mjs').read_bytes()
if enabled:buf=buf.replace(web57.encode(),h(raw).encode()).replace(b'R8-69-M02-57',b'R8-69-M02-59')
(runner/'play.mjs').write_bytes(buf)
subprocess.run(['node',str(runner/'play.mjs'),'--verify'],env=env,check=True)
assert inventory(src)==base and inventory(code)==snapshot and inventory(prior/'runner/web')==oldweb
audit=dict(status='PASS',privateGround=True,stationPatch=enabled,reference='70b745f2b2eba2585522f627b307183d5fc98a9eb9adb89a76a8b76af300f5d4',
 baseSource='cb1ef60aab8a34835216b697807cf6ab1b2d7898dcdc26ad1f7a56974d59b797',prior57=tree(base),source=tree(snapshot),flags=len(flags),
 patch=h(diff) if enabled else None,changedSource={k:h(snapshot[k]) for k in changed},files=len(items),web=h(raw),launcher=h(buf),
 unchangedFiles=sum(oldweb.get(k)==b for k,b in items.items()),static=len(fixed),runtime=len(inventory(runner/'runtime')),launcherVerified=True)
(out/'result.json').write_text(json.dumps(audit,indent=2)+'\n')
print(json.dumps(audit))
