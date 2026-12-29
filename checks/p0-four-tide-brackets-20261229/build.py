"""Build only into a fresh private directory from the verified 127K Four tree."""
import hashlib,os,re,sys,json,subprocess
from pathlib import Path
from identity import BASE,BOOT,SOURCE,MANIFEST,RUNTIME,sha,digest,original,validate_runner,pack
assert __debug__
os.umask(0o077)
here=Path(__file__).resolve().parent
base,delivery,inputs,observer,dest=[Path(p).resolve()for p in sys.argv[1:6]]
mode=sys.argv[6]
assert mode in ('on','off','reverse','baseline')
flag='VITE_WS_PRIVATE_P0_TIDE_FORMS'
allowed={'src/cartography/p0-tide-forms.ts','src/cartography/rail-lift-view.ts','tools/m04-69.mjs'}
j=lambda p:json.loads(p.read_bytes())
h=digest
def inventory(t):
    return {p.relative_to(t).as_posix():p.read_bytes()for k in t.iterdir()if k.name!='node_modules'
       for p in ([k]if k.is_file()else k.rglob('*'))if p.is_file()and not p.is_symlink()}
def tree(d):
    a=hashlib.sha256()
    for k,b in sorted(d.items()):a.update(k.encode()+b'\0'+b+b'\0')
    return a.hexdigest()
def manifest(d):return sha(pack([dict(name=k,bytes=len(v),sha256=sha(v))for k,v in sorted(d.items())]))
def pins(d):
    pf=json.loads(d['tools/m04-69.mjs'].split(b'const proof=')[1].split(b'\nfunction attachRidge')[0])
    assert all(sha(d[k])==v for k,v in pf['files'].items())
    return pf
assert not dest.exists() and not dest.is_relative_to(base) and not dest.is_relative_to(delivery)
assert h(observer)=='ec261255cd8d724178e87f848675fe942e2f41f8bc2385918b13e09862ec041a'
source=original(delivery)
assert source['node']=='v24.24.0'
raw=inventory(base/'coach')
assert tree(raw)==SOURCE and len(raw)==857 and len(pins(raw)['files'])==83
versions={'typescript':'5.9.3','three':'0.180.0','@types/three':'0.180.0','@dimforge/rapier3d-compat':'0.17.3',
          'vite':'6.4.6','esbuild':'0.25.12','playwright':'1.66.0','@napi-rs/canvas':'0.1.100'}
for name,v in versions.items():assert j(base/'coach/node_modules'/name/'package.json')['version']==v
flags=j(base/'flags.json')
assert len(flags)==40 and flags=={**pins(raw)['flags'],'VITE_WS_PRIVATE_P0_RAIL_127':'1','VITE_WS_PRIVATE_P0_TIDE_127K':'1'}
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
delta=b'' if mode=='baseline'else (here/'candidate.patch').read_bytes()
if delta:
    assert set(x.decode()for x in re.findall(rb'^\+\+\+ b/(.*)$',delta,re.M))==allowed
    assert set(x.decode()for x in re.findall(rb'^--- a/(.*)$',delta,re.M))==allowed-{'src/cartography/p0-tide-forms.ts'}
def apply(root,reverse=False,only=False):
    if not delta:return
    for test in ([True]if only else[True,False]):
        subprocess.run(['git','apply','--no-index','--whitespace=error-all',*(['--reverse']if reverse else[]),
            *(['--check']if test else[]),'-'],cwd=root,input=delta,check=True)
apply(base/'coach',only=True)
dest.mkdir();code=dest/'coach';code.mkdir()
for k,b in raw.items():
    if k in allowed:put(code/k,b)
    else:link(base/'coach'/k,code/k)
mods=code/'node_modules';mods.mkdir()
for item in (base/'coach/node_modules').iterdir():
    if not item.name.startswith('.'):(mods/item.name).symlink_to(item.resolve())
apply(code)
edit=inventory(code)
assert {k for k in set(raw)|set(edit) if raw.get(k)!=edit.get(k)}==(allowed if delta else set())
apply(code,True,mode!='reverse')
before=inventory(code)
assert before==(raw if mode in ('baseline','reverse')else edit)
pf=pins(before);prior=pins(raw)
assert all(pf['files'][k]==v for k,v in prior['files'].items()if k not in allowed)
assert pf['flags']==prior['flags']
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
with (dest/'build.log').open('x')as log:
    subprocess.run(['nice','-n','19','node',observer,dest,dest/'flags.json','B'],env=venv,cwd=code,
        stdout=log,stderr=subprocess.STDOUT,check=True)
obs=j(dest/'observed.json')
assert obs['flags']==flags and len(obs['effective'])==57+(mode=='on')
assert obs['storageTests']==30 and obs['rejectedBeforeRead']==6 and obs['reachable']==obs['chunks']==29
assert obs['m04Plugins']==obs['mainVisits']==1 and len(obs['mounts'])==7 and set(obs['mounts'].values())=={1}
clean=json.loads(json.dumps(obs))
if mode=='on':
    for k in ['flags','effective']:assert clean[k].pop(flag)=='1'
built=inventory(dest/'web')
assert not set(fixed)&set(built)
css,=re.findall(b'<style>(.*?)</style>',web['index.html'],re.S)
assert sha(css)=='b99270039b3c72021364d5f138268beae98242d75c7ad03ae82980d6c664cfcd'
built['index.html']=change(built['index.html'],b'  </head>',b'    <style>'+css+b'</style>\n  </head>')
full=built|fixed
assert len(full)==101 and all(full[k]==web[k] for k in fixed)
graph=b'\n'.join(b for k,b in full.items()if k.endswith('.js'))
assert (b'__tideForms'in graph)==(mode=='on')
assert all(k.encode() in graph for k in ['召唤潮汐矿车','紧急停车','空车升井中','辅助试停','制动停车'])
assert b'p0.return.band.'not in graph and b'Unexpected S43'in graph and b'__p0Static132'not in graph and b'__p132FourS43'not in graph
if mode!='on':assert web==full
runner=dest/'runner'
for k,b in full.items():
    dst=runner/'web'/k
    if k=='index.html':put(dst,b)
    else:link((public if k in fixed else dest/'web')/k,dst)
for k in inventory(delivery/'runtime'):link(delivery/'runtime'/k,runner/'runtime'/k)
boot=change((delivery/'play.mjs').read_text(),MANIFEST,manifest(full))
put(runner/'play.mjs',boot)
verify=subprocess.check_output(['node','play.mjs','--verify'],cwd=runner,text=True,env=common).strip()
assert verify=='OK 101 '+manifest(full)
assert inventory(runner/'web')==full and inventory(runner/'runtime')==inventory(delivery/'runtime')
assert inventory(code)==before and original(delivery)==source and inventory(base/'coach')==raw
result=dict(mode=mode,base=BASE,source=tree(before),baseRoot=SOURCE,files=len(before),edits=sorted(allowed)if delta else[],patch=sha(delta)if delta else None,
    flags=len(flags),effective=len(obs['effective']),observed=sha(pack(clean)),pins=len(pf['files']),types=True,storage=obs['storageTests'],
    reject=obs['rejectedBeforeRead'],assets=len(fixed),webFiles=len(full),web=manifest(full),oldWeb=MANIFEST,
    identicalWeb=full==web,unchanged=sum(web.get(k)==v for k,v in full.items()),launcher=h(runner/'play.mjs'),
    runtime=RUNTIME,verify=verify,reachable=obs['reachable'],versions=versions)
save(dest/'proof.json',result)
print(json.dumps(result))
