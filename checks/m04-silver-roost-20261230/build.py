"""Fresh local build from the verified Mirror K desktop-save source. Never package or publish."""
import os,sys,subprocess,json,hashlib
from pathlib import Path
if not __debug__:raise RuntimeError('Assertions required')
here=Path(__file__).resolve().parent
base_id='bcba724f03f2086ca8ba4e57c21dbc6bdd364c98'
H=lambda b:hashlib.sha256(b).hexdigest()
pin=lambda p:H(p.read_bytes())
def inventory(p):
 return {f.relative_to(p).as_posix():f.read_bytes() for f in sorted(p.rglob('*')) if f.is_file() and 'node_modules' not in f.parts}
def tree(d):return H(b''.join(k.encode()+b'\0'+d[k]+b'\0' for k in sorted(d)))
def put(p,d):p.write_text(json.dumps(d,indent=2,ensure_ascii=False)+'\n')
def proof(d):
 q=json.loads(d['tools/m04-69.mjs'].split(b'const proof=')[1].split(b'\nfunction attachRidge')[0])
 assert all(H(d[k])==v for k,v in q['files'].items())
 return q
base,entry,assets,inputs,observer,css,out=map(lambda s:Path(s).resolve(),sys.argv[1:])
j=lambda p:json.loads(p.read_bytes())
compact=lambda d:json.dumps(d,ensure_ascii=False,separators=(',',':')).encode()
def manifest(d):
 return H(compact([dict(name=k,bytes=len(d[k]),sha256=H(d[k])) for k in sorted(d)]))
def sub(v,a,b):
 assert v.count(a)==1
 return v.replace(a,b)
def link(f,g):
 assert f.is_file() and not f.is_symlink()
 g.parent.mkdir(parents=True,exist_ok=True)
 os.link(f,g)
original=inventory(base/'coach')
assert len(original)==860 and tree(original)=='976698ee878ac633fc8e02181678453b0cebbad7e6c75cb89012be0c817679d3'
web=inventory(entry/'web');runtime=inventory(entry/'runtime')
assert manifest(web)=='41bd43c07a33c6ba583bd92fac18774ae8a87337bee21f25aa0d3a4fef0cdd16'
assert manifest(runtime)=='a340a2adca614f8eaf04309fa599d2cf146e21f8521491d1a6d3117af4153a99'
assert pin(entry/'play.mjs')=='80bcf02b9efc87f0c4df355cbf7ce5002bdaf1606642bf27347db712ce0dbacf'
assert pin(base/'flags.json')=='c91cf318d2ae614a6bf620bfca201057ee93250dcb0185fa5fefad8587f31be1'
assert pin(observer)=='ec261255cd8d724178e87f848675fe942e2f41f8bc2385918b13e09862ec041a'
assert pin(css)=='b99270039b3c72021364d5f138268beae98242d75c7ad03ae82980d6c664cfcd'
fixed=inventory(assets)
assert len(fixed)==70 and fixed.items()<=web.items()
district=inputs/'field-habitat-v1/districts.json';flora=inputs/'flora.json'
assert pin(district)=='5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4'
assert pin(flora)=='6dfcb5e33583a30bc7e730e3010c4a9a2188f3e94e620caf76ce272f26685b5c'
assert subprocess.check_output(['node','-v']).strip()==b'v24.24.0'
assert pin(entry/'Play-High.cmd')=='b167ded1f322e20495853313f5f96ff5bcc02f341b4d65d6847e310fa33dcc62'
assert pin(assets/'scenery.glb')=='b5de759d07ade14caf8d92b6ad65337afbaf355716fd659b2b14836ff75a6ed7'
assert not out.exists() and not any(out.is_relative_to(d) for d in (base,entry,assets,inputs,here))
patch=here/'roost.patch'
assert pin(patch)=='8285cc4126e53eca02c0a0766a174d4a2ed5f48011e55c54a666a45b3f64f425'
tool='tools/m04-69.mjs';tour='src/preview/m04-tour/'
changed={tool,tour+'tea.ts'};added={tour+f for f in ('roost.ts','roost-art.ts','roost-forge.json')}
code=out/'coach'
code.mkdir(mode=0o700,parents=True)
for k in original:
 f=base/'coach'/k;g=code/k
 if k in changed:
  g.parent.mkdir(parents=True,exist_ok=True);g.write_bytes(original[k])
 else:link(f,g)
def apply(reverse=False,reject=False):
 cmd=['git','apply','--no-index','--whitespace=error']+(['--reverse'] if reverse else [])
 result=subprocess.run([*cmd,'--check',patch],cwd=code,capture_output=True)
 if reject:
  assert result.returncode
  return
 assert result.returncode==0,result.stderr
 subprocess.run([*cmd,patch],cwd=code,check=True)
assert inventory(code)==original and len(proof(original)['files'])==87
apply();src=inventory(code)
assert src.keys()==original.keys()|added and {k for k in original if original[k]!=src[k]}==changed
assert proof(src)==proof(original)|{'files':proof(original)['files']|{k:H(src[k]) for k in (changed|added)-{tool}}}
apply(reject=True);apply(reverse=True)
assert inventory(code)==original
apply()
assert inventory(code)==src and not any(code.glob('.env*'))
mods=code/'node_modules';mods.mkdir()
for mod in (base/'coach/node_modules').iterdir():
 if not mod.name.startswith('.'):(mods/mod.name).symlink_to(mod.resolve(),target_is_directory=mod.is_dir())
versions={'typescript':'5.9.3','@dimforge/rapier3d-compat':'0.17.3','three':'0.180.0','vite':'6.4.6','esbuild':'0.25.12'}
for k,v in versions.items():assert j(mods/k/'package.json')['version']==v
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
obs=j(out/'observed.json');reference=j(base.parent/'build/observed.json')
assert pin(base.parent/'build/observed.json')=='1a320b76c2e28127291b2d54c781a04264b173f20fee19446d3a8c51f1907543'
assert obs==reference
assert len(obs['effective'])==57
assert obs['mounts']==reference['mounts'] and obs['storageTests']==30 and obs['rejectedBeforeRead']==6
assert obs['transformedMain']=='bf383c5cfcbd12ac3dd0f2dbbd9b0dbdcc51cd4c96ea43790ea5467bacfa6105'
assert obs['chunks']==obs['reachable']==reference['chunks']==29
raw=inventory(out/'web')
assert set(raw).isdisjoint(fixed) and len(raw)==31
raw['index.html']=sub(raw['index.html'],b'  </head>',b'    <style>'+css.read_bytes()+b'</style>\n  </head>')
full=raw|fixed
js=b'\n'.join(v for k,v in full.items() if k.endswith('.js'))
for s in ['召唤潮汐矿车','紧急停车','空车升井中','辅助试停','制动停车','紫藤寻星','双鲤衔月','放灯 · 青鲤逐浪','银月森林 · 月耳鸮巢']:
 assert s.encode() in js,s
assert b'm04-lake-note' in js and '性能记录 10秒'.encode() in js
assert raw['index.html'].count(css.read_bytes())==1
assert web['index.html'].count(css.read_bytes())==1
assert src['src/main.ts']==original['src/main.ts'] and src['src/game.ts']==original['src/game.ts']
assert src['src/cartography/m02-full-world-perf.local.ts']==original['src/cartography/m02-full-world-perf.local.ts']
runner=out/'runner'
for k in full:
 if k!='index.html':link((assets if k in fixed else out/'web')/k,runner/'web'/k)
for k in runtime:link(entry/'runtime'/k,runner/'runtime'/k)
(runner/'web/index.html').write_bytes(full['index.html'])
launch=sub((entry/'play.mjs').read_text(),manifest(web),manifest(full))
(runner/'play.mjs').write_text(sub(launch,'R8-63-127K-Four-Mirror-K-Desktop-Test','R8-63-127K-M04-Roost-Private'))
link(entry/'Play-High.cmd',runner/'Play-High.cmd')
tests=[]
for path,d in [(entry,web),(runner,full)]:
 v=subprocess.check_output(['node','play.mjs','--verify'],cwd=path,env=common,text=True).strip()
 assert v=='OK 101 '+manifest(d)
 tests.append(v)
 assert inventory(path/'web')==d and inventory(path/'runtime')==runtime
assert inventory(code)==src and inventory(base/'coach')==original
outcome=dict(base=base_id,before=tree(original),sourceSHA256=tree(src),files=[len(original),len(src)],tsc=0,
             node=subprocess.check_output(['node','-v'],text=True).strip(),versions=versions,
             guards=[len(proof(original)['files']),len(proof(src)['files'])],effective=len(obs['effective']),mounts=obs['mounts'],transformedMain=obs['transformedMain'],
             storageTests=obs['storageTests'],rejectedBeforeRead=obs['rejectedBeforeRead'],reachable=obs['reachable'],fixedAssets=len(fixed),
             deltaWebBytes=sum(map(len,full.values()))-sum(map(len,web.values())),runtimeSHA256=manifest(runtime),launcher=pin(runner/'play.mjs'),
             patchSHA256=pin(patch),changed=sorted(changed),added=sorted(added),reverseExact=True,reapplyExact=True,duplicateRejected=True,
             baseWeb=manifest(web),manifest=manifest(full),verify=tests,walkStyleSHA256=pin(css),walkStyleCopies=1,
             css=next({k:H(v)} for k,v in raw.items() if k.endswith('.css')),isolatedProfile=True)
put(out/'audit.json',outcome)
print(json.dumps(outcome))
