"""Original game module on the isolated CPU-only host. A single synthetic empty v2 station save per session."""
from pathlib import Path
import json,html.parser,sys,os,hashlib,subprocess,shutil
if not __debug__:raise SystemExit('assertions required')
os.umask(0o077)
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



here=Path(__file__).resolve().parent
stable,candidate,fixtures,mods,work=map(lambda x:Path(x).resolve(),sys.argv[1:6])
mode=sys.argv[6]
assert mode in ['stable','walk']
assert not work.exists()
work.mkdir(mode=0o700)
def sha(b):return hashlib.sha256(b).hexdigest()
def h(p):return sha(p.read_bytes())
def j(p):return json.loads(p.read_bytes())
base=mode=='stable'
app=stable if base else candidate
build='b571493a29fe120239530cf64058295e7b2cf7554e58e7fbf815bd73e974c9e1' if base else j(here/'build.json')['manifest']
assert build in ['b571493a29fe120239530cf64058295e7b2cf7554e58e7fbf815bd73e974c9e1','aa1a9a9b84ff0e7544be667bb69db53a90ce922565bc8abbad2a937077ad07da']
env=dict(PATH=os.environ['PATH'],HOME=str(work),TMPDIR=str(work),LANG='C.UTF-8',NODE_PATH=str(mods),GOMAXPROCS='1',NODE_ENV='production',UV_THREADPOOL_SIZE='2',OMP_NUM_THREADS='1',OPENBLAS_NUM_THREADS='1',RAYON_NUM_THREADS='1')
assert h(app/'play.mjs')==('0ce94d9a3292a4461c4d0aa87f6fe78048ee1d908eccd902c5ad526481645a5c'if base else j(here/'launcher.json')['launcher'])
assert subprocess.check_output(['node','play.mjs','--verify'],cwd=app,env=env,text=True).strip()=='OK 101 '+build
for k,v in {'env.mjs':'304ee553e39b6feb175edadd704b31c33a0444ad9e42dec308055158f496ee7e','lists.mjs':'29f5ab38ec311f4edf8fab5fa978fd708e449c86d91b62ab7d849224379722bb'}.items():
 assert h(fixtures/k)==v
 shutil.copyfile(fixtures/k,work/k)
parser=HTML();parser.feed((app/'web/index.html').read_text())
(work/'dom.json').write_text(json.dumps(parser.rows,ensure_ascii=False,indent=1)+'\n')
index,=[f for f in (app/'web/assets').glob('index-*.js')]
assert h(index)==('201178811fd5b4b79c0adefdb4a59d0d1a6900693efd51867e9442381c4f7a5c'if base else j(here/'build.json')['indexSHA'])
assert h(mods/'three/src/Three.Core.js')=='7058d79a1e5b06173401fbe79d331c4af4c73198c74add964771b5bd7f1afd1b'
pin=dict(web=build,control=base,index='assets/'+index.name,indexSHA=h(index),env=h(work/'env.mjs'),lists=h(work/'lists.mjs'),dom=h(work/'dom.json'),three=h(mods/'three/src/Three.Core.js'),driver=h(here/'native.mjs'))
(work/'pin.json').write_text(json.dumps(pin)+'\n')
db=work/'isolated.sqlite'
assert not db.exists()
os.chdir(work)
os.execvpe('node',['node','--experimental-webstorage','--localstorage-file='+str(db),'--max-old-space-size=3100','--v8-pool-size=1',str(here/'native.mjs'),str(work),str(mods/'three'),str(work),str(work/'cpu.jsonl'),str(app)],env)
