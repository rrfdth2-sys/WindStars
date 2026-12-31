"""Check the apparent discrepancy between sampled water bed and game foot height.
Field mode only. No game, player, save, solver advance or renderer."""
import sys,pathlib,re,hashlib,os,subprocess
P=pathlib.Path
src,out=(P(s).resolve() for s in sys.argv[1:])
assert __debug__ and not out.is_relative_to(src)
os.umask(0o077)
s=(out/'host.mjs').read_text()
assert hashlib.sha256(re.sub(r'^  const base=\{"disk".+$','  const base=INPUTS;',s,flags=re.M).encode()).hexdigest()=='2aa575c44a39ba5e2234545660267da2ebb884411425455b86059281c78dc804'
s=s[:s.index('const code=ts.transpileModule')]
assert s.count('if(mode==="field")return await run(context);')==s.count('await initPhysics();phys=new Physics();')==1
s=s.replace('if(mode==="field")return await run(context);','').replace('await initPhysics();phys=new Physics();','await initPhysics();phys=new Physics(); if(mode==="field")return await run({...context,R,phys});')
s+="""
await withHost(null,null,async ({R,phys,land})=>{
 const scene=new T.Scene()
 land.terrain(scene)(2)
 scene.updateMatrixWorld(true)
 const V=T.Vector3,down=new V(0,-1,0),ray=new T.Raycaster(new V(),down,0,32)
 const tile=z=>scene.children.find(m=>m.isLOD&&m.position.x===26&&m.position.z===Math.floor(z/52)*52+26)
 // Only the reference origin for the terrain streamer, not a teleport or player position.
 phys.stream(new V(22,0,51))
 const measured={},cap=phys.capsule.shape,rot=phys.capsule.rotation()
 assert(cap.halfHeight>0&&cap.radius>0&&Math.abs(cap.halfHeight+cap.radius-.86)<.000001)
 const f=a=>+a.toFixed(6)
 for(const k of ['walk','lake3']){
   const results=[]
   for(const [n,x,y,z] of JSON.parse(here(k+'.points.json'))){
     if(n<=13)continue
     const key=Math.floor(x/32)+','+Math.floor(z/32)
     const c=phys.chunks.get(key)[0],t=tile(z)
     assert(t.levels[1].distance===142&&t.levels[0].object.material.name==='valley-floor')
     assert(x>1&&x<31&&z>33&&z<95)
     const p=new V(x,12,z)
     const d=c.castRay(new R.Ray(p,down),32,true)
     assert(d>=0&&d<32)
     ray.set(p,down)
     const hits=ray.intersectObject(t.levels[0].object,false)
     assert(hits.length)
     const overlap=c.intersectsShape(cap,new V(x,y+.86,z),rot)
     results.push([n,f(12-d),f(hits[0].point.y),+overlap,key])
   }
   measured[k]=results
 }
 flush('height-check.json',{capsule:[cap.halfHeight,cap.radius],measured})
},'field')
"""
dest=out/'measure-only.mjs'
with dest.open('x')as f:f.write(s)
env=dict(HOME=str(out),LANG='C.UTF-8',NODE_ENV='production',GOMAXPROCS='1',RAYON_NUM_THREADS='1',UV_THREADPOOL_SIZE='1',PATH=os.environ['PATH'])
subprocess.run(['node','--v8-pool-size=1',dest,out],cwd=src,env=env,timeout=65,check=True)
