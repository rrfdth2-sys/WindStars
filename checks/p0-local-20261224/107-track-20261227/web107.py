"""Two isolated short high-quality entries using the verified offline launcher and built-in counters."""
from pathlib import Path
import os,sys,hashlib,shutil,json
if not __debug__:raise SystemExit("use assertions")
os.umask(0o077)
A,L=(Path(p).resolve() for p in sys.argv[1:])
for f,h in {'prepare.py':'065de75d636dfc0be793040043fe6ae3df9d57a919022687d6f0b611edbf19bb','entry.mjs':'94bf15f8e1ef125a0e2f69dd053a3d6ecabb66cfdf09eb3e2ce8c9d09f16894f','positions.json':'d67c2965ca6789f0a4e36392cea51b0344a1ba8beffb8c8d6bb003b377ebf24d','serial.py':'d814a96425ea4aae9fb4cc9c640b9bbd67a70e4a016888429237a15cf42081a6'}.items():
 assert hashlib.sha256((A/f).read_bytes()).hexdigest()==h
sys.path.insert(0,str(A))
from prepare import *
def one(s,a,b):
 assert s.count(a)==1,a
 return s.replace(a,b)
def putSame(p,b):
 if p.exists():assert p.read_bytes()==b
 else:put(p,b)
def stage(v):
 src=(L/('stock' if v=='A' else 'on')).resolve()
 dst=L/('test'+v)
 base=WEB if v=='A' else '42feaa8eb47709a91c06c19a49a1e296ed464ec902a45502ebaba044652db4f1'
 verify(src,base)
 f=next((src/'web/assets').glob('index-*.js'))
 pin='3716feb44d7bd19db623f510c036d15b1c7755a91bb7adacf8fa65ef53dfeedb' if v=='A' else '27168a50b9383ae40a201559f4681d87e987e417095a49f807074dee3f433daa'
 assert file(f)==pin
 b=f.read_text()
 edits=json.loads((A/'positions.json').read_bytes())['index-s-doAdq0.js']['insertions'][:4]
 assert b[1148269:1148276]=='so(f1),'
 orig=next((L/'stock/web/assets').glob('index-*.js')).read_text()
 for i,t in edits:assert b[i-16:i+16]==orig[i-16:i+16]
 # Read the existing P0-55 cumulative solver/query counters at each end of simulate().
 t=edits[0][1]
 t=one(t,'this.row={label:this.flag,ms:{}}','this.c=globalThis.__meter107();this.q=globalThis.__reads107();this.row={label:this.flag,ms:{}}')
 t=one(t,'r.total=this.last-this.start;','''r.total=this.last-this.start;
 const m=globalThis.__meter107(),q=globalThis.__reads107();
 r.solver=m[0]-this.c[0];r.solves=m[1]-this.c[1];r.queries=q[0]-this.q[0];r.readMs=q[1]-this.q[1];''')
 edits[0][1]=t
 for anchor,ins in [('return Object.defineProperty(l,"__p0Frames55"', 'globalThis.__reads107=()=>[e,o];'),('x.step=function(..._){const P=b;', 'globalThis.__meter107=()=>[b.solver,b.solverCalls];')]:
  assert b.count(anchor)==1
  edits.append([b.index(anchor),ins])
 instrumented=b
 for i,ins in sorted(edits,reverse=True):instrumented=instrumented[:i]+ins+instrumented[i:]
 reverse=instrumented
 for i,ins in sorted(edits):
  assert reverse[i:i+len(ins)]==ins
  reverse=reverse[:i]+reverse[i+len(ins):]
 assert reverse==b
 if not dst.exists():
  dst.mkdir()
  for d in ['web','runtime']:shutil.copytree(src/d,dst/d)
  (dst/'web/assets'/f.name).write_text(instrumented)
 assert (dst/'web/assets'/f.name).read_text()==instrumented
 web=manifest(dst/'web')
 putSame(dst/'play.mjs',one((src/'play.mjs').read_text(),base,web).encode())
 verify(dst,web)
 old=inventory(src/'web');new=inventory(dst/'web')
 assert old.keys()==new.keys() and [k for k in old if old[k]!=new[k]]==['assets/'+f.name]
 return {'test'+v:web,'test'+v+'Launcher':file(dst/'play.mjs'),'proof'+v:dict(base=base,chunk=pin,observed=sha(instrumented.encode()),edits=len(edits),reversed=True)}
info={**stage('A'),**stage('B')}
putSame(L/'identity.json',(json.dumps(info,indent=2)+'\n').encode())
e=(A/'entry.mjs').read_text()
e=e[:e.index('const testSeed=')]+"""const fixture=read(join(root,'near-A/input.json'));
assert.equal(hash(fixture),'490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6');
const testSeed=JSON.stringify(JSON.parse(fixture));
"""+e[e.index("const k='windstars.save.2'"):]
e=one(e,'{"open":[0],"found":[]}', '{"open":[0,1],"found":[5,20]}') if e.count('{"open":[0],"found":[]}')==1 else one(e,"['wind-stars-v1','{\"open\":[0],\"found\":[]}'", "['wind-stars-v1','{\"open\":[0,1],\"found\":[5,20]}'")
e=one(e,"variant===\"after\"?1:4","1")
e=one(e,'Math.hypot(init.avatar[0],init.avatar[2]-115)<.25','Math.hypot(init.avatar[0]+49.5216504,init.avatar[2]+198.9967633)<.3')
e=one(e,"[['idle',8],['walk',12],['turn',8],['stop',8]]","[['idle',4],['walk',14],['stop',5]]")
e=one(e,"if(label==='turn')key('KeyW',false);","if(label==='stop')key('KeyW',false);")
e=one(e,"if(variant==='after')while(c.__p0SealedRead().steps<84)","while(c.__p0SealedRead().steps<96)")
e=one(e,'r.receiver&&r.yardHidden&&r.alive','r.receiver&&r.alive')
e=one(e," console.log('104 completed'", """ assert(data.rows.some(r=>!r.yardHidden)&&data.rows[0].yardHidden);
 assert(data.steps.every(r=>r.solves===1&&r.total>0&&r.queries>0));
 console.log('104 completed'""")
putSame(L/'entry.mjs',e.encode())
putSame(L/'serial.py',(A/'serial.py').read_bytes())
subprocess.run(['node','--check',str(L/'entry.mjs')],check=True)
print(json.dumps(info))
