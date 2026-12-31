"""Offline measurement overlay for the verified CloudBrook 876 sources and locked dependencies."""
import hashlib,json,os,subprocess,sys,importlib.util,html.parser
from pathlib import Path
assert __debug__
os.umask(0o077)
here=Path(__file__).resolve().parent
ROOT='9040000a2119be6af4e44487781c897398890d60aab8d9d20800bdeac1a523b3'
WEB='df1be56ee50f45b8656c6f781482c472be0a85fb7af144b202ec68acb158e72e'
sha=lambda b:hashlib.sha256(b).hexdigest()
load=lambda p:json.loads(p.read_bytes())
def put(p,data):
 p.parent.mkdir(parents=True,exist_ok=True)
 with p.open('xb')as f:f.write(data)
def write(f,x):put(f,(json.dumps(x,ensure_ascii=False,indent=1)+'\n').encode())
class HTML(html.parser.HTMLParser):
 def __init__(self):
  super().__init__()
  self.rows=[];self.stack=[]
 def handle_starttag(self,tag,attrs):
  self.rows.append([tag,dict(attrs),self.stack[-1][1]if self.stack else -1,''])
  if tag not in 'meta input img link source hr br area base col embed param track wbr'.split():self.stack.append((tag,len(self.rows)-1))
 def handle_endtag(self,tag):
  if any(k==tag for k,i in self.stack):
   while self.stack.pop()[0]!=tag:pass
 def handle_data(self,data):
  if self.stack and data.strip():self.rows[self.stack[-1][1]][3]+=data.strip()

def prepare(kit,u,d,mode):
 assert mode.startswith('census')
 assert sha((kit/'bundle.json').read_bytes())=='9f52f0d2337e5ae5964b4e8d75533c1f8a7f1e8c351f82379d77c3d1c1132d9a'
 pins=load(kit/'bundle.json')['files']
 builder=kit/'tools/build128.py'
 assert sha(builder.read_bytes())==pins['tools/build128.py']=='6e7d609d5973b0c2f2be51ea4a70f2582a4aaf4d53795c57ae3696d3276de224'
 spec=importlib.util.spec_from_file_location('pinned',builder)
 b=importlib.util.module_from_spec(spec);spec.loader.exec_module(b)
 for k,v in pins.items():
  if k.startswith('node_modules/'):assert sha((u/k).read_bytes())==v,k
  if k.startswith(('ref/','inputs/')):assert sha((kit/k).read_bytes())==v,k
 assert subprocess.check_output(['node','-v']).strip()==b'v24.24.0'
 orig=u/'brook/coach';raw=u/'brook/web1';app=u/'CloudBrook-Private'
 base=b.inventory(orig);web=b.inventory(app/'web')
 assert b.digest(base)==ROOT and len(base)==876 and len(web)==101 and b.manifest(web)==WEB
 assert len(pins)==5984 and sha((raw/'observed.json').read_bytes())=='93ffd64a18bb4acece1d0fad05c87780ea06636131bd0db242c9667d2330bcb2'
 assert sha((app/'play.mjs').read_bytes())=='9b253ca6be0a06f9103151fb4a3fd347fc44bd819c2a81d2ce52f1fc73577974'
 assert subprocess.check_output(['node','play.mjs','--verify'],cwd=app,text=True).strip()=='OK 101 '+WEB
 flags=load(u/'brook/flags.json');actual=load(raw/'observed.json')
 assert len(flags)==40 and len(actual['effective'])==57
 assert all(actual['effective']['VITE_WS_PRIVATE_P0_'+k]=='1'for k in ('RAIL_127','TIDE_127K','MOTION_83'))
 source=d/'source';deps=source/'node_modules'
 if not source.exists():
  for k,v in base.items():put(source/k,v)
  deps.mkdir()
  for k in (u/'node_modules').iterdir():
   if not k.name.startswith('.vite'): (deps/k.name).symlink_to(k,target_is_directory=k.is_dir())
 assert b.inventory(source)==base and not list(source.glob('.env*'))
 pub=u/'public';assets=b.inventory(pub)
 assert len(assets)==70 and assets.items()<=web.items()
 obs=kit/'ref/observe.mjs'
 hook=obs.read_text()
 assert hook.count('plugins:[cfg]')==1
 obsFile=d/('observe-'+mode+'.mjs')
 adjusted=('import {probe,verify} from '+json.dumps((here/('inner.mjs' if mode.startswith('census-inner') else 'overlay.mjs')).as_uri())+';\n'+hook.replace('plugins:[cfg]','plugins:[cfg,probe]')+'\nverify();\n').encode()
 if obsFile.exists():assert obsFile.read_bytes()==adjusted
 else:put(obsFile,adjusted)
 disk=kit/'inputs/field-habitat-v1/districts.json';flora=kit/'inputs/flora.json'
 out=d/mode;out.mkdir()
 env=dict(HOME=str(out),PATH=os.environ['PATH'],LANG='C.UTF-8',GOMAXPROCS='1',OPENBLAS_NUM_THREADS='1',OMP_NUM_THREADS='1',RAYON_NUM_THREADS='1',UV_THREADPOOL_SIZE='1')|flags
 env.update(WS_M04_69='1',NODE_ENV='production',WS_M02_DISTRICTS=str(disk),WS_M02_DISTRICT_SHA256=sha(disk.read_bytes()),
  WS_M02_PUBLIC=str(pub),WS_PRIVATE_C03_MODEL=str(pub/'liora.glb'),WS_U01_FLORA_INSTANCES=str(flora),
  WS_U01_FLORA_SHA256=sha(flora.read_bytes()),WS_U01_RETURN_COLD=sha(web['v01f/return-closed.json']),
  WS_M02_SHAFT_PIN=sha(web['v01f/ridge-tide-site.json']),WS_U01_RETURN_MOUTH_PILOT='lap')
 for n in 'M02_UNIFIED M02_DUAL M02_THROUGH U01_JOINT U01_G U01_REGIONAL U01_NORTH U01_SIGHT U01_V2_COPY U01_G_MANUAL_LIFT U01_G_S43'.split():env['WS_'+n]='1'
 with (out/'compile.log').open('x')as log:
  subprocess.run(['node','--v8-pool-size=1',obsFile,out,u/'brook/flags.json','B',mode],cwd=source,env=env,check=True,stdout=log,stderr=subprocess.STDOUT)
 assert load(out/'observed.json')==actual and b.inventory(source)==base and b.inventory(orig)==base
 page=out/'web/index.html'
 marker=b'  </head>'
 assert page.read_bytes().count(marker)==1
 page.write_bytes(page.read_bytes().replace(marker,b'    <style>'+(kit/'ref/walk.css').read_bytes()+b'</style>\n'+marker))
 files=b.inventory(out/'web')
 assert len(files)==31 and set(files).isdisjoint(assets)
 for k,v in assets.items():b.link(pub/k,out/'web'/k)
 files=files|assets
 assert len(files)==101 and assets.items()<=files.items()
 parser=HTML();parser.feed(files['index.html'].decode())
 write(out/'dom.json',parser.rows);write(out/'package.json',dict(type='module'))
 stamp=dict(mode=mode,source=ROOT,raw=WEB,observed=b.manifest(files),files=len(files),fixed=70,flags=57,proof=sha((raw/'observed.json').read_bytes()))
 write(out/'trace-build.json',stamp);print(stamp)
if __name__=='__main__':prepare(*(Path(x).resolve()for x in sys.argv[1:4]),sys.argv[4])
