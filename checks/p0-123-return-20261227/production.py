"""Build or roll back from the authenticated cloud source. No distribution or browser."""
from pathlib import Path
import json,hashlib,os,subprocess,sys,shutil,difflib,re
assert __debug__
here=Path(__file__).resolve().parent
base,inputs,public,observer,css,dest=map(lambda p:Path(p).resolve(),sys.argv[1:7])
mode=sys.argv[7];assert mode in ['prepare','on','off','reverse']
def j(p):return json.loads(p.read_bytes())
def sha(b):return hashlib.sha256(b).hexdigest()
def save(p,obj):p.write_text(json.dumps(obj,ensure_ascii=False,indent=2)+'\n')
def h(p):return sha(p.read_bytes())
def inventory(root):
 return {f.relative_to(root).as_posix():f.read_bytes() for p in root.iterdir() if p.name!='node_modules' for f in ([p] if p.is_file() else p.rglob('*')) if f.is_file()}
def tree(files):
 s=hashlib.sha256()
 for k,b in sorted(files.items()):s.update(k.encode()+b'\0'+b+b'\0')
 return s.hexdigest()
def patch(code,q,reverse=False):
 for check in (True,False):
  subprocess.run(['git','apply','--no-index','--whitespace=error-all',*(['--reverse'] if reverse else []),*(['--check'] if check else []),'-'],cwd=code,input=q,check=True)
def change(src,k,v):
 assert src.count(k)==1
 return src.replace(k,v)
def manifest(web):
 return sha(json.dumps([dict(name=k,bytes=len(v),sha256=sha(v)) for k,v in sorted(web.items())],ensure_ascii=False,separators=(',',':')).encode())
source=inventory(base/'coach');web=inventory(base/'runner/web');anchor=j(base/'result.json')
assert tree(source)==anchor['source']=='c904e5237d2bdf7475369a4d2f63e4f299c8aaa3604ed359727206854fd96513'
assert manifest(web)==anchor['web']=='84b734187b5d1213b64965e5cae3a1ad08b603a232fc51af2a4362e9a13f90cb'
assert len(source)==854 and len(web)==101
assert h(observer)=='ec261255cd8d724178e87f848675fe942e2f41f8bc2385918b13e09862ec041a'
assert h(css)==anchor['uiCSS']
fixed=inventory(public)
assert len(fixed)==70 and all(web[k]==v for k,v in fixed.items())
assert subprocess.check_output(['node','-v']).strip()==b'v24.24.0'
for k,v in anchor['versions'].items():assert j(base/'coach/node_modules'/k/'package.json')['version']==v
assert not dest.exists()
dest.mkdir();code=dest/'coach'
shutil.copytree(base/'coach',code,symlinks=True)
first=(here/'candidate.patch').read_bytes()
patch(code,first)
native=inventory(code)
assert tree(native)=='01dcbfcb86af6e071fe342455fe9afc7a10313e639f6965b3fc7d918576e03e4'
changed=sorted(k for k in native if source.get(k)!=native[k])
assert changed==['src/cartography/m02-return-'+t+'.ts' for t in ['bands.local','shared-mesh','unified-closed']]
lock='tools/m04-69.mjs'
s=source[lock].decode()
name='VITE_WS_PRIVATE_P0_RETURN_123'
q=change(s,'  for(const [key,v] of Object.entries(proof.flags))','  const active=env.'+name+'==="1"?{...proof.flags,'+name+':"1"}:proof.flags\n  for(const [key,v] of Object.entries(active))')
q=change(q,'Object.hasOwn(proof.flags,k)','Object.hasOwn(active,k)')
q=change(q,'  "files": {\n','  "files": {\n'+''.join('    "'+k+'": "'+sha(native[k])+'",\n' for k in changed))
second=''.join(difflib.unified_diff(s.splitlines(True),q.splitlines(True),'a/'+lock,'b/'+lock,n=2)).encode()
if mode=='prepare':
 (here/'build-lock.patch').write_bytes(second)
else:assert second==(here/'build-lock.patch').read_bytes()
patch(code,second)
if mode=='reverse':
 patch(code,second,True);patch(code,first,True)
before=inventory(code)
if mode=='reverse':assert before==source
else:assert before==native|{lock:q.encode()}
if mode=='prepare':
 print(tree(before));sys.exit()
flags=j(base/'flags.json')
if mode=='on':flags[name]='1'
save(dest/'flags.json',flags)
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
subprocess.run(['nice','-n','19','node',observer,dest,dest/'flags.json','B'],env=venv,cwd=code,check=True)
obs=j(dest/'observed.json')
expect=j(base/'result.json')['observed']
if mode=='on':expect['flags'][name]='1';expect['effective'][name]='1'
assert obs==expect
raw=inventory(dest/'web')
assert set(raw).isdisjoint(fixed)
raw['index.html']=change(raw['index.html'],b'  </head>',b'    <style>'+css.read_bytes()+b'</style>\n  </head>')
full=raw|fixed
assert len(full)==101 and all(full[k]==web[k] for k in fixed)
graph=b'\n'.join(b for k,b in full.items() if k.endswith('.js'))
assert (b'p0.return.band.' in graph)==(mode=='on')
assert b'VITE_WS_PRIVATE_P0_RETURN_123' not in graph
assert all(k.encode() in graph for k in ['召唤潮汐矿车','紧急停车','空车升井中','辅助试停','制动停车'])
if mode=='reverse':assert full==web
assert inventory(code)==before and inventory(base/'coach')==source and inventory(base/'runner/web')==web
data=dict(mode=mode,source=tree(before),runtimeSource=tree(native) if mode!='reverse' else tree(source),sourceFiles=len(before),flags=len(flags),effective=len(obs['effective']),unchangedAssets=len(fixed),observed=obs==expect,mounts=obs['mounts'],storage=obs['storageTests'],copyReject=obs['rejectedBeforeRead'],entries=len(full),unchangedByPath=sum(web.get(k)==v for k,v in full.items()),manifestInMemory=manifest(full),baseManifest=manifest(web),chunks=obs['chunks'],reachable=obs['reachable'],hasBandCode=b'p0.return.band.' in graph,byteExact=web==full)
save(dest/'proof.json',data);print(json.dumps(data))
