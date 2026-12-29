"""Adapt the original native DOM host to Four. No application module transforms."""
import hashlib,json,os,subprocess,sys,time
from pathlib import Path
from build import digest,inventory,manifest,read,sha
D=Path(__file__).resolve().parent
assert __debug__
def replace(s,a,b):
 assert s.count(a)==1,a[:80]
 return s.replace(a,b,1)
def assemble(game,built,inputs,fixture,seed,dest,mode):
 assert not dest.exists() and mode in ('walk','rider','tide','probe','trip')
 root=game/'coach';web=built/'runner/web'
 info=read(built/'proof.json')
 assert digest(inventory(root))==info['source'] and info['manifest']==manifest(inventory(web))
 assert sha(fixture.read_bytes())=='490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6'
 assert sha(seed.read_bytes())=='c64ae69d60628d943c991247f6f513e050419756c9abcebb6309933e3f856ed0'
 flags=read(built/'observed.json')['effective']
 assert flags['VITE_WS_PRIVATE_P0_TIDE_127K']=='1' and flags['VITE_WS_PRIVATE_P0_RAIL_127']=='1'
 base=dict(disk=str(inputs/'field-habitat-v1/districts.json'),flora=str(inputs/'flora.json'),web=str(web))
 assert sha(Path(base['disk']).read_bytes())=='5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4'
 assert sha(Path(base['flora']).read_bytes())=='6dfcb5e33583a30bc7e730e3010c4a9a2188f3e94e620caf76ce272f26685b5c'
 script=(root/'tools/m04-a/native-host.mjs').read_text()
 assert sha(script.encode())=='c77807c23b4cbe4eea52cc1a68457a2257d3606e7d0890c7d229a9a5f0b41b13'
 script=replace(script,'import {verify,pins,buildEnv} from "./pins.mjs";','')
 block=script[script.index('const flags={'):script.index('function browserAdapter')]
 script=replace(script,block,'const flags='+json.dumps(flags)+';\n')
 script=replace(script,'const base=verify(recovery,atlas)','const base='+json.dumps(base))
 script=replace(script,'"import.meta.env.VITE_"+k','"import.meta.env."+k')
 script=replace(script,'cacheDir:resolve(".m04-a-cache")','cacheDir:join(process.argv[2],"cache"),envFile:false')
 script=replace(script,'class UI extends EventTarget{','''const nodes=[];
 class UI extends EventTarget{
   constructor(){super();nodes.push(this)}
   get parentElement(){return this.parent}
   get isConnected(){return true}
   getBoundingClientRect(){return {width:844,height:390,left:0,top:0}}
   setPointerCapture(){} releasePointerCapture(){} hasPointerCapture(){return false}
 ''')
 script=replace(script,'child.parent=this;','child.parent=this;const id=k.match(/data-m02="([^"]+)"/);if(id)child.dataset.m02=id[1];')
 script=replace(script,'append(...c){this.children.push(...c)}','append(...c){for(const b of c)if(b instanceof UI)b.parent=this;this.children.push(...c)}')
 script=replace(script,'getElementById(k){return this.querySelector(k);}','getElementById(k){return nodes.find(n=>n.id===k)??this.querySelector(k);}')
 script=replace(script,'globalThis.matchMedia=', 'globalThis.HTMLElement=UI;globalThis.HTMLButtonElement=UI;globalThis.innerWidth=844;globalThis.innerHeight=390;globalThis.matchMedia=')
 script=replace(script,'globalThis.self=globalThis;', 'globalThis.window.matchMedia=globalThis.matchMedia;globalThis.window.document=globalThis.document;globalThis.self=globalThis;')
 script=replace(script,'const zone=(await mod("valley")).valley(scene,phys,house,far,collection);','')
 script=replace(script,'    if(tour&&book.data.visits','    const zone=(await mod("valley")).valley(scene,phys,house,far,collection,book.data.position);\n    if(tour&&book.data.visits')
 script=replace(script,'sky.quality(0)','sky.quality(2)')
 script=replace(script,'terrain(0)','terrain(2)')
 script=replace(script,'paintWorld(scene,new T.Texture(),collection,0);','''paintWorld(scene,new T.Texture(),collection,2);
    const {compileRelief}=await studio("m04b-relief")
    const {sites}=compileRelief(JSON.parse(read("studio/examples/m04b-lamina.json")),JSON.parse(read(disk)))
    assert.equal(createHash("sha256").update(JSON.stringify(sites)).digest("hex"),"17089d61919e401b4993d8bb7e2f5fe218099f75073603283bc1b203c2258352")
    ;(await mod("cartography/m04b-lamina.local")).mountRelief(scene,sites)
    ;(await mod("cartography/m04-a-surface")).mountHabitat(scene,collection,JSON.parse(read("checks/m04-a/receipts/pair/habitat.plan.json")))
 ''')
 script=replace(script,'const handle=await rail.openM02WorldRail({scene,phys,canvas,game,hero,save(){},','''const axes={x:0,z:0}
    const handle=await rail.openM02WorldRail({scene,phys,canvas,game,hero,save(){},dryGroundWorld:world,coachLook:()=>0,
      tideFoot:()=>m04tour.snapshot().leg==="home"?"guide":axes.x||axes.z||!(Math.hypot(game.v.x,game.v.z)<=.1)?"move":"ready",''')
 script=replace(script,'    const forge=JSON.parse','''    const m04d=(await mod("preview/m04-d/ridge")).mountRidge({scene,collection,height:land.height,world,toast(){},
       clearance:(o,d,l)=>lod.clearance(o,d,phys.ray(o,d,l))},{visual:true,discovery:true},canvas.dataset)
    const m04tour=(await mod("preview/m04-tour/tea")).makeTour(()=>world.layer(game.p),canvas.dataset,{
       ridge:()=>m04d.visit?.snapshot().phase??"idle",star:()=>!!m04d.base.session?.snapshot().collected.length},()=>{},()=>false,m04d.visual,collection)
    const forge=JSON.parse''')
 script=replace(script,'    (await mod("cartography/m02-forge-cold-cohort.local")).armColdForge(phys,canvas);','''    const perf=measureNative(phys.world)
    // Snapshot membership before arming. Enumerating after arm would
    // change the registry. Never use this list to answer gameplay queries.
    const membership=phys.world.colliders.getAll()

    ;(await mod("world/sealed-cells")).armSealedCells(phys,canvas)
 ''')
 script=replace(script,'return await run({...context,scene','return await run({...context,membership,perf,m04d,m04tour,axes,scene')
 script+='\n'+(D/'course.mjs').read_text()
 dest.mkdir();(dest/'node_modules').symlink_to(root/'node_modules')
 (dest/'host.mjs').write_text(script)
 env=dict(HOME=str(dest),LANG='C.UTF-8',NODE_ENV='production',PATH=os.environ['PATH'],GOMAXPROCS='1',UV_THREADPOOL_SIZE='1',RAYON_NUM_THREADS='1',OMP_NUM_THREADS='1',OPENBLAS_NUM_THREADS='1')
 start=time.monotonic()
 with (dest/'native.log').open('w')as f:
  proc=subprocess.run(['node','--v8-pool-size=1',dest/'host.mjs',dest,mode,fixture,seed],cwd=root,env=env,stdout=f,stderr=subprocess.STDOUT)
 print(dest.name,round(time.monotonic()-start,2),proc.returncode)
 if proc.returncode:
  print('\n'.join(x[:220]for x in (dest/'native.log').read_text().splitlines()[-19:]));raise SystemExit(proc.returncode)
 assert digest(inventory(root))==info['source']
 print((dest/'native.log').read_text()[-340:])
if __name__=='__main__':assemble(*[Path(s).resolve() for s in sys.argv[1:7]],sys.argv[7])
