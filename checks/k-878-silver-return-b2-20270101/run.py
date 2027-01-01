"""Verify and run the same Web entry on the native CPU host with an empty test namespace."""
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

app,fixtures,mods,work=map(lambda x:Path(x).resolve(),sys.argv[1:5])
assert not work.exists()
work.mkdir(mode=0o700)
def sha(b):return hashlib.sha256(b).hexdigest()
def h(p):return sha(p.read_bytes())
def j(p):return json.loads(p.read_bytes())

build='781bdc8e9b83e1d8d3b1b0cc7d8eeadac86451729c1a91cbcfea27db0089ac62'
env=dict(MALLOC_ARENA_MAX='2',MALLOC_TRIM_THRESHOLD_='131072',PATH=os.environ['PATH'],HOME=str(work),TMPDIR=str(work),LANG='C.UTF-8',NODE_PATH=str(mods),GOMAXPROCS='1',NODE_ENV='production',UV_THREADPOOL_SIZE='2',OMP_NUM_THREADS='1',OPENBLAS_NUM_THREADS='1',RAYON_NUM_THREADS='1')
assert h(app.parent/'files.json')=='78086dd9d88a842eef246a715835821ae2eaf5af1429c847b31d16a8941e67fe'
files=j(app.parent/'files.json')
assert len(files)==121 and {p.relative_to(app).as_posix():h(p)for p in app.rglob('*') if p.is_file()}==files
assert h(app/'play.mjs')=='d80771d1c5162fb889d9e0a7697550d57b5469fa93fca1988b1d77b53a1bf6ce'
assert subprocess.check_output(['node','play.mjs','--verify'],cwd=app,env=env,text=True).strip()=='OK 101 '+build
for k,v in {'env.mjs':'304ee553e39b6feb175edadd704b31c33a0444ad9e42dec308055158f496ee7e','lists.mjs':'29f5ab38ec311f4edf8fab5fa978fd708e449c86d91b62ab7d849224379722bb'}.items():
 assert h(fixtures/k)==v
 shutil.copyfile(fixtures/k,work/k)
parser=HTML();parser.feed((app/'web/index.html').read_text())
(work/'dom.json').write_text(json.dumps(parser.rows,ensure_ascii=False,indent=1)+'\n')
index,=[f for f in (app/'web/assets').glob('index-*.js')]
assert h(index)=='c0f1a7c54941e50e114d43eb2f0f7a4a810fd8a4ac8e5cd7aac59f895236d1c7'
assert h(mods/'three/src/Three.Core.js')=='7058d79a1e5b06173401fbe79d331c4af4c73198c74add964771b5bd7f1afd1b'
pin=dict(web=build,source='5cb5bdcd19431db0ccfe3d9c0e7ce5f7bf16382f828192f9c4afca26a22bb219',launcher=h(app/'play.mjs'),index='assets/'+index.name,indexSHA=h(index),env=h(work/'env.mjs'),lists=h(work/'lists.mjs'),dom=h(work/'dom.json'),three=h(mods/'three/src/Three.Core.js'),driver=h(here/'trip.mjs'),commands=h(here/'route.txt'))
(work/'pin.json').write_text(json.dumps(pin)+'\n')
s=(here/'trip.mjs').read_text()
assert not any(k in s for k in ['setItem(','removeItem(','.clear(','isTrusted:true','isTrusted: true','game.warp','setTranslation','setNextKinematic','setClock(','world.step(','setEnabled(','chart.pick','new SaveBook','eval(','setVelocity(','setLinvel(','setNextKinematicTranslation'])
assert h(here/'route.txt')==pin['commands']
db=work/'isolated.sqlite'
assert not db.exists()
os.chdir(work)
os.execvpe('node',['node','--experimental-webstorage','--localstorage-file='+str(db),'--max-old-space-size=2210','--expose-gc','--v8-pool-size=1',str(here/'trip.mjs'),str(work),str(mods/'three'),str(work),str(work/'trip.jsonl'),str(app)],env)
