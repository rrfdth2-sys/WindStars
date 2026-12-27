"""Apply the private Tide delta on the pinned 113 tree. Never publish the runner."""
from build import *
import shutil
C,B,inputs,public,observer,css=map(lambda p:Path(p).resolve(),sys.argv[1:7])
out=Path(__file__).resolve().parent
mode=sys.argv[7]
assert mode in ['derive','candidate','reverse']
old=j(C/'result.json'); orig=inventory(C/'coach');web=inventory(C/'runner/web'); baseline=runtime(C)
assert tree(orig)==old['source']=='dae404fb46332d5bc6025a53b8fa8ed04de2668ab01f07e32246f91724aa2e0f'
assert len(baseline)==120 and tree(baseline)==old['current120']=='94770dcd7beec06868b780f40d9bdff1ba25b5bb0d2cf2a08d838d9212f9998d'
assert webhash(web)==old['web']==h(C/'manifest.json')
assert h(observer)=='ec261255cd8d724178e87f848675fe942e2f41f8bc2385918b13e09862ec041a'
code=B/'coach';r=B/'runner';assert not r.exists()
if mode=='derive':
    delta=patch(orig,inventory(code));put(out/'tide.patch',delta)
else:
    delta=(out/'tide.patch').read_bytes();B.mkdir()
    shutil.copytree(C/'coach',code,symlinks=True)
    put(B/'flags.json',(C/'flags.json').read_bytes())
    apply(code,delta,False)
edited=inventory(code)
assert patch(orig,edited)==delta
paths=['m02-dual-entry','m02-jade-mirror-entry','m02-lift-through','m02-loaded-lift-device','m02-shaft-entry','m02-unified-yard.local','m02-world-ride','rail-lift']
assert changed(orig,edited)==['src/cartography/'+k+'.ts' for k in paths]+[LOCK]
if mode=='reverse':apply(code,delta,True)
source=inventory(code)
if mode=='reverse':assert orig==source
flags=j(C/'flags.json');proofs=proof(source)[1]
assert proofs['flags']==flags==j(B/'flags.json') and len(proofs['files'])==73
assert all(sha(source[k])==v for k,v in proofs['files'].items())
assert subprocess.check_output(['node','-v']).strip()==b'v24.24.0'
for k,v in old['versions'].items():assert j(code/'node_modules'/k/'package.json')['version']==v
fixed=inventory(public)
assert fixed=={k:b for k,b in web.items() if k!='index.html' and not k.startswith('assets/')} and len(fixed)==70
assert sha(fixed['liora.glb'])==MODEL
common=env(B)
disk=inputs/'field-habitat-v1/districts.json';flora=inputs/'flora.json'
assert h(disk)=='5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4'
assert h(flora)=='6dfcb5e33583a30bc7e730e3010c4a9a2188f3e94e620caf76ce272f26685b5c'
venv={**common,**flags,'WS_M04_69':'1','NODE_ENV':'production','WS_M02_DISTRICTS':str(disk),
      'WS_M02_DISTRICT_SHA256':h(disk),'WS_M02_PUBLIC':str(public),'WS_PRIVATE_C03_MODEL':str(public/'liora.glb'),
      'WS_U01_FLORA_INSTANCES':str(flora),'WS_U01_FLORA_SHA256':h(flora),
      'WS_U01_RETURN_COLD':h(public/'v01f/return-closed.json'),'WS_M02_SHAFT_PIN':h(public/'v01f/ridge-tide-site.json'),
      'WS_U01_RETURN_MOUTH_PILOT':'lap'}
for k in 'M02_UNIFIED M02_DUAL M02_THROUGH U01_JOINT U01_G U01_REGIONAL U01_NORTH U01_SIGHT U01_V2_COPY U01_G_MANUAL_LIFT U01_G_S43'.split():venv['WS_'+k]='1'
assert not any(code.glob('.env*'))
print(mode,tree(source),len(source),len(delta),flush=True)
if mode!='derive':subprocess.run(['node','node_modules/typescript/bin/tsc','--noEmit','--pretty','false'],cwd=code,env=common,check=True)
r.mkdir()
subprocess.run(['node',observer,r,B/'flags.json','B'],cwd=code,env=venv,check=True)
obs=j(r/'observed.json');assert obs==old['observed']
for k,v in fixed.items():put(r/'web'/k,v)
for k,v in inventory(C/'runner/runtime').items():put(r/'runtime'/k,v)
html=r/'web/index.html'
tag=b'    <style>'+pin(css,old['uiCSS'])+b'</style>\n'
html.write_bytes(swap(html.read_bytes(),b'  </head>',tag+b'  </head>'))
data=inventory(r/'web');digest=webhash(data)
put(B/'manifest.json',compact(manifest(data)))
boot=pin(C/'runner/play.mjs',old['launcher'])
put(r/'play.mjs',swap(boot,old['web'].encode(),digest.encode()))
status=subprocess.check_output(['node',r/'play.mjs','--verify'],text=True,env=common).strip()
assert status=='OK 101 '+digest
assert inventory(code)==source and inventory(C/'coach')==orig and runtime(C)==baseline
diff=summary(normalize(web),normalize(data));new=runtime(B)
if mode=='reverse':assert new==baseline and not diff
else:
    assert all(k.endswith('.js') for k in diff) and len(new)==120
    graph=b''.join(v for k,v in data.items() if k.endswith('.js'))
    for t in ['召唤潮汐矿车','紧急停车','空车升井中','辅助试停','取消试停','目标车速','制动停车','跨栏下车','召唤矿车','请减速','建议制动','请留在站台']:assert t.encode() in graph,t
meta=dict(baseSource=old['source'],source=tree(source),sourceDiff=summary(orig,source),sourceFiles=len(source),web=digest,webDiff=diff,
    current120=tree(new),baseline120=tree(baseline),patch=sha(delta),verified=status,uiCSS=old['uiCSS'],static=70,model=MODEL,
    reverse=mode=='reverse',observed=obs,versions=old['versions'],unchanged=sum(new.get(k)==v for k,v in baseline.items()))
save(B/'result.json',meta)
print(status,list(diff),meta['current120'],flush=True)

