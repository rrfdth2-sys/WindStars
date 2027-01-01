"""Derive the read-only meter from the published host without changing the player's files."""
from pathlib import Path
import hashlib,sys
assert __debug__
here=Path(__file__).resolve().parent
prev=here.parent/'p0-878-active-census-20270101'
dest=Path(sys.argv[1])
def load(k,h):
 b=(prev/k).read_bytes()
 assert hashlib.sha256(b).hexdigest()==h
 return b.decode()
r=load('route.mjs','6c1aa4c72ec137c3a3ed99e152f4c31b0ebf8f3bfc1a50ec8670c052d9ed8cb4')
m=load('monitor.mjs','e5e19545dad4d9051b4bfba9addc9d8469fac20109308ab8056312842541abf3')
# The original loaded production entry, input script and all assertions remain pinned.
m=m[:m.index('function shape(c,d)')]+m[m.index('const put='):]
a='all.set(c,{id:all.size+1,loc,meta})'
assert m.count(a)==1
m=m.replace(a,a+'\n const d=all.get(c);rowIDs.set(c.handle,[c,d]);if(selected.has(d.id))members.set(d.id,c)')
m=m[:m.index('g.__tree878=(w)=>')]+(here/'timed.mjs').read_text()+'\n'+m[m.index('export function observe(file,s)'):]
for k,s in [('route.mjs',r),('monitor.mjs',m)]:
 with (dest/k).open('x')as f:f.write(s)
 print(k,hashlib.sha256(s.encode()).hexdigest())
