# Derived from ../p0-meadow-source-20261231/observe.py, using its exact reference recipe.
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent.parent/'p0-meadow-source-20261231'))
from baseline import *
import html.parser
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
def observe(base,code,raw,out,mode):
 assert mode in ('profile','A','B') and digest(inventory(code))==SOURCE
 assert digest(inventory(base/'coach'))==SOURCE and manifest(inventory(base/'runner/web'))==WEB
 before=inventory(code);stamp=load(raw/'result.json')
 assert stamp['web']==WEB and digest(before)==stamp['source'] and manifest(inventory(raw/'web'))==stamp['web']
 assert len(before)==849 and not out.exists() and not list(code.glob('.env*'))
 out.mkdir()
 pub=base/'public';disk=base/'inputs/field-habitat-v1/districts.json';flora=base/'inputs/flora.json'
 orig=inventory(base/'runner/web')
 assert inventory(pub)=={k:v for k,v in orig.items()if fixed(k)}
 rec=load(base/'recipe.json')
 assert sha((base/'recipe.json').read_bytes())==load(base/'recovery.json')['recipe']
 env=dict(HOME=str(out),PATH=os.environ['PATH'],LANG='C.UTF-8',GOMAXPROCS='1',RAYON_NUM_THREADS='1',UV_THREADPOOL_SIZE='1')|rec['flags']
 env.update(NODE_ENV='production',WS_M02_DISTRICTS=str(disk),WS_M02_DISTRICT_SHA256=sha(disk.read_bytes()),
  WS_M02_PUBLIC=str(pub),WS_PRIVATE_C03_MODEL=str(pub/'liora.glb'),WS_U01_FLORA_INSTANCES=str(flora),
  WS_U01_FLORA_SHA256=sha(flora.read_bytes()),WS_U01_RETURN_COLD=sha(orig['v01f/return-closed.json']),
  WS_M02_SHAFT_PIN=sha(orig['v01f/ridge-tide-site.json']),WS_U01_RETURN_MOUTH_PILOT='lap')
 for n in 'M02_UNIFIED M02_DUAL M02_THROUGH U01_JOINT U01_G U01_REGIONAL U01_NORTH U01_SIGHT U01_V2_COPY U01_G_MANUAL_LIFT U01_G_S43'.split():env['WS_'+n]='1'
 with (out/'observe.log').open('w')as log:
  subprocess.run(['node','--v8-pool-size=1',Path(__file__).resolve().with_name('tap.mjs'),out/'web',mode],cwd=code,env=env,check=True,stdout=log,stderr=subprocess.STDOUT)
 assert inventory(code)==before and digest(before)==SOURCE
 for k,v in inventory(pub).items():
  f=out/'web'/k;f.parent.mkdir(exist_ok=True,parents=True);os.link(pub/k,f)
 s=inventory(out/'web')
 assert len(s)==100
 parser=HTML();parser.feed(s['index.html'].decode())
 assert any(a.get('id')=='world' for _,a,_,_ in parser.rows)
 write(out/'dom.json',parser.rows)
 write(out/'package.json',dict(type='module'))
 write(out/'trace-build.json',dict(mode=mode,raw=stamp['web'],source=stamp['source'],observed=manifest(s),files=len(s)))
 print(load(out/'trace-build.json'))
if __name__=='__main__':observe(*(Path(t).resolve()for t in sys.argv[1:5]),sys.argv[5])
