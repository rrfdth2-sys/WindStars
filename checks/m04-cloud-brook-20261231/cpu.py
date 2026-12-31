"""Boot the stock or candidate production html with the CPU-only DOM adapter."""
from pathlib import Path
import hashlib,html.parser,json,os,sys,shutil,subprocess
if not __debug__:raise RuntimeError("assertions required")
os.umask(0o077)
runner,env,forge,out=map(lambda p:Path(p).resolve(),sys.argv[1:5])
role=sys.argv[5];assert role in ('aerie','brook')
here=Path(__file__).resolve().parent
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(env)=='c9c969f15770e06e2796fc2e3625630e3409960736014bae02dce0bb5d932086'
class HTML(html.parser.HTMLParser):
 def __init__(self):super().__init__();self.rows=[];self.stack=[]
 def handle_starttag(self,t,a):
  self.rows.append([t,dict(a),self.stack[-1][1]if self.stack else -1,''])
  if t not in 'meta input img link source hr br area base col embed param track wbr'.split():self.stack.append((t,len(self.rows)-1))
 def handle_endtag(self,t):
  if any(k==t for k,i in self.stack):
   while self.stack.pop()[0]!=t:pass
 def handle_data(self,data):
  if self.stack and data.strip():self.rows[self.stack[-1][1]][3]+=data.strip()
out.mkdir()
assert (out.parent/'node_modules/@napi-rs/canvas/package.json').exists()
a=runner/'web';d=out/'web';parser=HTML();parser.feed((a/'index.html').read_text())
(out/'dom.json').write_text(json.dumps(parser.rows))
(out/'package.json').write_text('{"type":"module"}')
for name in ['play.mjs','capture.mjs']:
 shutil.copyfile(here/name,out/name)
shutil.copyfile(env,out/'env.mjs')
for p in a.rglob('*'):
 if not p.is_file():continue
 target=d/p.relative_to(a);target.parent.mkdir(exist_ok=True,parents=True)
 os.link(p,target)
import zipfile
assert sha(forge)=='e4e5063124ea2a2a92024b1cf61217c1dffc9f45230ee1a6cbebe64fbdac46fa'
with zipfile.ZipFile(forge)as z:
 for k in ['ref.json','poses.json']:(out/k).write_bytes(z.read('source/'+k))
subprocess.run(['node','--check','play.mjs'],cwd=out,check=True)
subprocess.run(['node','--v8-pool-size=1','play.mjs',role],cwd=out,check=True,env=dict(PATH=os.environ['PATH'],HOME=str(out),
 LANG='C.UTF-8',GOMAXPROCS='1',RAYON_NUM_THREADS='1',UV_THREADPOOL_SIZE='1',OMP_NUM_THREADS='1'),timeout=270)
