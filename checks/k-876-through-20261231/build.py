"""Assemble a one-session, CPU-only instrument of the sealed 876 source.
The generated game host, its locally compiled inputs and the data stay private."""
from pathlib import Path
import sys,subprocess,json,os,hashlib,shutil,re
if not __debug__:raise RuntimeError("Assertions required")
os.umask(0o077)
here=Path(__file__).resolve().parent
job,inputs,app,refs,out=map(lambda p:Path(p).resolve(),sys.argv[1:])
base=job/'brook'
tree=base/'coach'
def h(b):return hashlib.sha256(b).hexdigest()
def file(p):return h(p.read_bytes())
def read(p):return json.loads(p.read_bytes())
def sub(s,a,b):
 assert s.count(a)==1,(a[:68],s.count(a))
 return s.replace(a,b,1)
def part(s,a,b):
 i=s.index(a);return s[i:s.index(b,i+len(a))]
def text(n):return(refs/n).read_text()
def script(n):return(here/n).read_text()
def inventory():
 names=sorted((p.relative_to(tree).as_posix(),p) for k in tree.iterdir() if k.name!='node_modules' for p in ([k] if k.is_file() else k.rglob('*')) if p.is_file())
 assert len(names)==876 and all(not p.is_symlink()for _,p in names)
 r=hashlib.sha256()
 for name,p in names:r.update(name.encode()+b'\0'+p.read_bytes()+b'\0')
 return r.hexdigest()
receipt=read(job/'production.json')
assert file(job/'production.json')=='8b225c3fcc168ed31b1e11064efb6cbd187570d7c88d349ddb84e2a96af9c343'
src=receipt['source'];web=receipt['manifest']
assert not out.exists() and not out.is_relative_to(base) and not out.is_relative_to(app)
assert src==inventory()=='9040000a2119be6af4e44487781c897398890d60aab8d9d20800bdeac1a523b3'
assert receipt['identicalAssets']==70 and receipt['typecheck'] and receipt['pins']==102 and receipt['effective']==57 and receipt['sourceFiles']==876
assert web=='df1be56ee50f45b8656c6f781482c472be0a85fb7af144b202ec68acb158e72e'
assert file(app/'play.mjs')=='9b253ca6be0a06f9103151fb4a3fd347fc44bd819c2a81d2ce52f1fc73577974'
assert subprocess.check_output(['node','play.mjs','--verify'],cwd=app,text=True).strip()=='OK 101 '+web
assert file(base/'web1/observed.json')=='93ffd64a18bb4acece1d0fad05c87780ea06636131bd0db242c9667d2330bcb2'
assert file(app/'web/liora.glb')=='cc2b0e4f5699d6973fbde738722dda8aba452e8c2ccc44f9082b25e010363826'
for n,info in read(here/'upstream.json').items():assert file(refs/n)==info['sha256'],n
assert shutil.disk_usage(out.parent).free>320*1024**2
env={'HOME':str(out.parent),'LANG':'C.UTF-8','GOMAXPROCS':'1','RAYON_NUM_THREADS':'1','UV_THREADPOOL_SIZE':'1','NODE_ENV':'production','PATH':os.environ['PATH'],'OMP_NUM_THREADS':'1','OPENBLAS_NUM_THREADS':'1'}
work=out.parent/(out.name+'-adapter');work.mkdir()
entry=text('entry.mjs')+'\nwrite(out+".private.ts",body,{flag:"wx"})\n'
(work/'extract.mjs').write_text(entry)
subprocess.run(['node',work/'extract.mjs',tree,inputs,app/'web',work/'mounted'],cwd=tree,env=env,check=True)
mounted=read(work/'mounted')
assert file(work/'mounted.private.ts')==mounted['transformed']==receipt['entry']
assert mounted['main']==file(tree/'src/main.ts') and mounted['pins']==102
# Reuse the original disk/physics/DOM adapter with this tree and real production input block.
p=text('prepare.py')
for before,after in [('==857','==876'),('Verified Four, 857','Verified Brook, 876'),
 ('701134f53f37cf41fa780dfdae29f68c993b82c45a9e05a4eceec47e783717ae',src),
 ('647b797d0bbc33dfe15cd4480c93fc97de7715c207150233fbe2c34b4179c749',file(app/'play.mjs')),
 ('c1c06468ed700c272cf44f0e40394842025030c29c1a4ad5dbe8eb8e4fd59e06',web),
 ('95f0230173cc990f558b3af24f7fdd143d7f13860d090be018577afee9b47d89',mounted['main']),
 ('4cba592dfb6ba14e076c2403d1e59ba3df5ef3128e945e6b1c6a140aab3eea13',file(tree/'tools/m04-69.mjs')),
 ('return {width:844,height:390,left:0,top:0}','return this===document.getElementById("stick")?{width:110,height:110,left:32,top:248}:{width:844,height:390,left:0,top:0}'),
 ('return nodes.find(n=>n.id===k)', 'return nodes.findLast(n=>n.id===k)'),
 ('controls=makeControls({game,','controls=makeControls({canvas,step:(await mod("physics")).step,game,'),
 ('...context,beforeArm,io:controls','...context,wayfinding,beforeArm,io:controls')]:p=sub(p,before,after)
p=sub(p," main=(root/'src/main.ts').read_text()",''' script=replace(script,".prepareV2Copy(localStorage,location.href)",'.prepareV2Copy((await mod("core/m02-save-scope")).localRailCandidateStorage(localStorage,"windstars.mirror-perf.127k."),location.href)')
 script=replace(script,'new baseModules["exploration/wayfinding"].CaveGuide(scene,world,phys);','const wayfinding=new baseModules["exploration/wayfinding"].CaveGuide(scene,world,phys);')
 main=(root/'src/main.ts').read_text()''')
p=sub(p,part(p," ('  const commands: Record',"," ('  let stick = el(")," ('  const commands: Record','  let stick = el(\"stick\");'),\n")
p=sub(p," (dest/'bindings.ts').write_text(controls)",''' (dest/'bindings.ts').write_text(controls)
 (dest/'mounted.private.ts').write_bytes((D/'mounted.private.ts').read_bytes())''')
p=p.split(" result=subprocess.run(['node','--v8-pool-size=1'")[0]
p=sub(p," main=(root/'src/main.ts').read_text()",''' script=replace(script,'    game.courtSkills=true;', '    document.body.append(canvas);game.courtSkills=true;')
 script=replace(script,'querySelector(k){if(!this.byKey.has(k))','querySelector(k){if(k.startsWith("[data-yard=")){const tag=k.split(String.fromCharCode(34))[1],real=this.children.find(e=>e?.dataset?.yard===tag);if(real)return real}if(!this.byKey.has(k))')
 script=replace(script,'uiAvailable:()=>tour,dryRail:()=>true','uiAvailable:()=>tour&&!document.activeMenu?.open,dryRail:()=>[0,1].includes(book.data.clock.mode)')
 main=(root/'src/main.ts').read_text()''')
(work/'prepare.py').write_text(p)
bindings=text('bindings.ts').replace('phys,controls,T})','phys,controls,T,canvas,step})').replace(' const pointers=new Map()',' const hypot=Math.hypot;let onblur,distance=6.25,acc=step').replace('simulate,releaseControls,tideFoot,','simulate,releaseControls,tideFoot,drawRoot(hero){hero.root.rotation.y=modelYaw()},').replace('stickX,stickY,yaw,stickId','stickX,stickY,yaw,pitch,stickId').replace('const evt={type,','const evt={type,timeStamp:performance.now(),')
(work/'bindings.ts').write_text(bindings)
# The exact transformed map and wayfinding menu callbacks operate on the CPU host.
menu=part(text('menu.mjs'),'// Exact production menu callbacks',' const evidence=')
menu=sub(menu,'read("src/main.ts","utf8")','here("mounted.private.ts")')
menu=sub(menu,part(menu,' const body=[jump,menu]',' assert(body.includes('),r''' const hidden=slice(main,'  document.addEventListener("visibilitychange",','  function showMap(')
 const panel=read("src/exploration/wayfinding-menu.ts","utf8").split("export function showWayLayer(")
 assert.equal(panel.length,2)
 const way="function showWayLayer("+panel[1]
 const body=[jump,hidden,way,menu].join("\n")
''')
menu=sub(menu,'androidPreviewScope}){','androidPreviewScope,wayfinding,wayMarks,wayGoal,wayGoals,wayNodes,pool,save}){')
menu=sub(menu,'wayfinding={select(){}},','')
menu=sub(menu,'hour=9.1,lens=false;','hour=9.1,lens=false;let acc=0,last=0;')
menu=sub(menu,'const atlas=()=>{const c=document.createElement("canvas");c.id="atlas";return c}','const atlas=(...args:any[])=>{const c=document.createElement("canvas");c.id="atlas";c.selectPoint=args[10];return c}')
menu=sub(menu,' install({world',''' const {wayMarks,wayGoals,wayGoal,wayNodes}=await mod("cartography/wayfinding")
 const {pool}=await mod("cartography/water/map")
 install({wayfinding,wayMarks,wayGoals,wayGoal,wayNodes,pool,save:()=>{},world''')
view=part(text('session.mjs'),' let followFoot',' const count=(obj=')
view=''' const feature=scene.getObjectByName("m04d/cascade-shell")
 assert(feature)
 const camera=new T.PerspectiveCamera(53,800/450,.07,950),target=new V(),evidence={}
 let gap=0
'''+view
view+=r''' postFoot=dt=>{
  if(rail.busy()||rail.calling()||world.layer(game.p)!=='L-2'||dialog.open)return
  screenshotPose()
  m04d.draw(camera,2,true,true,dt)
  if(guide.active())guide.observe(camera,dt,true)
 }
'''
n=text('native.mjs')
n=sub(n,' const common72=',script('guards.js')+'\n const common72=')
n=sub(n,'  const peers=sha(JSON.stringify([trains().slice(0,2),r.mine,r.passenger]));firstPeer??=peers','  proof876(r,a)')
n=sub(n,'  assert(r.receiver.closed&&r.receiver.bufferEnabled&&r.receiver.bufferSolid&&!r.receiver.authority&&!r.routeGrant&&!r.receiver.donorMounted&&firstPeer===peers)','  assert(r||tracked876)')
n=sub(n,'peer:sha(JSON.stringify([trains().slice(0,2),y?.mine,y?.passenger])).slice(0,16)','peer:static876().slice(0,16),coach:compact876(coach876()),yard:options876(),weather:book.data.clock.mode,noPublic:j("m02TideShaft").noPublicRouting')
n=sub(n,'donor:y.receiver.donorMounted','donor:y?.receiver.donorMounted??coach876()?.donor')
menu=sub(menu,' const dialog=new UI(),labels=[]',' const dialog=new UI(),labels=[];document.activeMenu=dialog')
n=sub(n,part(n," if(op==='flight')"," if(op==='walk')"),'')
n=sub(n,part(n," if(op==='ore')"," if(op==='click')"),'')
n=sub(n,"beforeArm,book})","beforeArm,book,mod,land,wayfinding,scene,lod,m04d})")
n=sub(n,'701134f53f37cf41fa780dfdae29f68c993b82c45a9e05a4eceec47e783717ae',src)
n=sub(n,'hero.root.rotation.y=game.yaw','io.drawRoot(hero)')
n=sub(n,' const tick=(count=1)=>',' let postFoot=()=>{}\n const tick=(count=1)=>')
n=sub(n,'zone.tick(n*step,step)','zone.tick(n*step,step);postFoot(step)')
n=sub(n,"identity:again76(),donor:",'''exit:offered76('exit'),upDown:offered76('lift'),forward:!!(role()&&!control('forward')?.hidden),reverse:!!(role()&&!control('back')?.hidden),
   barrierClear:rail.perfTravelClear(),revision:+d.m02RideRevision,stamped:!!state.dew,withPin:l?.movingWithPin,
   allGates:l?.closed,clamp:l?.clamped,bolts:l?.boltsClear,swim:game.swim,
   identity:again76(),donor:''')
n=sub(n,"if(r.dy<0)assert(r.mounted&&r.rider&&r.brake==='brake')\n  else assert(!r.mounted&&r.calling&&!r.rider)",'''assert(!r.withPin&&r.brake==='brake'&&r.arm==='brake'&&r.ports.every(Boolean))
  if(r.mounted)assert(r.rider&&!r.calling&&r.busy&&!r.cap)
  else assert(r.dy>0&&r.calling&&!r.rider&&r.cap&&r.allGates.every(Boolean)&&r.clamp&&r.bolts)''')
n=sub(n," case 'aligned':",script('goals.js')+" case 'aligned':")
n=sub(n," if(op==='wait')",script('actions.js')+" if(op==='wait')")
n=sub(n,'const stamp76=',script('begin.js').replace('/* MENU */',menu).replace('/* CAMERA */',view)+'\nconst stamp76=')
n=sub(n,'>21600000','>5400000')
(work/'native.mjs').write_text(n)
import importlib.util
spec=importlib.util.spec_from_file_location('adapter',work/'prepare.py')
lib=importlib.util.module_from_spec(spec);spec.loader.exec_module(lib)
lib.make(tree,base/'web1/observed.json',inputs,app,out,here/'commands.jsonl')
b=(out/'bindings.ts').read_text();main=(tree/'src/main.ts').read_text()
raw=part(main,'  const commands: Record','    world.tick(p);')
assert raw.rstrip() in b.replace('\n\n  let stick = el','\n  let stick = el')
host=(out/'host.mjs').read_text()
assert not any(w in host for w in ('game.warp(', 'game.p.set(', 'setTranslation(', 'setVelocity(', 'setEnabled(', 'setNextKinematic','addInitScript','shaft.request('))
x={'source':src,'web':web,'launcher':file(app/'play.mjs'),'compiledEntry':mounted['compiled'],'transformed':mounted['transformed'],'sourceCount':876,'fileCount':101,'originalAssets':70,'pins':102,'flags':57,'high':True,
 'rawInputs':h(raw.encode()),'bindings':file(out/'bindings.ts'),'version':subprocess.check_output(['node','--version'],text=True).strip(),
 'inputs':{name:file(here/name) for name in ('begin.js','guards.js','actions.js','goals.js','commands.jsonl','upstream.json','build.py')},
 'hostWithoutLocalPaths':h(re.sub(r'^  const base=\{"disk".+$','  const base=INPUTS;',host,flags=re.M).encode())}
(out/'identity.json').write_text(json.dumps(x,indent=2)+'\n')
print('Input identity checked',src,flush=True)
assert file(tree/'tools/m04-69.mjs')=='952ea3d4e7b51bc8d5c15eeac6eb281214e4459343a798c75902e4ca6e91d8af'
assert x['rawInputs']=='494e503c3f00e6623d053f803f5f4eb40898086ff43f4b7295a73d91c94523aa' and x['bindings']=='311830590044c2418b8a9498f66cb3ea3b6b8b50161ae36378ffdc083d924148'
result=subprocess.run(['node','--v8-pool-size=1',out/'host.mjs',out],cwd=tree,env=env)
assert inventory()==src
assert subprocess.check_output(['node','play.mjs','--verify'],cwd=app,text=True).strip()=='OK 101 '+web
print('Source and Web rechecked after session',result.returncode,flush=True)
result.check_returncode()
