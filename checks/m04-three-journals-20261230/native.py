"""Derive a CPU route test from the private mobile diagnostic host. No browser or save."""
import os, sys, json, hashlib, re, subprocess
from pathlib import Path
if not __debug__: raise RuntimeError("assertions required")
os.umask(0o077)
mobile,public,inputs,temp=map(lambda a: Path(a).resolve(),sys.argv[1:5])
way='candidate'

verified=Path(sys.argv[5]).resolve()
here=Path(__file__).resolve().parent
pin=lambda b:hashlib.sha256(b).hexdigest()
old=mobile/'menu'
src=mobile/'coach'
assert (verified/way).is_dir()
assert not temp.exists()
temp.mkdir(parents=True)
tree=temp/'tree'
def files(d):
 return {p.relative_to(d).as_posix():p for p in d.rglob('*') if p.is_file() and 'node_modules' not in p.relative_to(d).parts}
def digest(d):
 h=hashlib.sha256()
 for k,v in sorted(files(d).items()):h.update(k.encode()+b'\0'+v.read_bytes()+b'\0')
 return h.hexdigest()
assert digest(src)=='5e555ce4340155d08b940ce6112091f95efc8b890721011e19605da052fc4d49'
overlay=files(verified/'sparse')
assert all(k.startswith('src/preview/m04-tour/') or k in ('tools/m04-69.mjs','src/preview/m04-d/ridge.ts') for k in overlay)
for k,p in (files(src)|overlay).items():
 q=tree/k
 q.parent.mkdir(parents=True,exist_ok=True)
 os.link(p,q)
for d in [temp,tree]:
 mods=d/'node_modules';mods.mkdir()
 for child in (src/'node_modules').iterdir():
  if not child.name.startswith('.'):(mods/child.name).symlink_to(child,target_is_directory=child.is_dir())
tool=(tree/'tools/m04-69.mjs').read_bytes()
proof=json.loads(tool.split(b'const proof=')[1].split(b'\nfunction attachRidge')[0])
assert all(pin((tree/k).read_bytes())==v for k,v in proof['files'].items())
idx=dict(treeDigest=digest(tree),pins=len(proof['files']),phase=way)
assert idx['pins']==96 and idx['treeDigest']=='cf1e56844e417cde01d3a2fd5c8a0c20c04d07c63681e8c188fbae345a613995'
assert digest(verified/way)==idx['treeDigest']
# Take actual transformed map callbacks including the original navigation and
# pause / clear hooks, not a second implementation of those entry points.
receipt=json.loads((verified/'checked.json').read_bytes())[way]
assert pin((here/'entry.mjs').read_bytes())=='b58da51aa6416a181e4da8ffe04bd7987c008c241ff0f6bb7092bbab4b988c7e'
entry=(here/'entry.mjs').read_text()+'\nwrite(out+".private.ts",body,{flag:"wx"})\n'
(temp/'extract.mjs').write_text(entry)
subprocess.run(['node',temp/'extract.mjs',verified/way,inputs,mobile/'web1/runner/web',temp/'mounted'],check=True,timeout=40,env=dict(os.environ,GOMAXPROCS='1'))
idx['mounted']=pin((temp/'mounted.private.ts').read_bytes())
assert idx['mounted']==receipt['transformed'] and receipt['tree']==idx['treeDigest']
(temp/'id.json').write_text(json.dumps(idx))
host=(old/'host.mjs').read_text()
# Replace only the machine-local paths in the signed-off private CPU adapter.
host=re.sub(r'^  const base=\{"disk".+$','  const base=INPUTS;',host,flags=re.M)
assert pin(host.encode())=='f16315b4b13364fd64761a986f55a309163a7e91a225e99f419320c7bb5cfd32'
menu=(public/'menu.mjs').read_text()
assert pin(menu.encode())=='9129941dba75a15b5a7d4ad29b4b6c8e5d43719131b72d275376c87de2e659d9'
assert host.rstrip().endswith(menu.rstrip())
base={'disk':str(inputs/'field-habitat-v1/districts.json'),'flora':str(inputs/'flora.json'),'web':str(mobile/'web1/runner/web')}
head=host.partition(menu.rstrip())[0].replace('const base=INPUTS;','const base='+json.dumps(base)+',{web,disk,flora}=base;browserAdapter(web);')
# The last wayList belongs to the current chart. Unlike a real browser the
# disposable UI host also keeps old nodes and can find an already-closed list.
head=head.replace('return nodes.find(n=>n.id===k)??this.querySelector(k);','return nodes.findLast(n=>n.id===k)??this.querySelector(k);')
head=head.replace('new baseModules["exploration/wayfinding"].CaveGuide(scene,world,phys);','const wayfinding=new baseModules["exploration/wayfinding"].CaveGuide(scene,world,phys);')
head=head.replace('    const m04tour=',"""    const counts=()=>[phys.world.bodies.len(),phys.world.colliders.len()]
    const beforeTour=counts()
    const m04tour=""").replace('    const forge=JSON.parse(canvas.dataset.m02RecoveredForge)',"""    const afterTour=counts()
    assert.deepEqual(beforeTour,afterTour)
    const forge=JSON.parse(canvas.dataset.m02RecoveredForge)""")
head=head.replace('...context,beforeArm,io:controls','...context,beforeTour,afterTour,wayfinding,beforeArm,io:controls')
binding=(old/'bindings.ts').read_text()
assert pin(binding.encode())=='42e79c3ed5007e8c8ae8a88f96299d83f1afe310aa3cf4ccce28bad3001f9dd6'
# The old CPU menu test placed its view variables in a separate closure. Keep
# the game's exact menu/statements and let WASD consume the same yaw + pitch.
prefix,section=menu.split(' const main=read(',1)
section,rest=section.split(' const transpiled=ts.transpileModule(binding,',1)
mount=' const main=read('+section
mount=mount.replace('read("src/main.ts","utf8")','here("mounted.private.ts")')
mount=mount.split('  .replace("    wayfinding.select();')[0].replace('const body=[jump,menu]',"""const hidden=slice(main,'  document.addEventListener("visibilitychange",','  function showMap(')
 const panel=read("src/exploration/wayfinding-menu.ts","utf8").split("export function showWayLayer(")
 assert.equal(panel.length,2)
 const way="function showWayLayer("+panel[1]
 const body=[jump,hidden,way,menu]""")+' assert(body.includes('+section.split(' assert(body.includes(')[1]
mount=mount.replace('androidPreviewScope}){','androidPreviewScope,wayfinding,wayMarks,wayGoal,wayGoals,wayNodes,pool,save}){')
mount=mount.replace('wayfinding={select(){}},','').replace('hour=9.1,lens=false;','hour=9.1,lens=false;let acc=0,last=0;')
assert 'function showWayLayer(' in mount and 'm04tour.clear();' not in mount
mount=mount.replace('export default function({','function mount({').replace('let yaw=0,pitch=.115;','')
mount=mount.replace('const atlas=()=>','const atlas=(...args:any[])=>').replace('c.id="atlas";return c','c.id="atlas";c.pick=args[10];return c')
assert 'function mount(' in mount and 'let yaw=' not in mount
head=head.replace("const code=ts.transpileModule(here('bindings.ts'),",mount+"""
const shared=here('bindings.ts').replace(' return {\\n  simulate,',binding+'\\n return {mount,simulate,')
assert(shared.includes('return {mount,simulate,'))
const code=ts.transpileModule(shared,""")
binding=binding.replace('stickX,stickY,yaw,stickId','stickX,stickY,yaw,pitch,stickId')
assert 'yaw,pitch,stickId' in binding
(temp/'bindings.ts').write_text(binding)
prefix=prefix.replace('land,m04tour})','land,m04tour,m04d,lod,scene,collection,terrain,grass,eco,beforeTour,afterTour,wayfinding})')
prefix=prefix.replace(' const tick=(n=1)=>',' let post=()=>{};const tick=(n=1)=>').replace('zone.tick(game.time,step)','zone.tick(game.time,step);post(step)')
startup=' UI.prototype.insertBefore='+rest.split(' UI.prototype.insertBefore=',1)[1].split(' el("settings").click()',1)[0]
startup=startup.replace(' install({world',''' const {wayMarks,wayGoals,wayGoal,wayNodes}=await mod("cartography/wayfinding")
 const {pool}=await mod("cartography/water/map")
 let suppressedSaves=0
 io.mount({wayfinding,wayMarks,wayGoals,wayGoal,wayNodes,pool,save:()=>{suppressedSaves++},world''')
route=(here/'session.mjs').read_text()
body=head+prefix+startup+route+'\n}\nawait withHost(null,null,run,"tour")\n'
assert 'game.warp(' not in body and 'game.p.set(' not in body
(temp/'host.mjs').write_text(body)
child=subprocess.run(['node',str(temp/'host.mjs'),str(temp)],cwd=tree,env=dict(os.environ,GOMAXPROCS='1',RAYON_NUM_THREADS='1',UV_THREADPOOL_SIZE='1'),timeout=118)
assert digest(src)=='5e555ce4340155d08b940ce6112091f95efc8b890721011e19605da052fc4d49'
assert digest(tree)==digest(verified/way)==idx['treeDigest']
sys.exit(child.returncode)
