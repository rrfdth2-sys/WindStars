"""Rebuild and verify production Web locally. No packaging or profile access."""
import sys,json,os,subprocess
from pathlib import Path
from run import inventory,rootsha,j,sha,sub
assert __debug__
base,game,inputs,public,observer,css,entry,dest=[Path(p).resolve() for p in sys.argv[1:9]]
mode=sys.argv[9]
assert mode in ('on','off','baseline')
def h(p):return sha(p.read_bytes())
def save(p,obj):p.write_text(json.dumps(obj,ensure_ascii=False,indent=2)+'\n')
def manifest(files):
 return sha(json.dumps([dict(name=k,bytes=len(v),sha256=sha(v)) for k,v in sorted(files.items())],ensure_ascii=False,separators=(',',':')).encode())
def link(src,dst):
 dst.parent.mkdir(exist_ok=True,parents=True)
 assert src.is_file() and not src.is_symlink()
 os.link(src,dst)
code=game/'coach';src=inventory(code);web=inventory(base/'runner/web');fixed=inventory(public)
reference=j(base/'result.json')
assert len(web)==101 and len(fixed)==70 and all(web[k]==v for k,v in fixed.items())
assert rootsha(inventory(base/'coach'))==reference['source']=='c904e5237d2bdf7475369a4d2f63e4f299c8aaa3604ed359727206854fd96513'
assert rootsha(src)==j(game/'result.json')['source']
assert manifest(web)==reference['web']=='84b734187b5d1213b64965e5cae3a1ad08b603a232fc51af2a4362e9a13f90cb'
assert h(observer)=='ec261255cd8d724178e87f848675fe942e2f41f8bc2385918b13e09862ec041a'
assert h(css)==reference['uiCSS'] and inventory(entry/'web')==web
assert h(entry/'play.mjs')=='98e68d631bb61b172671c55c1fa945e51b446c9d84f1d6cc6c45906b2b49be94'
assert manifest(inventory(entry/'runtime'))=='a340a2adca614f8eaf04309fa599d2cf146e21f8521491d1a6d3117af4153a99'
assert subprocess.check_output(['node','-v']).strip()==b'v24.24.0'
for k,v in reference['versions'].items():assert j(code/'node_modules'/k/'package.json')['version']==v
assert not dest.exists()
dest.mkdir()
flags=j((game if mode=='on' else base)/'flags.json')
expected=j((game if mode=='on' else base)/'result.json')['observed']
assert j(base/'flags.json').items()<=flags.items()
assert all(k.startswith('VITE_WS_PRIVATE_P0_') and v=='1' for k,v in flags.items() if k not in j(base/'flags.json'))
save(dest/'flags.json',flags)
disk=inputs/'field-habitat-v1/districts.json';flora=inputs/'flora.json'
assert h(disk)=='5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4' and h(flora)=='6dfcb5e33583a30bc7e730e3010c4a9a2188f3e94e620caf76ce272f26685b5c'
common=dict(HOME=str(dest),PATH=os.environ['PATH'],LANG='C.UTF-8',GOMAXPROCS='1',OPENBLAS_NUM_THREADS='1',OMP_NUM_THREADS='1',RAYON_NUM_THREADS='1',UV_THREADPOOL_SIZE='1')
env={**common,**flags,'WS_M04_69':'1','NODE_ENV':'production','WS_M02_DISTRICTS':str(disk),
      'WS_M02_DISTRICT_SHA256':h(disk),'WS_M02_PUBLIC':str(public),'WS_PRIVATE_C03_MODEL':str(public/'liora.glb'),
      'WS_U01_FLORA_INSTANCES':str(flora),'WS_U01_FLORA_SHA256':h(flora),
      'WS_U01_RETURN_COLD':h(public/'v01f/return-closed.json'),'WS_M02_SHAFT_PIN':h(public/'v01f/ridge-tide-site.json'),
      'WS_U01_RETURN_MOUTH_PILOT':'lap'}
for k in 'M02_UNIFIED M02_DUAL M02_THROUGH U01_JOINT U01_G U01_REGIONAL U01_NORTH U01_SIGHT U01_V2_COPY U01_G_MANUAL_LIFT U01_G_S43'.split():env['WS_'+k]='1'
assert not any(code.glob('.env*'))
with (dest/'build.log').open('w') as f:
 subprocess.run(['nice','-n','19','node',observer,dest,dest/'flags.json','B'],env=env,cwd=code,check=True,stdout=f,stderr=subprocess.STDOUT)
obs=j(dest/'observed.json')
assert obs==expected, [k for k in set(obs)|set(expected) if obs.get(k)!=expected.get(k)]
raw=inventory(dest/'web')
assert set(raw).isdisjoint(fixed)
raw['index.html']=sub(raw['index.html'],b'  </head>',b'    <style>'+css.read_bytes()+b'</style>\n  </head>')
full=raw|fixed
assert len(full)==101 and all(full[k]==web[k] for k in fixed)
graph=b'\n'.join(b for k,b in full.items() if k.endswith('.js'))
assert (b'Unexpected S43' in graph)==(flags.get('VITE_WS_PRIVATE_P0_RAIL_127')=='1')
assert b'P0_RETURN_123' not in graph and b'p0.return.band.' not in graph
assert all(k.encode() in graph for k in ['召唤潮汐矿车','紧急停车','空车升井中','辅助试停','制动停车'])
if mode=='baseline':assert full==web
assert inventory(code)==src and inventory(base/'runner/web')==web
runner=dest/'runner'
for k in full:
 p=runner/'web'/k
 if k=='index.html':
  p.parent.mkdir(exist_ok=True,parents=True);p.write_bytes(full[k])
 else:link((public if k in fixed else dest/'web')/k,p)
for k in inventory(entry/'runtime'):link(entry/'runtime'/k,runner/'runtime'/k)
launcher=sub((entry/'play.mjs').read_text(),manifest(web),manifest(full))
(runner/'play.mjs').write_text(launcher)
checks=[]
for lane in [entry,runner]:
 v=subprocess.check_output(['node','play.mjs','--verify'],cwd=lane,env=common,text=True).strip()
 assert v=='OK 101 '+(manifest(web) if lane==entry else manifest(full))
 checks.append(v)
assert inventory(runner/'web')==full and inventory(entry/'runtime')==inventory(runner/'runtime')
d=dict(mode=mode,source=rootsha(src),sourceFiles=len(src),flags=len(flags),effective=len(obs['effective']),
  unchangedAssets=len(fixed),observed=obs==expected,mounts=obs['mounts'],storage=obs['storageTests'],copyReject=obs['rejectedBeforeRead'],
  entries=len(full),unchangedByPath=sum(web.get(k)==v for k,v in full.items()),manifest=manifest(full),baseManifest=manifest(web),
  chunks=obs['chunks'],reachable=obs['reachable'],byteExact=web==full,launcher=h(runner/'play.mjs'),verified=checks)
save(dest/'proof.json',d);print(json.dumps(d))
