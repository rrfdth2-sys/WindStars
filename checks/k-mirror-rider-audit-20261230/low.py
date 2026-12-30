"""Create only a private CPU test driver, reusing the verified high-station adapter."""
import os,sys,subprocess,hashlib,json,shutil
from pathlib import Path
assert __debug__
os.umask(0o077)
here=Path(__file__).resolve().parent
old,mobile,perf,four,inputs,dest=map(lambda p:Path(p).resolve(),sys.argv[1:])
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def swap(s,a,b):
 assert s.count(a)==1,a
 return s.replace(a,b,1)
assert sha(old/'high.py')=='9673ef41446b4755e17897ba65596ef913ed6e43529b47e37e0c88d025f67dae'
assert sha(old/'start.mjs')=='6c31a10714ae8fc8b3d1034576eb938bfc246f670ce65b92cb52961555d53cff'
assert not dest.exists() and shutil.disk_usage(dest.parent).free>=500*1024**2
adapter=dest.parent/(dest.name+'-source');adapter.mkdir()
plan=[json.loads(s) for s in (here/'inputs.jsonl').read_text().splitlines()]
assert all(op in ('click','until','wait','forward','reverse','walk','hop','ore','finish') for batch in plan for op,*_ in batch)
(adapter/'inputs.jsonl').write_bytes((here/'inputs.jsonl').read_bytes())
begin=(old/'start.mjs').read_text()
begin=swap(begin,'b.dataset.layer==="L0"','b.dataset.layer==="L-2"')
begin=swap(begin,'传送至 L0','传送至 L-2')
begin=swap(begin,'[[-84.525,-182.91],[-84.2,-183.65],[-84.5,-184.75]]','[[-90.02,-198.24],[-92.4,-200.48],[-94,-200]]')
if dest.name!='walk':
 begin=begin[:begin.index('for(const [x,z] of')] + """
const target=list.children.find(b=>b.id==="windstars.base.network.tide")
assert(target&&!target.disabled)
const before=canvas.__p0SealedRead().steps
target.click()
const after=canvas.__p0SealedRead().steps
selections.push({button:target.id,before,after,accepted:!dialog.open,notice:labels.at(-1)})
assert(!dialog.open&&after===before+1&&before===report.ticks)
worldSteps=report.ticks=after
phase76="map";snap121()
""" + begin[begin.index('assert(!dialog.open)\ntick(32)'):]
 begin=swap(begin,'tick(32)','tick(42)')
 begin=swap(begin,'assert(stationary76()&&!rail.calling())','''assert(stationary76()&&!rail.calling())
phase76="walk:apron"
assert(move76(-92.4,-200.48,false,.16,320))
event76("walk","apron")''')
begin=begin[:begin.index('for(const [name,x,z]')]+"""if(!offered76('board')){
  phase76="walk:low-platform"
  assert(move76(-90.02,-198.24,false,.12,340))
}
tick(18)
const beforeCall=read76()
console.log("LOW APPROACH",JSON.stringify(beforeCall))
assert(beforeCall.r&&beforeCall.board&&beforeCall.ground&&!beforeCall.mounted&&beforeCall.cap&&beforeCall.foot==="ready")
assert(beforeCall.station===low.id&&beforeCall.layer==="L-2"&&!beforeCall.call&&beforeCall.gear===1&&phys.canStand(game.p))
"""+begin[begin.index('assert(Math.abs(beforeCall.s'):]
begin=swap(begin,'event76("available","call")','event76("available","board")')
if dest.name not in ('walk','tide'):
 begin=begin[:begin.index("if(!offered76('board')){")] + """
phase76="walk:rim"
assert(move76(-90.02,-199.78,false,.13,160))
event76("walk","rim")
phase76="jump:edge"
assert(hopEdge())
event76("walk","onto-platform")
""" + begin[begin.index('tick(18)\nconst beforeCall='):]
(adapter/'start.mjs').write_text(begin)
driver=(old/'high.py').read_text()
# Count writes to the test DOM only. Keep every value and dispatch untouched.
driver=swap(driver,"(driver/'bindings.ts').write_bytes",'''prep=rep(prep," script=replace(script,'child.parent=this;'", """ script=replace(script,' dataset={};classList=', ' liftWrites=0;dataset=new Proxy({},{set:(d,k,v)=>{if(k==="m02LiftRide")this.liftWrites++;return Reflect.set(d,k,v)}});classList=')
 script=replace(script,'child.parent=this;'""")
(driver/'prepare.py').write_text(prep)
(driver/'bindings.ts').write_bytes''')
driver=swap(driver,"(driver/'native.mjs').write_text(native)",'''# Additional user inputs, observations and end conditions in the test host.
native=rep(native,"const do76=cmd=>{","""const hopEdge=()=>{
  if(!stationary76()||rail.calling()||rail.busy())return false
  const target=()=>Math.hypot(-90.02-game.p.x,-198.24-game.p.z)
  press76('Space',true);tick(2);press76('Space',false);tick(5)
  let held=false
  for(let j=0;j<58&&target()>.26;j++){
    const a=Math.min(.68,Math.max(.35,target()*.80))/target()
    aim76((-90.02-game.p.x)*a,(-198.24-game.p.z)*a,held?'pointermove':'pointerdown')
    held=true;tick()
  }
  if(held)aim76(0,0,'pointerup')
  if(!reach76(()=>stationary76(),128))return false
  tick(12)
  if(!offered76('board')&&target()<1.5)move76(-90.02,-198.24,false,.12,96)
  return offered76('board')&&stationary76()&&d.m02Station===low.id
}
const do76=cmd=>{
 if(cmd[0]==='hop')return hopEdge()
""")
native=rep(native," case 'reseated':", """ case 'seated-low':return rail.mounted()&&d.m02Station===low.id&&stop(shaft.home)&&offered76('exit')
 case 'moving':return rail.calling()&&car()[1]>shaft.home+.10&&car()[2]>0&&offered76('stop-tide')
 case 'braked':return !rail.calling()&&car()[2]===0&&tide()?.fault==='user-stop'&&tide()?.arm==='brake'
 case 'reseated':""")
native=rep(native," if(op==='reverse'){", """ if(op==='forward'){
   if(!rail.mounted())return false
   press76('KeyW',true);const ok=reach76(()=>until76(k),args[0]);press76('KeyW',false);return ok
 }
 if(op==='reverse'){""")
native=rep(native,"   event76('action',k,b.textContent??null)","""   event76('action',k,b.textContent??null)
   if(k==='stop-tide')userStop75=true""")
native=rep(native,'t.live&&!t.fault&&t.id===',"t.live&&(!t.fault||userStop75&&t.fault==='user-stop')&&t.id===")
native=rep(native,'identity:again76(),donor:',"""liftWrites:canvas.liftWrites,rawLift:d.m02LiftRide?sha(d.m02LiftRide).slice(0,16):null,
   lastRider:lift()?.rider??null,actualLayer:world.layer(game.p),sourceBlocked:rail.yardTransferSaveTarget?.()!==undefined,
   identity:again76(),donor:""")
(driver/'native.mjs').write_text(native)''')
(adapter/'driver.py').write_text(driver)
subprocess.run([sys.executable,'-B',adapter/'driver.py',mobile,perf,four,inputs,dest],check=True)
