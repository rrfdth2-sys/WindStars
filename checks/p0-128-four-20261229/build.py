"""Rebuild the authorized Four entry with its unaltered Vite observer.
Only a fresh private destination may be written. Never opens a profile."""
import hashlib,json,os,resource,subprocess,sys,time
from pathlib import Path
assert __debug__
FOUR='701134f53f37cf41fa780dfdae29f68c993b82c45a9e05a4eceec47e783717ae'
MANIFEST='c1c06468ed700c272cf44f0e40394842025030c29c1a4ad5dbe8eb8e4fd59e06'
LAUNCH='647b797d0bbc33dfe15cd4480c93fc97de7715c207150233fbe2c34b4179c749'
def sha(b):return hashlib.sha256(b).hexdigest()
def read(p):return json.loads(p.read_bytes())
def save(p,x):p.write_text(json.dumps(x,ensure_ascii=False,indent=2)+'\n')
def inventory(p):
 return {f.relative_to(p).as_posix():f.read_bytes()for k in p.iterdir()if k.name!='node_modules'for f in ([k]if k.is_file()else k.rglob('*'))if f.is_file()}
def digest(xs):
 h=hashlib.sha256()
 for k,v in sorted(xs.items()):h.update(k.encode()+b'\0'+v+b'\0')
 return h.hexdigest()
def catalog(xs):
 return [dict(name=k,bytes=len(v),sha256=sha(v))for k,v in sorted(xs.items())]
def manifest(d):return sha(json.dumps(catalog(d),ensure_ascii=False,separators=(',',':')).encode())
def link(p,q):
 assert p.is_file()and not p.is_symlink()
 q.parent.mkdir(exist_ok=True,parents=True);os.link(p,q)
def build(base,game,inputs,public,ref,entry,dest):
 assert not dest.exists()
 start=time.monotonic();code=game/'coach'
 original=inventory(base/'coach');source=inventory(code);web=inventory(entry/'web');assets=inventory(public)
 assert len(original)==857 and digest(original)==FOUR
 assert sha((base/'flags.json').read_bytes())=='c91cf318d2ae614a6bf620bfca201057ee93250dcb0185fa5fefad8587f31be1'
 assert manifest(web)==MANIFEST and len(web)==101 and len(assets)==70 and assets.items()<=web.items()
 assert sha((entry/'play.mjs').read_bytes())==LAUNCH and sha((entry/'Play-High.cmd').read_bytes())=='b167ded1f322e20495853313f5f96ff5bcc02f341b4d65d6847e310fa33dcc62'
 runtime=inventory(entry/'runtime')
 assert len(runtime)==17 and manifest(runtime)=='a340a2adca614f8eaf04309fa599d2cf146e21f8521491d1a6d3117af4153a99'
 obs=ref/'observe.mjs';css=ref/'walk.css'
 assert sha(obs.read_bytes())=='ec261255cd8d724178e87f848675fe942e2f41f8bc2385918b13e09862ec041a'
 assert sha(css.read_bytes())=='b99270039b3c72021364d5f138268beae98242d75c7ad03ae82980d6c664cfcd'
 disk=inputs/'field-habitat-v1/districts.json';flora=inputs/'flora.json'
 assert sha(disk.read_bytes())=='5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4' and sha(flora.read_bytes())=='6dfcb5e33583a30bc7e730e3010c4a9a2188f3e94e620caf76ce272f26685b5c'
 assert subprocess.check_output(['node','-v']).strip()==b'v24.24.0'
 for k,v in {'typescript':'5.9.3','three':'0.180.0','@types/three':'0.180.0','@dimforge/rapier3d-compat':'0.17.3','vite':'6.4.6','esbuild':'0.25.12','playwright':'1.66.0','@napi-rs/canvas':'0.1.100'}.items():
  assert read(code/'node_modules'/k/'package.json')['version']==v
 flags=read(game/'flags.json'); old=read(base/'flags.json')
 assert old.items()<=flags.items()and all(k.startswith('VITE_WS_PRIVATE_P0_') and v=='1'for k,v in flags.items()if k not in old)
 proof=json.loads(source['tools/m04-69.mjs'].split(b'const proof=')[1].split(b'\nfunction attachRidge')[0])
 assert len(proof['files'])>=83 and all(sha(source[k])==v for k,v in proof['files'].items())
 assert not any(code.glob('.env*'))
 dest.mkdir()
 common=dict(HOME=str(dest),PATH=os.environ['PATH'],LANG='C.UTF-8',GOMAXPROCS='1',OPENBLAS_NUM_THREADS='1',OMP_NUM_THREADS='1',RAYON_NUM_THREADS='1',UV_THREADPOOL_SIZE='1')
 env=common|flags|dict(WS_M04_69='1',NODE_ENV='production',WS_M02_DISTRICTS=str(disk),WS_M02_DISTRICT_SHA256=sha(disk.read_bytes()),WS_M02_PUBLIC=str(public),WS_PRIVATE_C03_MODEL=str(public/'liora.glb'),WS_U01_FLORA_INSTANCES=str(flora),WS_U01_FLORA_SHA256=sha(flora.read_bytes()),WS_U01_RETURN_COLD=sha((public/'v01f/return-closed.json').read_bytes()),WS_M02_SHAFT_PIN=sha((public/'v01f/ridge-tide-site.json').read_bytes()),WS_U01_RETURN_MOUTH_PILOT='lap')
 for k in 'M02_UNIFIED M02_DUAL M02_THROUGH U01_JOINT U01_G U01_REGIONAL U01_NORTH U01_SIGHT U01_V2_COPY U01_G_MANUAL_LIFT U01_G_S43'.split():env['WS_'+k]='1'
 with (dest/'build.log').open('w') as log:
  for cmd in [['node','--v8-pool-size=1','node_modules/typescript/bin/tsc','--noEmit','--pretty','false'],['node','--v8-pool-size=1',obs,dest,game/'flags.json','B']]:
   subprocess.run(cmd,cwd=code,env=env,check=True,stdout=log,stderr=subprocess.STDOUT)
 observed=read(dest/'observed.json')
 assert observed['storageTests']==30 and observed['rejectedBeforeRead']==6 and observed['chunks']==observed['reachable']==29 and len(observed['effective'])==57+len(flags)-len(old)
 raw=inventory(dest/'web');assert raw.keys().isdisjoint(assets)
 marker=b'  </head>';assert raw['index.html'].count(marker)==1
 raw['index.html']=raw['index.html'].replace(marker,b'    <style>'+css.read_bytes()+b'</style>\n'+marker)
 files=raw|assets;stamp=manifest(files)
 assert len(files)==101
 if digest(source)==FOUR:
  assert flags==old and files==web,[(k,len(v))for k,v in files.items()if v!=web.get(k)]
 assert inventory(code)==source and inventory(entry/'web')==web
 runner=dest/'runner'
 for k,v in files.items():
  p=runner/'web'/k
  if web.get(k)==v:link(entry/'web'/k,p)
  elif k=='index.html':p.parent.mkdir(exist_ok=True,parents=True);p.write_bytes(v)
  else:link(dest/'web'/k,p)
 for k in runtime:link(entry/'runtime'/k,runner/'runtime'/k)
 link(entry/'Play-High.cmd',runner/'Play-High.cmd')
 launch=(entry/'play.mjs').read_bytes();assert launch.count(MANIFEST.encode())==1
 (runner/'play.mjs').write_bytes(launch.replace(MANIFEST.encode(),stamp.encode()))
 checks=[]
 for directory,expected in [(entry,MANIFEST),(runner,stamp)]:
  record=subprocess.check_output(['node','play.mjs','--verify'],cwd=directory,env=common,text=True).strip()
  assert record=='OK 101 '+expected;checks.append(record)
 assert inventory(runner/'runtime')==runtime and inventory(runner/'web')==files
 info=dict(source=digest(source),sourceFiles=len(source),sourceDelta=sorted(k for k in source.keys()|original.keys()if source.get(k)!=original.get(k)),flagsAdded=sorted(flags.keys()-old.keys()),effective=len(observed['effective']),pins=len(proof['files']),storage=30,rejected=6,typecheck=True,entries=len(files),identicalAssets=len(assets),sameWeb=sum(web.get(k)==v for k,v in files.items()),manifest=stamp,launcher=sha((runner/'play.mjs').read_bytes()),runtime=manifest(runtime),verified=checks,elapsedS=round(time.monotonic()-start,3),maxBuildChildKiB=resource.getrusage(resource.RUSAGE_CHILDREN).ru_maxrss)
 save(dest/'proof.json',info);save(dest/'manifest.json',catalog(files));print(json.dumps(info))
if __name__=='__main__':build(*map(lambda v:Path(v).resolve(),sys.argv[1:]))
