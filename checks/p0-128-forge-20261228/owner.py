"""Private origin audit for the full source. Terminate immediately after the real guard arms."""
import sys,os
from pathlib import Path
import driver
from run import sub,sha
def make(template,base,game,d,kind):
 m=driver.configure(template,base,game,d,kind)
 s=(d/'yard.mjs').read_text()
 s=sub(s,'blank121.free();phys = new Physics();',r'''blank121.free();
 const R127=globalThis.__r121,create127=R127.World.prototype.createCollider,origin127=new WeakMap();
 R127.World.prototype.createCollider=function(...a){
   const c=create127.apply(this,a);
   const key=new Error().stack.split('\n').slice(2).filter(x=>x.includes('/src/')).map(x=>x.split('/src/').at(-1).split(')')[0]).slice(0,5);
   origin127.set(c,key);return c
 }
 phys = new Physics();''')
 s=s[:s.index('  let observe=()=>{};')]+r'''
 R127.World.prototype.createCollider=create127;
 const rows127=roster123.map(c=>{
    const source=origin127.get(c)??[],pos=c.translation(),rot=c.rotation(),shape=R127.ShapeType[c.shapeType()];
    const h=shape==='Cuboid'?c.halfExtents():null;
    return [source,shape,c.isEnabled(),c.isSensor(),c.parent()?.bodyType()??-1,[pos.x,pos.y,pos.z],h?[h.x,h.y,h.z]:shape==='TriMesh'?c.indices().length/3:null,[rot.x,rot.y,rot.z,rot.w],c.handle]
 })
 flush('source.local.json',{stock123,b:begin,g,rows:rows127});
 report.state='ORIGIN_CENSUS';
 '''+s[s.rindex('} catch (e) {'):]
 (d/'yard.mjs').write_text(s);m['driver']=sha(s.encode())
 return m
driver.run.make=make
if __name__=='__main__':driver.run.run(*map(Path,sys.argv[1:]))

