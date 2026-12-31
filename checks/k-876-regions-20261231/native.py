"""Build a fresh CPU run from the exact, archived instrument, discarding the previous itinerary."""
import sys,hashlib,json,subprocess,os,re
from pathlib import Path
if not __debug__:raise RuntimeError("assertions required")
os.umask(0o077)
proof=Path(__file__).resolve().parent
previous=Path(sys.argv[1]).resolve()
job,inputs,app,refs,out=[Path(p).resolve()for p in sys.argv[2:]]
sha=lambda b:hashlib.sha256(b).hexdigest()
file=lambda p:sha(p.read_bytes())
assert file(previous/'identity.json')=='4bc78d9787688f3a8629eda163c6006ecd8da10238cac69c3346c28fc03a109e'
pin=json.loads((previous/'identity.json').read_bytes())
for k,v in pin['inputs'].items():assert file(previous/k)==v
assert not out.exists()
old=previous/'build.py'
prep=old.read_text().split("result=subprocess.run(['node','--v8-pool-size=1',out/'host.mjs'")[0]
assert prep.endswith('\n') and 'result.check_returncode' not in prep
env0={'__file__':str(old),'__name__':'__main__'}
sys.argv=[str(old),*map(str,[job,inputs,app,refs,out])]
exec(compile(prep,str(old),'exec'),env0)
env,tree=env0['env'],env0['tree']
verified=json.loads((out/'identity.json').read_bytes())
assert verified==pin
sub,part=env0['sub'],env0['part']
read=lambda p:(out/p).read_text()
main=read('mounted.private.ts')
host=read('host.mjs')
# Actual main.ts control block with the production post-simulation visit and collection logic.
bindings=read('bindings.ts')
save=part(main,'  const { open, found } = legacyView','  const ambientDrift = ')
save=save.replace('import.meta.env.VITE_WS_M02_YARD_SAFE_RELOAD','"1"')
post=part(main,'    if (zone.opened && record(','  const shaftLayer=')
settings=part(main,'  input("flow").checked = book.data.clock.flow;','  addEventListener("pagehide"')
travel=part(main,'  function travelMessage(','  if(androidPreviewScope){\n    for(const id of')
panel=part(main,'  function showMap(','  select("quality").selectedIndex = quality;')
defs=part((tree/'src/map.ts').read_text(),'export const siteLayers:','};\n').replace('export const','const')+'};'
glue=(proof/'mount.ts').read_text()
bindings=sub(bindings,'game,rail,world,school,','game,rail,world,school,ctx,')
bindings=sub(bindings,'dialog={open:false}','dialog=ctx.dialog')
bindings=sub(bindings,'    school.tick(dt,p,quality);\n  }','    school.tick(dt,p,quality);\n'+post)
bindings=sub(bindings,' const tideFoot=',glue+'\n'+defs+'\n'+save+'\n'+travel+'\n'+settings+'\n'+panel+'\n const tideFoot=')
bindings=sub(bindings,'  simulate,releaseControls,tideFoot,','  simulate,releaseControls,tideFoot,save,open,found,route,siteLayers,init(){canWrite=packs.writable;save()},')
assert travel in bindings and panel in bindings and post in bindings
assert bindings.count('game.warp(')==1
assert 'game.p.set(' not in bindings and 'game.p.copy(' not in bindings
# DOM-backed list actions and save handlers share the original inputs' yaw and position.
host=sub(host,'    (await mod("art")).monuments(scene);','    const art=await mod("art"),landmarks=art.monuments(scene);')
host=sub(host,'    const world=new (await mod("world/world")).WorldCore(scene,phys,house,collection,[],book.data,()=>{},()=>{});','''    const world=new (await mod("world/world")).WorldCore(scene,phys,house,collection,[],book.data,()=>{},()=>controls?.save());''')
host=sub(host,'let controls,notify=()=>{}','let notify=()=>{}')
host=sub(host,'    const book=copy?.book','    let controls;const book=copy?.book')
host=sub(host,'    controls=makeControls({canvas,step:',(proof/'context.js').read_text()+'\n    controls=makeControls({ctx,canvas,step:')
host=sub(host,'beforeArm,book,mod,land,wayfinding,scene,lod,m04d})=>','beforeArm,book,mod,land,wayfinding,scene,lod,m04d,ctx})=>')
host=sub(host,'return await run({...context,wayfinding','return await run({...context,ctx,wayfinding')
# No prior route commands are executed; retain the production fixed-step CPU and safety checks.
host=host[:host.index('const do76=cmd=>')]+(proof/'regions.js').read_text()+'\n}\nawait withHost(null,null,run,"tour")\n'
assert not any(k in host for k in ('game.warp(','game.p.copy(','game.p.set(','setTranslation(','setVelocity(','setEnabled(','setNextKinematic','isTrusted:true','shaft.request(','localStorage.setItem('))
(out/'bindings.ts').write_text(bindings)
(out/'host.mjs').write_text(host)
(out/'actions.jsonl').write_bytes(b'')
inputs={k:file(proof/k)for k in ['native.py','mount.ts','context.js','regions.js']}
evidence={k:pin[k]for k in ['source','web','launcher','compiledEntry','transformed','sourceCount','fileCount','originalAssets','pins','flags','high','rawInputs','version']}
evidence.update(baseReceipt=file(previous/'identity.json'),sameInstrumentBeforeAdaptation=verified==pin,bindings=file(out/'bindings.ts'),inputs=inputs,
 host=sha(re.sub(r'^  const base=\{"disk".+$','  const base=INPUTS;',host,flags=re.M).encode()),
 production={k:sha(v.encode())for k,v in dict(landing=travel,panel=panel,progress=post,saveWithFlag=save,settings=settings).items()})
(out/'identity.json').write_text(json.dumps(evidence,indent=2)+'\n')
subprocess.run(['node','--check',out/'host.mjs'],cwd=tree,env=env,check=True)
r=subprocess.run(['node','--v8-pool-size=1',out/'host.mjs',out],cwd=tree,env=env)
assert env0['inventory']()==pin['source']
assert subprocess.check_output(['node','play.mjs','--verify'],cwd=app,text=True).strip()=='OK 101 '+pin['web']
print('Original source and Web rechecked',r.returncode,flush=True)
r.check_returncode()
