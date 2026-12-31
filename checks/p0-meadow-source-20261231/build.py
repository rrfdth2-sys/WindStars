"""Independent source rebuild pinned to both original inputs and each delivered Web byte.
Does not call, edit or certify the older field-snapshot recipe."""
from baseline import *
def build(base,code,out,expected=SOURCE):
 before=inventory(code)
 assert not out.exists() and not list(code.glob('.env*'))
 assert digest(before)==expected and digest(inventory(base/'coach'))==SOURCE
 assert sha((base/'recipe.json').read_bytes())==load(base/'recovery.json')['recipe']
 assert sha((base/'coach/package-lock.json').read_bytes())==LOCK
 assert subprocess.check_output(['node','-v']).strip()==b'v24.24.0'
 assert len(before)==849
 recipe=load(base/'recipe.json')
 flags=recipe['flags'];pub=base/'public'
 web=inventory(base/'runner/web')
 assert len(flags)==34 and manifest(web)==WEB and inventory(pub)=={k:v for k,v in web.items()if fixed(k)}
 for k,h in recipe['pinnedThree'].items():assert sha((code/'node_modules/three'/k).read_bytes())==h
 for n,x in load(base/'resources.json').items():
  assert sha((base/x['file'] if 'file'in x else pub/x['existingWeb']).read_bytes())==x['sha256']
 disk=base/'inputs/field-habitat-v1/districts.json';flora=base/'inputs/flora.json'
 out.mkdir()
 env=dict(HOME=str(out),PATH=os.environ['PATH'],LANG='C.UTF-8',GOMAXPROCS='1',RAYON_NUM_THREADS='1',UV_THREADPOOL_SIZE='1')|flags
 env.update(NODE_ENV='production',WS_M02_DISTRICTS=str(disk),WS_M02_DISTRICT_SHA256=sha(disk.read_bytes()),
  WS_M02_PUBLIC=str(pub),WS_PRIVATE_C03_MODEL=str(pub/'liora.glb'),WS_U01_FLORA_INSTANCES=str(flora),
  WS_U01_FLORA_SHA256=sha(flora.read_bytes()),WS_U01_RETURN_COLD=sha(web['v01f/return-closed.json']),
  WS_M02_SHAFT_PIN=sha(web['v01f/ridge-tide-site.json']),WS_U01_RETURN_MOUTH_PILOT='lap')
 for n in 'M02_UNIFIED M02_DUAL M02_THROUGH U01_JOINT U01_G U01_REGIONAL U01_NORTH U01_SIGHT U01_V2_COPY U01_G_MANUAL_LIFT U01_G_S43'.split():env['WS_'+n]='1'
 cost=[]
 with (out/'build.log').open('w')as log:
  for args in [['node_modules/typescript/bin/tsc','--noEmit','--pretty','false'],['--input-type=module','-e',
    'import{build}from "vite";import{resolve}from "node:path";await build({configFile:resolve("vite.m02-world.config.ts"),mode:"production",build:{outDir:process.argv[1],emptyOutDir:false}})',str(out/'web')]]:
   start=time.monotonic()
   subprocess.run(['node','--v8-pool-size=1',*args],cwd=code,env=env,check=True,stdout=log,stderr=subprocess.STDOUT)
   cost.append(round(time.monotonic()-start,3))
 raw=inventory(out/'web')
 assert {k:v for k,v in raw.items()if fixed(k)}==inventory(pub)
 assert inventory(code)==before
 if expected==SOURCE:
  assert raw==web,[(n,len(v))for n,v in raw.items()if web.get(n)!=v]
 meta=dict(source=expected,web=manifest(raw),files=len(raw),sourceFiles=len(before),fixed=sum(fixed(k)for k in raw),
    common=sum(web.get(k)==v for k,v in raw.items()),original=web==raw,tscSeconds=cost[0],viteSeconds=cost[1])
 write(out/'result.json',meta)
 print(meta,flush=True)
if __name__=='__main__':build(*(Path(t).resolve()for t in sys.argv[1:4]),*sys.argv[4:])
