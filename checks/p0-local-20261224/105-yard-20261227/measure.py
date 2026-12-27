"""Extend the exact 104 probe boundaries, with no changes to the fixed loop."""
import sys,shutil,json,hashlib
from pathlib import Path
A,L=map(lambda x:Path(x).resolve(),sys.argv[1:3])
sys.path.insert(0,str(A))
from prepare import *
H=Path(__file__).parent
def add(s,pairs):
 for k,v in pairs:
  assert s.count(k)==1,(k,s.count(k))
  s=s.replace(k,v+k)
 return s
def layer(s):
 return add(s,[
 ('function K(s){const r={west:V("west")','globalThis.__s105=()=>({Y,j,l,f,n,ae,je,q,v});'),
 ('function K(s){const r={west:V("west")',''),
 ('const w=Object.fromEntries(It.map(z=>[z,!1]))','globalThis.__p104?.cut("pointsBodies");'),
 ('if(zt(f)){const z=Gt(E)','let ___tests=0;'),
 ('f.intersectionWithShape(o,t.q,new ae.Cuboid(.19,.79,1.12)','___tests++;'),
 ('let P;try{P=d.observeShaft()','globalThis.__p104?.cut("obstacle");if(globalThis.__p104?.row)globalThis.__p104.row.yard={tests:___tests,n:Y.length,occupied:b,obstacle:w,points:r,owners:p,state:q.state(),tick:l.tick};'),
 ('N=r;const p=q.step(r,s);','globalThis.__p104?.cut("observers");'),
 ('if(p.kind!=="board"&&p.kind!=="dismount")','globalThis.__p104?.cut("dispatchLogic");if(globalThis.__p104?.row)globalThis.__p104.row.yard.cmd=p;')])
def stock():
 orig=L/'timed'
 target=L/'farA'
 shutil.copytree(orig,target)
 a=next((target/'web/assets').glob('m02-unified-yard.local-*.js'))
 s=a.read_text()
 t=layer(s)
 a.write_text(t)
 digest=manifest(target/'web')
 ident=json.loads((L/'identity.json').read_text())
 boot=target/'play.mjs'
 boot.write_text(boot.read_text().replace(ident['timed'],digest))
 verify(target,digest)
 ident.update(farA=digest,farALauncher=file(boot))
 save(L/'measure.json',ident)
 print(digest)
if __name__=='__main__':stock()
