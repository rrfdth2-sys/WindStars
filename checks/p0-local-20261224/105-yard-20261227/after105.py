"""Add reversible counters and clocks at the same boundaries in the opt-in build."""
from pathlib import Path
import sys,json,shutil
A,L=map(lambda x:Path(x).resolve(),sys.argv[1:])
sys.path.insert(0,str(A))
from prepare import *
src=L/'on';dst=L/'farB'
info=json.loads((src/'candidate.json').read_bytes())
verify(src,info['web'])
dst.mkdir()
for k in ('web','runtime'):shutil.copytree(src/k,dst/k)
record=[]
for j,(name,x) in enumerate(json.loads((A/'positions.json').read_bytes()).items()):
 key=('index','m02-unified-yard.local','sealed-cells')[j]
 f=next((dst/'web/assets').glob(key+'-*.js'))
 b=f.read_text()
 orig=(L/'stock/web/assets'/name).read_text()
 edits=[]
 def tag(k,t,extra=0):
  assert b.count(k)==1,(k,b.count(k))
  edits.append((b.index(k)+extra,t))
 if j==1:
  old=[t for i,t in x['insertions']]
  tag('F.prepareFixed(M),t',old[0])
  tag('F.prepareFixed(M),t',old[1],len('F.prepareFixed(M),'))
  tag('const Z=f?"踏板已放下',old[2])
  tag('const ne=C.cart.view();c.canvas.dataset.m02UnifiedYard',old[3])
  tag('}})}const G=Sn(c,F,he',old[4],3)
  tag('function se(r,g=!1){const w={west:X("west")','let ___tests=0;globalThis.__s105=()=>({Y:D,j:O,l:i,f:l,n,ae,je,q:N,v:k});')
  tag('const B=Object.fromEntries(Rt.map(h=>[h,!1]))','globalThis.__p104?.cut("pointsBodies");___tests=0;')
  tag('if(l.intersectionWithShape(t,w,U,void 0,void 0,void 0,void 0,H)','___tests++;')
  tag('l.intersectionWithShape(I,S.q,new ae.Cuboid(.19,.79,1.12)','___tests++;')
  tag('let f;try{f=d.observeShaft()','globalThis.__p104?.cut("obstacle");if(globalThis.__p104?.row)globalThis.__p104.row.yard={tests:___tests,n:D.length,occupied:T,obstacle:B,points:w,owners:z,state:o,tick:i.tick,proof:s?.reuse===true};')
  tag('Y=g;const w=N.step(g,r);','globalThis.__p104?.cut("observers");')
  tag('if(w.kind!=="board"&&w.kind!=="dismount")','globalThis.__p104?.cut("dispatchLogic");if(globalThis.__p104?.row)globalThis.__p104.row.yard.cmd=w;')
 else:
  for pos,t in x['insertions']:
   if j==0:assert b[pos-12:pos+12]==orig[pos-12:pos+12]
   else:assert b[21773:21778]=='he();'
   edits.append((pos,t))
 assert len(set(i for i,_ in edits))==len(edits)
 text=b
 for pos,t in sorted(edits,reverse=True):text=text[:pos]+t+text[pos:]
 f.write_text(text)
 text=f.read_text()
 for pos,t in sorted(edits):
  assert text[pos:pos+len(t)]==t
  text=text[:pos]+text[pos+len(t):]
 assert text==b
 record.append(dict(name=f.name,original=sha(b.encode()),measured=file(f),edits=len(edits),reversible=True))
digest=manifest(dst/'web')
boot=dst/'play.mjs'
put(boot,(src/'play.mjs').read_text().replace(info['web'],digest).encode())
verify(dst,digest)
ident=json.loads((L/'measure.json').read_bytes())
ident.update(farB=digest,farBLauncher=file(boot),candidateProbes=record)
save(L/'farB.json',ident)
(L/'measure.json').write_bytes((L/'farB.json').read_bytes())
print(digest)
