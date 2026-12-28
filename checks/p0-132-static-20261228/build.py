"""Rebuild a rendering-only delta in a new directory. Reuse read-only inputs."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent.parent/'p0-129-draw-20261228'))
from identity import *
import os,re,shutil
os.umask(0o077)
base,delivery,inputs,observer,dest=[Path(p).resolve()for p in sys.argv[1:6]]
mode=sys.argv[6]
assert mode in ('on','off','reverse','check')
source=check(base,delivery)
anchor=j(base/'result.json')
assert h(observer)=='ec261255cd8d724178e87f848675fe942e2f41f8bc2385918b13e09862ec041a'
assert subprocess.check_output(['node','-v']).strip()==b'v24.24.0'
raw=inventory(base/'coach')
web=inventory(delivery/'web')
fixed={k:b for k,b in web.items() if k!='index.html' and not k.startswith('assets/')}
assert len(fixed)==70
def put(p,b):
    p.parent.mkdir(exist_ok=True,parents=True)
    with p.open('xb')as f:f.write(b if isinstance(b,bytes)else b.encode())
def link(a,b):
    b.parent.mkdir(exist_ok=True,parents=True)
    assert a.is_file() and not a.is_symlink()
    os.link(a,b)
def save(p,d):put(p,json.dumps(d,ensure_ascii=False,indent=2)+'\n')
def change(s,a,b):
    assert s.count(a)==1
    return s.replace(a,b)
flag='VITE_WS_PRIVATE_P0_STATIC132'
delta=Path(__file__).with_name('candidate.patch').read_bytes()
allowed={'src/cartography/m02-s43-carrier.ts','src/cartography/m02-transfer-native-fixture.ts','src/cartography/rail-lift-view.ts','src/world/p0-static132.ts','src/world/p0-terrain59.ts','tools/m04-69.mjs'}
assert set(x.decode() for x in re.findall(rb'^\+\+\+ b/(.*)$',delta,re.M))==allowed
def apply(root,reverse=False,only=False):
    for test in ([True] if only else [True,False]):
        subprocess.run(['git','apply','--no-index','--whitespace=error-all',*(['--reverse'] if reverse else []),
                        *(['--check'] if test else []),'-'],cwd=root,input=delta,check=True)
apply(base/'coach',only=True)
dest.mkdir();code=dest/'coach';code.mkdir()
for k,b in raw.items():
    if k in allowed:put(code/k,b)
    else:link(base/'coach'/k,code/k)
mods=code/'node_modules';mods.mkdir()
for item in (base/'coach/node_modules').iterdir():
    if item.is_symlink():(mods/item.name).symlink_to(item.resolve())
apply(code)
edit=inventory(code)
assert {k for k in set(raw)|set(edit) if raw.get(k)!=edit.get(k)}==allowed
apply(code,True,mode!='reverse')
before=inventory(code)
assert before==(raw if mode=='reverse' else edit)
flags=j(base/'flags.json')
if mode=='on':flags[flag]='1'
save(dest/'flags.json',flags)
public=dest/'fixed'
for k in fixed:link(delivery/'web'/k,public/k)
disk=inputs/'field-habitat-v1/districts.json';flora=inputs/'flora.json'
assert h(disk)=='5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4' and h(flora)=='6dfcb5e33583a30bc7e730e3010c4a9a2188f3e94e620caf76ce272f26685b5c'
common=dict(HOME=str(dest),PATH=os.environ['PATH'],LANG='C.UTF-8',GOMAXPROCS='1',OPENBLAS_NUM_THREADS='1',OMP_NUM_THREADS='1',RAYON_NUM_THREADS='1',UV_THREADPOOL_SIZE='1')
venv={**common,**flags,'WS_M04_69':'1','NODE_ENV':'production','WS_M02_DISTRICTS':str(disk),
      'WS_M02_DISTRICT_SHA256':h(disk),'WS_M02_PUBLIC':str(public),'WS_PRIVATE_C03_MODEL':str(public/'liora.glb'),
      'WS_U01_FLORA_INSTANCES':str(flora),'WS_U01_FLORA_SHA256':h(flora),
      'WS_U01_RETURN_COLD':h(public/'v01f/return-closed.json'),'WS_M02_SHAFT_PIN':h(public/'v01f/ridge-tide-site.json'),
      'WS_U01_RETURN_MOUTH_PILOT':'lap'}
for k in 'M02_UNIFIED M02_DUAL M02_THROUGH U01_JOINT U01_G U01_REGIONAL U01_NORTH U01_SIGHT U01_V2_COPY U01_G_MANUAL_LIFT U01_G_S43'.split():venv['WS_'+k]='1'
assert not any(code.glob('.env*'))

subprocess.run(['nice','-n','19','node','node_modules/typescript/bin/tsc','--noEmit','--pretty','false'],cwd=code,env=common,check=True)
print(mode,'source',tree(before),'TypeScript PASS',flush=True)
if mode=='check':sys.exit(0)
subprocess.run(['nice','-n','19','node',observer,dest,dest/'flags.json','B'],env=venv,cwd=code,check=True)
obs=j(dest/'observed.json')
expect=anchor['observed']
if mode=='on':expect['flags'][flag]='1';expect['effective'][flag]='1'
assert obs==expect,[k for k in set(obs)|set(expect) if obs.get(k)!=expect.get(k)]
built=inventory(dest/'web')
assert not set(fixed)&set(built)
css,=re.findall(b'<style>(.*?)</style>',web['index.html'],re.S)
assert sha(css)==anchor['uiCSS']
built['index.html']=change(built['index.html'],b'  </head>',b'    <style>'+css+b'</style>\n  </head>')
full=built|fixed
assert len(full)==101 and all(full[k]==web[k] for k in fixed)
graph=b'\n'.join(b for k,b in full.items()if k.endswith('.js'))
assert (b'__p0Static132'in graph)==(mode=='on')
assert all(k.encode() in graph for k in ['召唤潮汐矿车','紧急停车','空车升井中','辅助试停','制动停车'])
assert not any(k in graph for k in (b'p0.return.band.',b'Unexpected S43'))
if mode in ('off','reverse'):assert web==full
runner=dest/'runner'
for k,b in full.items():
    dst=runner/'web'/k
    if k=='index.html':put(dst,b)
    else:link((public if k in fixed else dest/'web')/k,dst)
for k in inventory(delivery/'runtime'):link(delivery/'runtime'/k,runner/'runtime'/k)
boot=change((delivery/'play.mjs').read_text(),WEB,manifest(full))
put(runner/'play.mjs',boot)
verify=subprocess.check_output(['node','play.mjs','--verify'],cwd=runner,text=True,env=common).strip()
assert verify=='OK 101 '+manifest(full)
assert inventory(runner/'web')==full and inventory(runner/'runtime')==inventory(delivery/'runtime')
assert inventory(code)==before and check(base,delivery)==source
result=dict(mode=mode,base=BASE,source=tree(before),baseRoot=ROOT,files=len(before),edits=sorted(allowed),patch=sha(delta),
            flags=len(flags),effective=len(obs['effective']),observed=True,types=True,storage=obs['storageTests'],
            reject=obs['rejectedBeforeRead'],assets=len(fixed),webFiles=len(full),web=manifest(full),oldWeb=WEB,
            identicalWeb=full==web,unchanged=sum(web.get(k)==v for k,v in full.items()),launcher=h(runner/'play.mjs'),
            runtime=RUNTIME,verify=verify,reachable=obs['reachable'])
save(dest/'proof.json',result)
print(json.dumps(result))
