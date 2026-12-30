"""Short serial trace using the b1a71eb release's exact mobile menu host. Outputs stay private."""
import hashlib,json,os,re,subprocess,sys,time
from pathlib import Path
assert __debug__
here=Path(__file__).resolve().parent
unit,inputs,out=map(lambda a:Path(a).resolve(),sys.argv[1:4])
which=sys.argv[4]
assert which in ('A','B') and not out.exists() and not out.is_relative_to(unit)
root=unit/'coach';web=unit/'web1/runner/web'
sha=lambda b:hashlib.sha256(b).hexdigest()
pin=lambda p:sha(p.read_bytes())
read=lambda p:json.loads(p.read_bytes())
def files(base):
 return sorted(p.relative_to(base).as_posix() for top in base.iterdir() if top.name!='node_modules'
    for p in (top.rglob('*') if top.is_dir() else [top]) if p.is_file())
def tree():
 h=hashlib.sha256()
 names=files(root)
 for k in names:
  p=root/k
  assert not p.is_symlink()
  h.update(k.encode()+b'\0'+p.read_bytes()+b'\0')
 return len(names),h.hexdigest()
def once(s,x,y):
 assert s.count(x)==1,(x,s.count(x))
 return s.replace(x,y)
source='5e555ce4340155d08b940ce6112091f95efc8b890721011e19605da052fc4d49'
assert tree()==(861,source)
proof=read(unit/'web1/proof.json')
assert proof['source']==read(unit/'applied.json')['mobile']==source
assert read(unit/'applied.json')['base']=='976698ee878ac633fc8e02181678453b0cebbad7e6c75cb89012be0c817679d3'
assert pin(unit/'web1/proof.json')=='04a34342fb0fa37226f39f9f748b86341de394042ce97f152dadca9039ed5f0f'
assert pin(unit/'web1/observed.json')=='2fd47e4c1c44ae7b571284a1d06189bfdba6d1ecc42419a2924857138be6fb01'
manifest=[dict(name=k,bytes=(web/k).stat().st_size,sha256=pin(web/k))for k in files(web)]
assert len(manifest)==101 and sha(json.dumps(manifest,separators=(',',':'),ensure_ascii=False).encode())==proof['manifest']=='9c8b28240bb5d6fd607b879f7bce1aa63c57dcf2f8ad8165c42999d607e255ff'
es=root/'node_modules/@dimforge/rapier3d-compat/rapier.es.js'
assert pin(es)=='e0f7783dae9d3d175ec62c0cafdad84261d8c64c5f7da6ae5b24e858cf9ab759'
orig=unit/'menu'
src=(orig/'host.mjs').read_text()
normalized=re.sub(r'const base=\{".+?\},\{web,disk','const base=INPUTS,{web,disk',src)
assert sha(normalized.encode())=='efdbf053b07e5d956982ece0ec8a77f2bd233e8445d3fa4ced00427c5f16c158'
flags=read(unit/'web1/observed.json')['effective']
assert len(flags)==57 and 'const flags='+json.dumps(flags)+';' in src
assert pin(orig/'bindings.ts')=='42e79c3ed5007e8c8ae8a88f96299d83f1afe310aa3cf4ccce28bad3001f9dd6'
maps=[inputs/'field-habitat-v1/districts.json',inputs/'flora.json']
assert list(map(pin,maps))==['5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4','6dfcb5e33583a30bc7e730e3010c4a9a2188f3e94e620caf76ce272f26685b5c']
s=once(normalized,'const base=INPUTS','const base='+json.dumps(dict(disk=str(maps[0]),flora=str(maps[1]),web=str(web))))
s=once(s,'    const beforeArm=phys.world.colliders.len()','    p0Begin(phys,canvas);gameScene=scene\n    const beforeArm=phys.world.colliders.len()')
s=once(s,'const run=async({mod,canvas,game,phys,world,handle:rail','const run=async({mod,canvas,game,phys,world,school,handle:rail')
s=once(s,'const run=async', (here/'watch.mjs').read_text()+'\nconst run=async')
s=once(s,' const tick=(n=1)=>{',""" const {mark,sample,visual,finish}=p0Track(phys,canvas,rail,world,game,school)
 let phase='settle'
 const tick=(n=1)=>{""")
s=once(s,'    io.simulate(step)','    sample(phase,()=>io.simulate(step));visual(()=>{')
s=once(s,'zone.tick(game.time,step)','zone.tick(game.time,step)})')
s=once(s,'   selected.click()',"""   sample('menu',()=>selected.click(),true)
   phase='landing'""")
s=once(s,' travel("L0","site-5")',""" tick(20);mark("spawn")
 phase='surfaceStill';tick(36);mark("rest")
 phase='surfaceWalk';io.key("KeyW",true);tick(30);io.key("KeyW",false);tick(18);mark('surfaceEnd')
 assert(phys.grounded&&!rail.busy()&&!game.swim)""")
s=once(s,' const from=game.p.clone()',""" mark('crystal')
 phase='caveWalk'
 const from=game.p.clone()""")
s=s[:s.index(' travel("L-2","windstars.base.strata.vault")')]+""" mark("caveEnd")
 log("done")
 finish()
}
await withHost(null,null,run,'tour')
"""
from candidate import install
s=install(root,s,which=='B')
out.mkdir()
(out/'bindings.ts').write_bytes((orig/'bindings.ts').read_bytes())
(out/'node_modules').symlink_to(root/'node_modules')
(out/'host.mjs').write_text(s)
env=dict(HOME=str(out),PATH=os.environ['PATH'],LANG='C.UTF-8',NODE_ENV='production',GOMAXPROCS='1',UV_THREADPOOL_SIZE='1',RAYON_NUM_THREADS='1',OMP_NUM_THREADS='1',OPENBLAS_NUM_THREADS='1')
start=time.monotonic();load1=os.getloadavg()
with (out/'native.log').open('w') as log:
 proc=subprocess.run(['node','--v8-pool-size=1',out/'host.mjs',out],cwd=root,env=env,stdout=log,stderr=subprocess.STDOUT,timeout=155)
assert tree()==(861,source)
(out/'system.json').write_text(json.dumps(dict(before=load1,after=os.getloadavg(),elapsedS=time.monotonic()-start,affinity=sorted(os.sched_getaffinity(0)),arm=which)))
print(which,round(time.monotonic()-start,3),sorted(os.sched_getaffinity(0)))
print('\n'.join(q[:145]for q in (out/'native.log').read_text().splitlines()[-12:]))
proc.check_returncode()
