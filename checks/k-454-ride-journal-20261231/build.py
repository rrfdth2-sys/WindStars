"""Assemble a one-session, CPU-only instrument of the sealed 454818c source.
The generated game host, its locally compiled inputs and the data stay private."""
from pathlib import Path
import sys,subprocess,json,os,hashlib,shutil,re
if not __debug__:raise RuntimeError("Assertions required")
os.umask(0o077)
here=Path(__file__).resolve().parent
base,inputs,app,refs,out=map(lambda p:Path(p).resolve(),sys.argv[1:])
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
 assert len(names)==870 and all(not p.is_symlink()for _,p in names)
 r=hashlib.sha256()
 for name,p in names:r.update(name.encode()+b'\0'+p.read_bytes()+b'\0')
 return r.hexdigest()
receipt=read(base/'build.json')
assert file(base/'build.json')=='d0ab39631d9b99d4ed58c5e52cf51bd35c2af950e73fda8c85091cbeabe8e573'
src=receipt['source'];web=receipt['manifest']
assert not out.exists() and not out.is_relative_to(base) and not out.is_relative_to(app)
assert src==inventory()=='3a2fafd34ad403a461a095772144d1142f2a98225306765c323f5598e2dbc024'
assert receipt['assetsLinked']==70 and receipt['tsc'] and receipt['pins']==96 and receipt['flags']==57
assert web=='029368e6c0c4ef63d3b366165e71f172850523d2460c030b5e493103d23f4917'
assert file(app/'play.mjs')=='a368ee16b4a75e511a948d7084efe49a5e6072cd146342893955da7eb598241f'
assert subprocess.check_output(['node','play.mjs','--verify'],cwd=app,text=True).strip()=='OK 101 '+web
assert file(base/'web1/observed.json')==receipt['observed']
assert file(app/'web/liora.glb')=='cc2b0e4f5699d6973fbde738722dda8aba452e8c2ccc44f9082b25e010363826'
for n,info in read(here/'upstream.json').items():assert file(refs/n)==info['sha256'],n
assert shutil.disk_usage(out.parent).free>320*1024**2
env={'HOME':str(out.parent),'LANG':'C.UTF-8','GOMAXPROCS':'1','RAYON_NUM_THREADS':'1','UV_THREADPOOL_SIZE':'1','NODE_ENV':'production','PATH':os.environ['PATH'],'OMP_NUM_THREADS':'1','OPENBLAS_NUM_THREADS':'1'}
work=out.parent/(out.name+'-adapter');work.mkdir()
entry=text('entry.mjs')+'\nwrite(out+".private.ts",body,{flag:"wx"})\n'
(work/'extract.mjs').write_text(entry)
subprocess.run(['node',work/'extract.mjs',tree,inputs,app/'web',work/'mounted'],cwd=tree,env=env,check=True)
mounted=read(work/'mounted')
assert file(work/'mounted.private.ts')==mounted['transformed']==receipt['main']
assert mounted['main']==file(tree/'src/main.ts') and mounted['pins']==96
# Reuse the original disk/physics/DOM adapter with this tree and real production input block.
p=text('prepare.py')
for before,after in [('==857','==870'),('Verified Four, 857','Verified Seat, 870'),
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
x={'source':src,'web':web,'launcher':file(app/'play.mjs'),'compiledEntry':mounted['compiled'],'transformed':mounted['transformed'],'sourceCount':870,'fileCount':101,'originalAssets':70,'pins':96,'flags':57,'high':True,
 'rawInputs':h(raw.encode()),'bindings':file(out/'bindings.ts'),'version':subprocess.check_output(['node','--version'],text=True).strip(),
 'inputs':{name:file(here/name) for name in ('begin.js','actions.js','goals.js','commands.jsonl','upstream.json','build.py')},
 'hostWithoutLocalPaths':h(re.sub(r'^  const base=\{"disk".+$','  const base=INPUTS;',host,flags=re.M).encode())}
(out/'identity.json').write_text(json.dumps(x,indent=2)+'\n')
print('Input identity checked',src,flush=True)
result=subprocess.run(['node','--v8-pool-size=1',out/'host.mjs',out],cwd=tree,env=env)
assert inventory()==src
assert subprocess.check_output(['node','play.mjs','--verify'],cwd=app,text=True).strip()=='OK 101 '+web
print('Source and Web rechecked after session',result.returncode,flush=True)
result.check_returncode()
