"""Isolated private build against an already verified 85. No archive or asset export."""
import os,hashlib,json,sys,subprocess,shutil
from pathlib import Path
if not __debug__: raise RuntimeError('assertions required')
os.umask(0o077)
here=Path(__file__).resolve().parent
base,stock,prior,out=map(lambda x:Path(x).resolve(),sys.argv[1:5])
reverse=sys.argv[5:]==['rollback']
assert reverse or len(sys.argv)==5
def digest(b):return hashlib.sha256(b).hexdigest()
def h(p):return digest(p.read_bytes())
def save(p,o):
 with p.open('x') as f:json.dump(o,f,sort_keys=True,indent=2);f.write('\n')
def get(p):return json.loads(p.read_bytes())
def files(src):return {p.relative_to(src).as_posix():p for p in src.rglob('*') if 'node_modules' not in p.parts and p.is_file()}
def inventory(src):
 items=files(src);d=hashlib.sha256()
 for k in sorted(items,key=lambda q:q.encode()):d.update(k.encode()+b'\0'+items[k].read_bytes()+b'\0')
 assert len(items)==850
 return d.hexdigest()
def web(src):return [dict(name=k,bytes=p.stat().st_size,sha256=h(p)) for k,p in sorted(files(src).items())]
a=base/'85';src=a/'coach';old=a/'WindStars-R8-85'
oldSHA=inventory(src);oldWeb=h(a/'manifest.json')
assert oldSHA=='f756510e662f79334c4574245ee3b8e339555c117328c50d3c8499848f257a2f'
assert oldWeb=='c38473ffcd8e8e2d63ac82e57908296b4c81cf4928c32fff820eec01b61f9754'
assert web(old/'web')==get(a/'manifest.json') and h(old/'play.mjs')=='74636e77a3f098b42e6fe417f2eec1a813604585810327d8b762460331e9a5b8'
assert h(prior/'85-r8/production.json')=='344c4769cc35879ff20cb72ab6fd26ef18f485c14539eaab2bbb1551449c74ae'
flags=get(prior/'85-r8/production.json')['allowList']
assert flags['VITE_WS_PRIVATE_P0_CABIN_85']=='1' and len(flags)==36
if not reverse:flags['VITE_WS_PRIVATE_P0_STAND_90']='1'
patch=here/'stand-on-85.patch'
paths=['src/cartography/m02-coach-service.local.ts','src/world/local-index.ts']
assert [s.split(' b/')[1] for s in patch.read_text().splitlines() if s.startswith('diff --git ')]==paths
run='85' if reverse else '90'
out.mkdir();code=out/run/'coach';runner=out/run/('WindStars-R8-'+run);dest=runner/'web'
for k,v in files(src).items():
 p=code/k;p.parent.mkdir(exist_ok=True,parents=True)
 if k in paths:shutil.copyfile(v,p)
 else:os.link(v,p)
deps=code/'node_modules';deps.mkdir()
for p in (src/'node_modules').iterdir():
 if not p.name.startswith('.'): (deps/p.name).symlink_to(p.resolve(),target_is_directory=True)
assert h(stock/'recipe.json')=='ddb196216162d709f2f1c582aaf5440b42f73c7e8ad45ac09856a6d355d5d519'
recipe=get(stock/'recipe.json')
for k,v in recipe['versions'].items():assert get(deps/k/'package.json')['version']==v
for k,v in recipe['pinnedThree'].items():assert h(deps/'three'/k)==v
def apply(undo=False):
 for check in [True,False]:
  subprocess.run(['git','apply','--whitespace=error-all',*(['-R'] if undo else []),*(['--check'] if check else []),'-'],cwd=code,input=patch.read_bytes(),check=True)
assert inventory(code)==oldSHA
apply();after=inventory(code);assert after!=oldSHA
assert sorted(k for k,v in files(code).items() if h(v)!=h(src/k))==paths
apply(True);assert inventory(code)==oldSHA
if not reverse:apply()
profile=inventory(code)
assert profile==(oldSHA if reverse else after)
fixed=base/'fixed'
d=stock/'inputs/field-habitat-v1/districts.json';flora=stock/'inputs/flora.json'
assert h(d)=='5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4' and h(flora)=='6dfcb5e33583a30bc7e730e3010c4a9a2188f3e94e620caf76ce272f26685b5c'
env={'PATH':os.environ['PATH'],'HOME':str(out),'NODE_ENV':'production','WS_M02_DISTRICTS':str(d),
     'WS_M02_DISTRICT_SHA256':h(d),'WS_M02_PUBLIC':str(fixed),'WS_PRIVATE_C03_MODEL':str(fixed/'liora.glb'),'WS_U01_FLORA_INSTANCES':str(flora),
     'WS_U01_FLORA_SHA256':h(flora),'WS_U01_RETURN_COLD':h(fixed/'v01f/return-closed.json'),
     'WS_M02_SHAFT_PIN':h(fixed/'v01f/ridge-tide-site.json'),'WS_U01_RETURN_MOUTH_PILOT':'lap'}
for k in 'M02_UNIFIED M02_DUAL M02_THROUGH U01_JOINT U01_G U01_REGIONAL U01_NORTH U01_SIGHT U01_V2_COPY U01_G_MANUAL_LIFT U01_G_S43'.split():env['WS_'+k]='1'
if not reverse:
 subprocess.run(['node','node_modules/typescript/bin/tsc','--noEmit','--pretty','false'],cwd=code,env=env,check=True)
print('type check / input',run,profile,len(flags),flush=True)
js="""import {build} from 'vite';import {resolve} from 'node:path';
await build({configFile:resolve('vite.m02-world.config.ts'),mode:'production',logLevel:'warn',
 build:{outDir:process.argv[1],copyPublicDir:false,emptyOutDir:false}});"""
subprocess.run(['node','--input-type=module','-e',js,str(dest)],cwd=code,env={**env,**flags},check=True)
for srcdir,target,n in [(fixed,dest,70),(old/'runtime',runner/'runtime',17)]:
 assert len(files(srcdir))==n
 for k,v in files(srcdir).items():
  p=target/k;p.parent.mkdir(exist_ok=True,parents=True);os.link(v,p)
manifest=web(dest);assert len(manifest)==100
assert all(h(dest/k)==h(old/'web'/k) for k in files(fixed))
raw=json.dumps(manifest,separators=(',',':')).encode();webSHA=digest(raw)
(out/run/'manifest.json').write_bytes(raw)
content=(old/'play.mjs').read_bytes().replace(b'R8-85',b'R8-'+run.encode()).replace(oldWeb.encode(),webSHA.encode())
play=runner/'play.mjs';play.write_bytes(content)
subprocess.run(['node',str(play),'--verify'],cwd=runner,env=env,check=True)
assert inventory(code)==profile and inventory(src)==oldSHA and web(old/'web')==get(a/'manifest.json')
if reverse:assert manifest==get(a/'manifest.json') and webSHA==oldWeb and h(play)==h(old/'play.mjs')
else:assert webSHA!=oldWeb
info=dict(run=run,source=profile,base=oldSHA,web=webSHA,launcher=h(play),flags=len(flags),files=len(manifest),fixed=70,runtime=17,
          bytes=sum(x['bytes'] for x in manifest),same=sum(x in get(a/'manifest.json') for x in manifest),changes=paths,
          patch=h(patch),patchBytes=patch.stat().st_size,inverse=True,fullRollback=reverse)
save(out/'identity.json',info);print(json.dumps(info))
