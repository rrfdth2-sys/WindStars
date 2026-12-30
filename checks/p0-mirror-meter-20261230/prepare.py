"""Assemble only a disposable Mirror K CPU adapter. Require the signed-delivery source and the clean menu host."""
from pathlib import Path
import hashlib,json,sys,os,subprocess,re
assert __debug__
os.umask(0o077)
here=Path(__file__).resolve().parent
mobile,inputs,android,prior,webview,out=[Path(a).resolve() for a in sys.argv[1:7]]
mode=sys.argv[7]
assert mode in {'A','B','Q'}
assert not out.exists()
def sha(b):return hashlib.sha256(b).hexdigest()
def sub(s,x,y):
 assert s.count(x)==1,x[:64]
 return s.replace(x,y,1)
def piece(s,x,y):
 i=s.index(x)
 return s[i:s.index(y,i+len(x))]
root=mobile/'coach'
web=mobile/'web1/runner'
def tree():
 h=hashlib.sha256()
 paths=sorted((f.relative_to(root).as_posix(),f)for k in root.iterdir()if k.name!='node_modules'for f in ([k]if k.is_file()else k.rglob('*'))if f.is_file())
 assert len(paths)==861
 for key,p in paths:
  assert not p.is_symlink()
  h.update(key.encode()+b'\0'+p.read_bytes()+b'\0')
 return h.hexdigest()
src=tree()
assert src=='5e555ce4340155d08b940ce6112091f95efc8b890721011e19605da052fc4d49'
assert sha((web/'play.mjs').read_bytes())=='3aa44ab34fba8fc0d44f95d50dcc6ea535e4b50d3ebc7bfa0a2ce26279bd428a'
assert subprocess.check_output(['node','play.mjs','--verify'],cwd=web,text=True).strip()=='OK 101 9c8b28240bb5d6fd607b879f7bce1aa63c57dcf2f8ad8165c42999d607e255ff'
flags=json.loads((mobile/'web1/observed.json').read_bytes())['effective']
assert len(flags)==57 and sha(json.dumps(flags,sort_keys=True,separators=(',',':')).encode())=='ce58fb639873a53c7ebdc5670906234263a0ed8d9cb401a3faecfc830c25f7a8'
base=dict(disk=str(inputs/'field-habitat-v1/districts.json'),flora=str(inputs/'flora.json'),web=str(web/'web'))
assert sha(Path(base['disk']).read_bytes())=='5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4'
assert sha(Path(base['flora']).read_bytes())=='6dfcb5e33583a30bc7e730e3010c4a9a2188f3e94e620caf76ce272f26685b5c'
host=(mobile/'menu/host.mjs').read_text().split('// CPU-only. No player warp')[0]
host=re.sub(r'const base=\{.*?\},\{web,disk,flora\}=base;', 'const base=!LOCAL!,{web,disk,flora}=base;',host)
assert sha(host.encode())=='ff7783c9737d90b06e7508cb5624525087a9465e619edf94300ae53063206683'
host=sub(host,'!LOCAL!',json.dumps(base))
assert 'const flags='+json.dumps(flags)+';' in host
binding=(mobile/'menu/bindings.ts').read_text()
assert sha(binding.encode())=='42e79c3ed5007e8c8ae8a88f96299d83f1afe310aa3cf4ccce28bad3001f9dd6'
main=(root/'src/main.ts').read_text()
# Reuse original camera collision probes, touch handlers, stick and fixed-step input.
drag=piece(main,'  let pointers = new Map<number','  let stick = el("stick");')
camera=piece(main,'  const shaftLayer=','  let acc = 0,')
binding=sub(binding,' const pointers=new Map()',' let distance=6.25,t=0;const hypot=Math.hypot,input=el;')
binding=sub(binding,'controls,T})','controls,T,canvas,hero,lod,depthRegion,camera})')
binding=sub(binding,' const tideFoot=',drag+camera.replace('import.meta.env','('+json.dumps(flags)+')')+' const tideFoot=')
binding=sub(binding,'  simulate,releaseControls,tideFoot,','  simulate,releaseControls,tideFoot,advance(dt){t+=dt;follow(dt)},')
host=sub(host,'    controls=makeControls({game,','    const camera=new T.PerspectiveCamera(56,844/390,.07,950);\n    controls=makeControls({canvas,hero,lod,camera,depthRegion:(await mod("world/strata")).depthRegion,game,')
host=sub(host,'return await run({...context,beforeArm','return await run({...context,camera,beforeArm')
assert sha(binding.encode())=='f721ac4321c63559b5d3a0e50861a78ea1cfb2e9f5f8fd23452f5f8403661d97'
assert flags['VITE_WS_PRIVATE_FULL_PERF']==flags['VITE_WS_PRIVATE_P0_BENCH55']=='1'
assert sha((prior/'thread.c').read_bytes())=='fe85fb10e22e1b240d909778c0b11a9677df8c29000dc3d1c1ea21ba58a71cf0'
assert sha((android/'menu.mjs').read_bytes())=='9129941dba75a15b5a7d4ad29b4b6c8e5d43719131b72d275376c87de2e659d9'
menu=(android/'menu.mjs').read_text()
assert sha((webview/'capture-only.patch').read_bytes())=='a7979251adc77e6381297bdecd3853c46267d608bb144fe0e7948aa2d6034f5b'
path='src/cartography/m02-full-world-perf.local.ts'
original=(root/path).read_text()
assert sha(original.encode())=='2dac4a856a44f67cb4cdaa7e7e5064cc85ff709351bd11e50a961fb112f0122e'
out.mkdir()
(out/'node_modules').symlink_to(root/'node_modules',target_is_directory=True)
(out/path).parent.mkdir(parents=True)
(out/path).write_text(original)
def apply(file,reverse=False,fail=False):
 result=subprocess.run(['git','apply','--no-index',*(['--reverse'] if reverse else []),*(['--check']if fail else []),str(file)],cwd=out,capture_output=True)
 assert (result.returncode!=0)==fail
patches=[webview/'capture-only.patch']if mode!='A'else []
if mode=='Q':patches.append(here/'qa-on-request.patch')
for file in patches:
 apply(file);apply(file,fail=True)
 if file.name=='capture-only.patch':
  assert sha((out/path).read_bytes())=='7018c249b3fb94f686009812721e53f1a632d9ff74e8d3e44d90eab7b77e58e8'
changed=(out/path).read_bytes()
for file in reversed(patches):apply(file,reverse=True)
assert (out/path).read_text()==original
for file in patches:apply(file)
assert (out/path).read_bytes()==changed
# Same assembly and sealed-cell installation order for every arm. Keep draw counters clearly empty.
host=sub(host,'plugins:[{name:"m04-a-read-only-host"', 'plugins:[probe,{name:"m04-a-read-only-host"')
host=sub(host,'{body:new UI(),createElement:', '{head:new UI(),hidden:false,body:new UI(),createElement:')
host=sub(host,'    const canvas=new UI(),game=','    const game=')
install="""
    const canvas=new UI()
    globalThis.devicePixelRatio=1;canvas.width=844;canvas.height=390
    const renderer={domElement:canvas,info:{render:{calls:0,triangles:0},programs:[],reset(){}},getPixelRatio:()=>1}
    const place=()=>{const p=game.p;return {region:world.label(p)||land.sites[land.area(p.x,p.z,p.y)][0],layer:handle.liveLayer?.()??world.layer(p),xyz:p.toArray().map(v=>+v.toFixed(2)),quality:2,adaptive:false}}
    const frameMeter=(await mod("cartography/m02-full-world-perf.local")).createFullWorldPerf(phys.world,renderer,place)
"""
host=sub(host,'    const scene=new T.Scene()',install+'    const scene=new T.Scene()')
for name,x in [('range','(await mod("peaks")).peaks(scene);'),('landmarks','(await mod("art")).monuments(scene);'),('court','baseModules["world/starCourt"].starCourt(scene,phys);'),('cascades','baseModules["water/falls"].falls(scene,phys,collection);'),('optics','baseModules["water/optics"].diveOptics(scene,sky);')]:
 host=sub(host,x,'const '+name+'='+x)
host=sub(host,'    return await run({...context,camera,','    document.body.dataset.ready="1";camera.layers.enable(1);\n    return await run({...context,frameMeter,place,renderer,sky,range,landmarks,court,cascades,optics,camera,')
# Reuse the shipped menu harness. Both target buttons use yaw=0 and pitch=.115. Keep look state shared.
menuPart=piece(menu,' const main=read("src/main.ts"',' const evidence=')
menuPart=sub(menuPart,'const dialog=new UI(),labels=[]','const dialog=new UI(),labels=[];const classes=new Set();dialog.classList={add:(...x)=>x.forEach(y=>classes.add(y)),remove:(...x)=>x.forEach(y=>classes.delete(y)),contains:x=>classes.has(x),toggle:(x,on)=>on?classes.add(x):classes.delete(x)}')
menuPart=sub(menuPart,'androidPreviewScope}){",','androidPreviewScope,view}){",')
menuPart=sub(menuPart,'  body,','  body.replace("yaw=look;pitch=tilt;","yaw=look;pitch=tilt;view(look,tilt);"),')
menuPart=sub(menuPart,'route,open,androidPreviewScope,','route,open,androidPreviewScope,view:io.view,')
binding=sub(binding,'  simulate,releaseControls,tideFoot,','  simulate,releaseControls,tideFoot,view(a,b){yaw=a;pitch=b},')
select=piece(menu,'   const tabs=el("layerNav")','   const was=game.p.clone()')
# Use the shipped render, accumulator, map pause, contacts, follow, LOD, actor, water and ecology code.
# Exclude HUD, precipitation, audio, real GPU work, startup and the synthetic host's RAF reschedule.
render=piece(main,'  function render(now: number) {','    refreshSwordMode();')+piece(main,'    const stage=game.chargeStage;','    const label=game.chargeProgress')+piece(main,'    const glowTier = game.anim','    stars.forEach(')
render+=piece(main,'    if(import.meta.env.VITE_WS_M02_MINI_FRAME_METER==="1"||import.meta.env.VITE_WS_PRIVATE_FULL_PERF==="1")frameMeter!.renderBegin();','    sky.reflect(')
render+=piece(main,'    if(import.meta.env.VITE_WS_M02_MINI_FRAME_METER==="1"||import.meta.env.VITE_WS_PRIVATE_FULL_PERF==="1")frameMeter!.end(now);','    if (starting) {')+'  }\n'
render=render.replace('import.meta.env','flags')
assert render.count('simulate(step);')==1 and render.count('frameMeter!')==7
render=sub(render,'    let region =','    measured.sim=cpu();\n    let region =')
render=sub(render,'    renderer.info.reset();','    measured.sim0=cpu();\n    renderer.info.reset();')
render=sub(render,'    ms = now - last;','    measured.dt=dt;ms = now - last;')
s=(here/'native.ts.in').read_text()
if mode=='Q':
 assert sha(changed)=='8de798af6b8c816b6d62483919cdb97f5dc17dcea8632423abb81cbe864bf880'
 k=' rail.updateUI()\n for(let j=0;j<6;j++)'
 s=sub(s,k,(here/'qa-scene.ts.in').read_text()+'\n'+k)
for x,y in [('/* MENU */',menuPart),('/* SELECT */',select),('/* RENDER */',render),('/* DETAILS */',piece(main,'  const details:','  const hapticsToggle')),('/* CLOUDS */',piece(main,'  const contact = mesh(','  const { open, found }')),('/* VIS */',piece(main,'  document.addEventListener("visibilitychange", () => {','  function showMap('))]:
 s=sub(s,x,y)
s=sub(s,'/* CONFIG */',json.dumps(dict(mode=mode,source=src,meter=sha(changed),body=sha(render.encode()),flagCount=len(flags))))
(out/'prefix').write_text(host)
(out/'driver.ts').write_text(s)
subprocess.run(['node','-e',"""
const ts=require('typescript'),fs=require('fs')
const r=ts.transpileModule(fs.readFileSync('driver.ts','utf8'),{reportDiagnostics:true,compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}})
if(r.diagnostics.length)throw Error(JSON.stringify(r.diagnostics).slice(0,300))
fs.writeFileSync('host.mjs',fs.readFileSync('prefix','utf8')+'\\n'+r.outputText)
"""],cwd=out,check=True)
(out/'bindings.ts').write_text(binding)
subprocess.run(['gcc','-O2','-Wall','-Wextra','-Werror','-shared','-fPIC',str(prior/'thread.c'),'-o',str(out/'clock.node')],check=True)
print('built',mode,sha(changed),sha(render.encode()))
