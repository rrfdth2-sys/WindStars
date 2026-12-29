"""
Prepare an input-only native diagnostic using the sealed Four adapter from 18fb2ae.
No game mutations or starting save. This is separate from the real Web evidence.
"""
from pathlib import Path
import sys,hashlib,subprocess
if not __debug__:raise ValueError('assertions needed')
mode=sys.argv[1]
assert mode in ("original","patched")
tools,out,game,observed,inputs,boot,plan=map(lambda x:Path(x).resolve(),sys.argv[2:])
out.mkdir(mode=0o700)
def get(name,digest):
 data=(tools/name).read_bytes()
 assert hashlib.sha256(data.rstrip(b'\n')).hexdigest()==digest,name
 return data.decode().rstrip()+'\n'
p=get("prepare.py","18449137dfd3886d74ccbc223b9151d40d906a5fa0820701ac10c97bf1f16f1a")
n=get("native.mjs","15e6dc51dd95ecfb082f48d581f42a34c5fabde64d90784b5fbe172c7870c650")
b=get("bindings.ts","ac5851b956aea146207464b29ac50e6474c3487ab10ced721ddf3bec2018a054")
def splice(script,old,new):
 assert script.count(old)==1
 return script.replace(old,new,1)
extra="""
 if(op==='oreDown'){
  const b=ore76
  if(!stationary76()||b.moving||!['call','down'].includes(k))return false
  const call=k==='call'
  const prompt=world.interact(game.p)?.prompt||''
  event76('prompt',k,prompt)
  if(call?!(b.station===0&&prompt.includes('召回')):!(b.station===1&&b.aboard(game.p)&&prompt.includes('→')))return false
  press76('KeyF',true);press76('KeyF',false);tick()
  if(!b.moving||b.destination!==(call?1:0))return false
  for(let i=0;i<340&&b.moving;i++){
    if(!call)assert(b.supported(game.p)&&b.aboard(game.p)&&phys.support===b)
    tick()
  }
  tick(12);return !b.moving&&b.station===(call?1:0)&&stationary76()
 }
 if(op==='crest'){
  if(!stationary76()||rail.busy()||Math.abs(game.p.x+106)>1.4||game.p.z>-120.75||game.p.z< -123)return false
  const [amp,z,dx]=args
  assert(.5<=amp&&amp<.85&&z>=-120.32&&z<=-119.9&&Math.abs(dx)<.1)
  aim76(dx,amp,'pointerdown')
  const reached=reach76(()=>game.p.z>=z,160)
  aim76(0,0,'pointerup');event76('release',k)
  if(!reached)return false
  tick(132);event76('rest',k)
  const from=game.p.z
  press76('ShiftLeft',true);aim76(0,1,'pointerdown')
  reach76(()=>game.p.z> -118,120)
  aim76(0,0,'pointerup');press76('ShiftLeft',false);event76('push',k,game.p.z-from)
  tick(16)
  return game.p.z> -118&&stationary76()
 }
"""
n=splice(n," if(op==='ore'){",extra+" if(op==='ore'){")
n=splice(n,"vFoot:Math.hypot(game.v.x,game.v.z),","vFoot:Math.hypot(game.v.x,game.v.z),rawV:game.v.toArray(),actual:phys.relative.toArray(),")
n=splice(n,"rawV:game.v.toArray(),","""rawV:game.v.toArray(),
    contact:Math.abs(game.p.z+120)<.30&&Math.abs(game.p.x+106)<2.65&&Math.abs(game.p.y+9.7)<.17?
       [phys.controller.computedGrounded(),phys.controller.numComputedCollisions(),
        ...Array.from({length:Math.min(4,phys.controller.numComputedCollisions())},(_,k)=>{
           const v=phys.controller.computedCollision(k)
           return [v.normal1.x,v.normal1.y,v.normal1.z,v.witness1.x,v.witness1.y,v.witness1.z,v.collider?.parent()==null,v.toi]
        })]:undefined,""")
import difflib,shutil
source=game/'src/game.ts'
assert hashlib.sha256(source.read_bytes()).hexdigest()=='ac84fd6d0e41acd43db457ca6394be0f934a5b9b1d683659b950ac512fa2b71c'
anchor='    const moved = this.phys.move(p, v, this.time, command?.displacement);\n'
original=source.read_text()
proposed=splice(original,anchor,anchor+"    // A planted foot can touch the convex crest while the capsule's\n    // straight-down test misses. Use only this solve's static, upward\n    // contact under the lower cap. No movement, save or rail permission.\n    let crestSupport=false;\n    if (import.meta.env.VITE_WS_PRIVATE_P0_TIDE_127K===\"1\" &&\n        !command && !drive && !aerial && !this.climb && !water &&\n        (this.left<=0 || this.action===\"start\" || this.action===\"turn\" || this.action===\"brake\") &&\n        !this.phys.grounded && !this.phys.wall && v.y<0 && v.y> -1 && moved.y>=-.002 && moved.z>=-.0003 &&\n        Math.abs(p.x+106)<2.65 && Math.abs(p.z+120)<.22 && Math.abs(p.y+9.7)<.12) {\n      const k=this.phys.controller;\n      for (let i=0;i<k.numComputedCollisions();i++) {\n        const hit=k.computedCollision(i);\n        if (!hit?.collider || hit.collider.parent() || hit.collider.isSensor() || hit.normal1.y<.88) continue;\n        const w=hit.witness1,dy=p.y+.30-w.y;\n        if (Math.abs(w.z+120)>.04 || Math.abs(w.y+9.7)>.02 || dy<.27 ||\n            Math.abs(Math.hypot(p.x-w.x,dy,p.z-w.z)-.312)>.008) continue;\n        crestSupport=true;\n        v.y=0;\n        break;\n      }\n    }\n")
proposed=splice(proposed,'    this.air = !this.phys.grounded && !water;', '    this.air = !this.phys.grounded && !water && !crestSupport;')
diff=''.join(difflib.unified_diff(original.splitlines(True),proposed.splitlines(True),fromfile='a/src/game.ts',tofile='b/src/game.ts',n=2))
patch=out/'crest.patch'
patch.write_text(diff)
second=out/'input'
(second/'src').mkdir(parents=True)
target=second/'src/game.ts'
shutil.copyfile(source,target)
for args,content in [([],proposed),(['-R'],original)]:
 subprocess.run(['git','apply','--check',*args,str(patch)],cwd=second,check=True)
 subprocess.run(['git','apply',*args,str(patch)],cwd=second,check=True)
 assert target.read_text()==content
if mode=='patched':
 subprocess.run(['git','apply',str(patch)],cwd=second,check=True)
 assert target.read_text()==proposed
 p=splice(p," script+='\\n'+(D/'native.mjs')", """ script=replace(script,'enforce:"pre",resolveId(name,src){','enforce:"pre",load(id){if(id===resolve("src/game.ts")){console.log("LOCAL CREST MODULE");return read(join(process.argv[2],"../input/src/game.ts"),"utf8");}},resolveId(name,src){')
 script+='\\n'+(D/'native.mjs')""")
print(mode,"source",hashlib.sha256(target.read_bytes()).hexdigest(),"patch",hashlib.sha256(patch.read_bytes()).hexdigest(),flush=True)
for f,t in [('prepare.py',p),('native.mjs',n),('bindings.ts',b)]:
 (out/f).write_text(t)
subprocess.run([sys.executable,'-B',out/'prepare.py',game,observed,inputs,boot,out/'run',plan],check=True)
