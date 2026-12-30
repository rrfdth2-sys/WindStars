"""Replay only the CPU approach, or inspect floors, in a separate new E9 host."""
from pathlib import Path
from hashlib import sha256
import json, os, re, subprocess, sys
assert __debug__
os.umask(0o077)
tree,generated,output=map(lambda s:Path(s).resolve(),sys.argv[1:4])
mode=sys.argv[4]
assert mode in ('approach','ground') and not output.exists() and not output.is_relative_to(tree)
assert len(sys.argv) in (5,6) and (len(sys.argv)==5 or sys.argv[5]=='--verify')
control=json.loads((generated/'control.json').read_bytes())
assert control['source']=='dae9a1a4217d626758676f0fdbaa089a42fc6f24338bc62cd63bdfc9b588742e' and control['flags']==57
files={f.relative_to(tree).as_posix():f for k in tree.iterdir() if k.name not in ('.git','node_modules') for f in ([k] if k.is_file() else k.rglob('*')) if f.is_file()}
h=sha256()
for k,f in sorted(files.items()):h.update(k.encode()+b'\0'+f.read_bytes()+b'\0')
assert len(files)==870 and h.hexdigest()==control['source']
assert sha256((generated/'bindings.ts').read_bytes()).hexdigest()=='9984e30d17e632ed5103247d3607bea9c99083076b85a85748a729aef6803681'
assert sha256((generated/'mounted.private.ts').read_bytes()).hexdigest()=='6cbad8862393df5c01761ebdd5f434461f92e182f3dad54e60fbc6ea8b7602f2'
def stamp(code):
 return sha256(re.sub(r'^  const base=\{.*$','  const base=INPUTS;',code,flags=re.M).encode()).hexdigest()
original=(generated/'host.mjs').read_text()
assert stamp(original)=='240c7a54d3f7146eacc23ef4ae5079f9aa35ee256f23246511657b2c7d658cf4'
prefix=original.split(' const guide=words=>')[0]
if mode=='ground':
 host=prefix+r'''
 frames(6)
 const list=[]
 const probes=[[-61.76425,-202.82183],[-61.47,-203.59],[-60,-203],[-55.4959,-201.292],[-54,-201],[-54.6,-200.9],[-51,-206.88]]
 for(const [x,z]of probes){
   for(const [dx,dz] of [[0,0],[.16,-.16],[-.16,.16],[.16,.16],[-.16,-.16]]){
    const nx=x+dx,nz=z+dz
    const target=chooseLanding(phys,world,game.p,game.time,{x:nx,z:nz,layer:'L0',name:'ground'})
    list.push({x:nx,z:nz,y:land.ground(nx,nz),target:target?.toArray()??null})
   }
 }
 console.log('L0 targets',JSON.stringify(list))
 flush('probe.json',list)
}
await withHost(null,null,run,'tour')
'''
 assert stamp(host)=='71d53295d3d77b35c6bc92e8fd6732fd23036128390282f3375a582ef4f09edc'
else:
 prefix=prefix.replace("'L-2'","'L0'").replace("'传送至 L-2'","'传送至 L0'").replace('choices.length===6','choices.length>0')
 host=prefix+r''' try{
  frames(5)
  const born=mark('meadow')
  assert(idle(born))
  go('foot',-55.49591,-201.292,true)
  const legs=[['ascent',-61.47016987,-203.5872842],['door',-61.76425,-202.82183]]
  let id=2
  for(const [name,x,z]of legs){
    const start=state()
    const edge=(type,u,v)=>fire([[runState().steps,10,"stick",id,type,u,v,"touch",true]],name)
    let moving=false
    const gap=s=>Math.hypot(s.p[0]-x,s.p[2]-z)
    for(;gap(state())>.089&&runState().steps-start.n<490;){
       const s=state(),m=gap(s),r=110*.355*Math.min(.69,.185+.58*m)
       edge(moving?'pointermove':'pointerdown',87+r*(x-s.p[0])/m,303+r*(z-s.p[2])/m)
       moving=true;frames(1)
    }
    edge('pointerup',87,303);id++;frames(5)
    const y=JSON.parse(d.m02UnifiedYard)
    const e=mark(name,{floor:y.grounded,ready:!nodes.findLast(n=>n.id==='m02-unified-yard-controls').querySelector('[data-yard="passenger"]').disabled})
    assert(gap(e)<.21&&e.ground&&e.hp===100)
    if(name==='door')assert(e.floor&&e.ready)
  }
  evidence.complete=true
  saveEvidence()
 }catch(e){evidence.failure=e.message.split('\n')[0].slice(0,140);saveEvidence();throw e}
}
await withHost(null,null,run,'tour')
'''
 assert stamp(host)=='bd84653ec23782dc0890a84e60674f39d2316f22a44b8fed5f8199e5c21894c6'
if len(sys.argv)==6:
 print('CPU adapter verified, no writes or replay',mode,stamp(host));sys.exit(0)
output.mkdir()
for k in ['bindings.ts','control.json','gestures.json','mounted.private.ts','node_modules']:
 (output/k).symlink_to(generated/k)
(output/'host.mjs').write_text(host)
env=dict(PATH=os.environ['PATH'],HOME=str(output),LANG='C.UTF-8',NODE_ENV='production',GOMAXPROCS='1',RAYON_NUM_THREADS='1',UV_THREADPOOL_SIZE='1',OMP_NUM_THREADS='1',OPENBLAS_NUM_THREADS='1')
subprocess.run(['nice','-n','10','node','--v8-pool-size=1',output/'host.mjs',output],cwd=tree,env=env,check=True,timeout=230)
