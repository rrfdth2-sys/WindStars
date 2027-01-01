"""Replay the exact archived input order against an empty native host. No generated position, save or avatar state."""
import lzma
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

build='aa1a9a9b84ff0e7544be667bb69db53a90ce922565bc8abbad2a937077ad07da'
raw=lzma.decompress((here/'touch.jsonl.xz').read_bytes())
assert sha(raw)=='80009ecc586857a1b72a64b8734b600c407cb06d7f241bfc30527d7356661123'
rows=list(map(json.loads,raw.splitlines()))
gestures=[v for v in rows if v['tag']=='input']
assert len(gestures)==23 and all(r['trusted']and r['hit']and r['device']=='touch'for r in gestures)
stick=next(r for r in rows if r['tag']=='surface'and r['stage']=='spawn')['buttons']['stick']
assert (stick['x'],stick['y'],stick['w'],stick['h'])==(87,303,110,110)
# Only previously delivered contact events and the measured joystick layout enter the replay host.
public={k:stick[k]for k in ('x','y','w','h')}
(work/'contacts.json').write_text(json.dumps(dict(box=public,events=gestures))+'\n')
env=dict(PATH=os.environ['PATH'],HOME=str(work),TMPDIR=str(work),LANG='C.UTF-8',NODE_PATH=str(mods),GOMAXPROCS='1',NODE_ENV='production',UV_THREADPOOL_SIZE='2',OMP_NUM_THREADS='1',OPENBLAS_NUM_THREADS='1',RAYON_NUM_THREADS='1')
assert h(app/'play.mjs')=='00e2975f20da9546fadcd73e10e8842a335da103daaadfb94feda76f39991383'
assert subprocess.check_output(['node','play.mjs','--verify'],cwd=app,env=env,text=True).strip()=='OK 101 '+build
for k,v in {'env.mjs':'304ee553e39b6feb175edadd704b31c33a0444ad9e42dec308055158f496ee7e','lists.mjs':'29f5ab38ec311f4edf8fab5fa978fd708e449c86d91b62ab7d849224379722bb'}.items():
 assert h(fixtures/k)==v
 shutil.copyfile(fixtures/k,work/k)
parser=HTML();parser.feed((app/'web/index.html').read_text())
(work/'dom.json').write_text(json.dumps(parser.rows,ensure_ascii=False,indent=1)+'\n')
index,=[f for f in (app/'web/assets').glob('index-*.js')]
assert h(index)=='19f05932955c5624dabc542789c3a6f3f5353cb83d9d6b1b5f48f066a65a4f67'
assert h(mods/'three/src/Three.Core.js')=='7058d79a1e5b06173401fbe79d331c4af4c73198c74add964771b5bd7f1afd1b'
pin=dict(web=build,control=False,trace=sha(raw),index='assets/'+index.name,indexSHA=h(index),env=h(work/'env.mjs'),lists=h(work/'lists.mjs'),dom=h(work/'dom.json'),three=h(mods/'three/src/Three.Core.js'),driver=h(here/'explain.mjs'))
(work/'pin.json').write_text(json.dumps(pin)+'\n')
db=work/'isolated.sqlite'
assert not db.exists()
os.chdir(work)
os.execvpe('node',['node','--experimental-webstorage','--localstorage-file='+str(db),'--max-old-space-size=3100','--v8-pool-size=1',str(here/'explain.mjs'),str(work),str(mods/'three'),str(work),str(work/'cpu.jsonl'),str(app)],env)
