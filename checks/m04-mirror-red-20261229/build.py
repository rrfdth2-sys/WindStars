"""Local owner-only build. Requires the verified Mirror review and Four toolchain.
No downloads, no packaging, no access to a desktop profile. Use a fresh workdir.
"""
import os,sys,subprocess,hashlib,json,shutil
from pathlib import Path
assert __debug__
here=Path(__file__).resolve().parent
base,mirror,assets,inputs,observer,css,out=map(lambda s:Path(s).resolve(),sys.argv[1:])
entry=mirror/'runner'
patch=here/'lake-notice.patch'
H=lambda b:hashlib.sha256(b).hexdigest()
pin=lambda p:H(p.read_bytes())
j=lambda p:json.loads(p.read_bytes())
compact=lambda d:json.dumps(d,ensure_ascii=False,separators=(',',':')).encode()
def inventory(p):
 return {f.relative_to(p).as_posix():f.read_bytes() for f in sorted(p.rglob('*')) if f.is_file() and 'node_modules' not in f.parts}
def tree(d):
 return H(b''.join(k.encode()+b'\0'+d[k]+b'\0' for k in sorted(d)))
def manifest(d):
 return H(compact([dict(name=k,bytes=len(d[k]),sha256=H(d[k])) for k in sorted(d)]))
def sub(v,a,b):
 assert v.count(a)==1
 return v.replace(a,b)
def put(f,d):f.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n')
def link(f,g):
 assert f.is_file() and not f.is_symlink()
 g.parent.mkdir(parents=True,exist_ok=True)
 os.link(f,g)
original=inventory(mirror/'coach')
assert len(original)==860 and tree(original)=='705c445f257002fb47d632ab3b0a0ab7bd8dac81470d8a47cbe729ab0600b245'
web=inventory(entry/'web');runtime=inventory(entry/'runtime')
assert manifest(web)=='a4ca0ad8662317219da5af69f9cfbc1b49299d58474346614fd7d92f8c83d05e'
assert manifest(runtime)=='a340a2adca614f8eaf04309fa599d2cf146e21f8521491d1a6d3117af4153a99'
assert pin(entry/'play.mjs')=='dac8df4af29a6169495af65d5fa847b7d8ee3c7550855ed5eb20898df3d369d3'
assert pin(base/'flags.json')=='c91cf318d2ae614a6bf620bfca201057ee93250dcb0185fa5fefad8587f31be1'
assert pin(observer)=='ec261255cd8d724178e87f848675fe942e2f41f8bc2385918b13e09862ec041a'
assert pin(css)=='b99270039b3c72021364d5f138268beae98242d75c7ad03ae82980d6c664cfcd'
fixed=inventory(assets)
assert len(fixed)==70 and fixed.items()<=web.items()
district=inputs/'field-habitat-v1/districts.json';flora=inputs/'flora.json'
assert pin(district)=='5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4'
assert pin(flora)=='6dfcb5e33583a30bc7e730e3010c4a9a2188f3e94e620caf76ce272f26685b5c'
assert subprocess.check_output(['node','-v']).strip()==b'v24.24.0'
out.mkdir(mode=0o700)
code=out/'coach'
scope={'src/preview/m04-tour/lake.ts','src/style.css','tools/m04-69.mjs'}
for rel in original:
 f=mirror/'coach'/rel;g=code/rel
 if rel in scope:
  g.parent.mkdir(exist_ok=True,parents=True)
  g.write_bytes(f.read_bytes())
 else:link(f,g)
(code/'node_modules').symlink_to((mirror/'coach/node_modules').resolve(),target_is_directory=True)
for k,v in j(base/'source.json')['versions'].items():assert j(code/'node_modules'/k/'package.json')['version']==v
def git(*options):
 return subprocess.run(['git','apply','--no-index','--whitespace=error',*options,patch],cwd=code,check=True)
git('--check');git()
src=inventory(code)
assert len(src)==860 and original.keys()<=src.keys() and {k for k in src if src[k]!=original.get(k)}==scope
def proof(d):return json.loads(d['tools/m04-69.mjs'].split(b'const proof=')[1].split(b'\nfunction attachRidge')[0])
old,new=proof(original),proof(src)
assert {k:v for k,v in old.items() if k!='files'}=={k:v for k,v in new.items() if k!='files'}
assert new['files']=={**old['files'],**{k:H(src[k]) for k in scope if k.startswith('src/')}}
assert all(H(src[k])==v for k,v in new['files'].items())
git('--reverse','--check');git('--reverse')
assert inventory(code)==original
git()
assert inventory(code)==src and not any(code.glob('.env*'))
common=dict(HOME=str(out),PATH=os.environ['PATH'],LANG='C.UTF-8',GOMAXPROCS='1',OPENBLAS_NUM_THREADS='1',OMP_NUM_THREADS='1',RAYON_NUM_THREADS='1',UV_THREADPOOL_SIZE='1')
with (out/'type.log').open('w') as f:
 subprocess.run(['node','node_modules/typescript/bin/tsc','--noEmit','--pretty','false'],cwd=code,env=common,check=True,stdout=f,stderr=subprocess.STDOUT)
env={**common,**j(base/'flags.json'),'WS_M04_69':'1','NODE_ENV':'production',
     'WS_M02_DISTRICTS':str(district),'WS_M02_DISTRICT_SHA256':pin(district),
     'WS_M02_PUBLIC':str(assets),'WS_PRIVATE_C03_MODEL':str(assets/'liora.glb'),
     'WS_U01_FLORA_INSTANCES':str(flora),'WS_U01_FLORA_SHA256':pin(flora),
     'WS_U01_RETURN_COLD':pin(assets/'v01f/return-closed.json'),'WS_M02_SHAFT_PIN':pin(assets/'v01f/ridge-tide-site.json'),
     'WS_U01_RETURN_MOUTH_PILOT':'lap'}
for k in 'M02_UNIFIED M02_DUAL M02_THROUGH U01_JOINT U01_G U01_REGIONAL U01_NORTH U01_SIGHT U01_V2_COPY U01_G_MANUAL_LIFT U01_G_S43'.split():env['WS_'+k]='1'
with (out/'build.log').open('w') as f:
 subprocess.run(['node',observer,out,base/'flags.json','B'],cwd=code,env=env,check=True,stdout=f,stderr=subprocess.STDOUT)
obs=j(out/'observed.json');reference=j(base/'source.json')['entry']
assert len(obs['effective'])==reference['effective']==57
assert obs['mounts']==reference['mounts'] and obs['storageTests']==30 and obs['rejectedBeforeRead']==6
assert obs['transformedMain']=='bf383c5cfcbd12ac3dd0f2dbbd9b0dbdcc51cd4c96ea43790ea5467bacfa6105'
assert obs['chunks']==obs['reachable']==reference['chunks']==29
raw=inventory(out/'web')
assert set(raw).isdisjoint(fixed) and len(raw)==31
raw['index.html']=sub(raw['index.html'],b'  </head>',b'    <style>'+css.read_bytes()+b'</style>\n  </head>')
full=raw|fixed
js=b'\n'.join(v for k,v in full.items() if k.endswith('.js'))
for s in ['召唤潮汐矿车','紧急停车','空车升井中','辅助试停','制动停车','紫藤寻星','双鲤衔月','放灯 · 青鲤逐浪']:
 assert s.encode() in js,s
assert b'm04-lake-note' in js and b'm04-lake-note' in b''.join(v for k,v in full.items() if k.endswith('.css'))
assert all(src[k]==original[k] for k in ['src/main.ts','src/cartography/m02-full-world-perf.local.ts','src/preview/m04-tour/lake-art.ts','src/preview/m04-tour/lake-forge.json'])
runner=out/'runner'
for k in full:
 if k!='index.html':link((assets if k in fixed else out/'web')/k,runner/'web'/k)
for k in runtime:link(entry/'runtime'/k,runner/'runtime'/k)
(runner/'web/index.html').write_bytes(full['index.html'])
launch=sub((entry/'play.mjs').read_text(),manifest(web),manifest(full))
(runner/'play.mjs').write_text(sub(launch,'R8-63-127K-Mirror-Review-Private','R8-63-127K-Mirror-Red-Private'))
tests=[]
for path,d in [(entry,web),(runner,full)]:
 v=subprocess.check_output(['node','play.mjs','--verify'],cwd=path,env=common,text=True).strip()
 assert v=='OK 101 '+manifest(d)
 tests.append(v)
 assert inventory(path/'web')==d and inventory(path/'runtime')==runtime
assert inventory(code)==src and inventory(mirror/'coach')==original
outcome=dict(base='27f8b162a3f680c775b34cb618b6b55fc5cbbb8a',patchSHA256=pin(patch),before=tree(original),sourceSHA256=tree(src),
             files=[len(original),len(src)],changes=sorted(scope),reverseExact=True,reapplyExact=True,tsc=0,
             guards=[len(old['files']),len(new['files'])],effective=len(obs['effective']),mounts=obs['mounts'],transformedMain=obs['transformedMain'],
             storageTests=obs['storageTests'],rejectedBeforeRead=obs['rejectedBeforeRead'],reachable=obs['reachable'],fixedAssets=len(fixed),
             deltaWebBytes=sum(map(len,full.values()))-sum(map(len,web.values())),runtimeSHA256=manifest(runtime),launcherSHA256=pin(runner/'play.mjs'),
             baseWeb=manifest(web),candidateWeb=manifest(full),verify=tests)
put(out/'audit.json',outcome)
print(json.dumps(outcome))
