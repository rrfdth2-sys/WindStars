"""Build a disposable host from the verified original Four. Never edit the private game."""
import hashlib,json,os,runpy,sys,subprocess,time,resource
from pathlib import Path
assert __debug__
D=Path(__file__).resolve().parent
L,F,P,Z=[Path(x).resolve()for x in sys.argv[1:5]]
name=sys.argv[5];folder=sys.argv[6]if len(sys.argv)>6 else name
assert folder in (name,'probe2','probe3','control2')
assert name in ('A1','A2','B1','B2','probe','control')
root=P/'Four/coach'
dest=Z/folder
original=P/'spawn-idle/r3'
runpy.run_path(str(F/'run.py'))['run'](L,P,original,'A',True)
from native import replace
from build import inventory,digest,FOUR
def sha(x):return hashlib.sha256(x).hexdigest()
host=(original/'host.mjs').read_text()
trial=name.startswith('B')or name=='probe'
if trial:
 receipt=json.loads((D/'reversal.json').read_text())
 files={}
 for k,a,b in json.loads((D/'changes.json').read_bytes()):
  old=(root/k).read_bytes()
  assert receipt[k]['original']==sha(old)
  files[k]=replace(files.get(k,old.decode()),a,b)
 assert len(files)==4 and all(sha(files[k].encode())==v['applied']for k,v in receipt.items())
 staged='const staged='+json.dumps(files)+';\n'
 staged+='const trial={name:"fern",enforce:"pre",transform(code,id){const path=id.split("/coach/").at(-1);if(Object.hasOwn(staged,path))return {code:staged[path],map:null}}};\n'
 host=replace(host,'plugins:[observe,','plugins:[trial,observe,')
 host=replace(host,'const ts=require(',staged+'const ts=require(')
 host=replace(host,'const flags={','const flags={"VITE_WS_PRIVATE_P0_FERN_128":"1",')
host=replace(host,'observe,{name:"m04-a-read-only-host"','identify,observe,{name:"m04-a-read-only-host"')
host=replace(host,'const observe={','''const identify={name:'fern-observer',enforce:'pre',transform(code,id){
 if(!id.endsWith('/cartography/m02-return-unified-closed.ts'))return
 const marker=' return {sha:p.sha,metres:p.metres,physicalObjects:'
 assert.equal(code.split(marker).length,2)
 const tap=' const pin=new Set([...routeTrack,...closed.map(k=>objects.get(k))]);'+
   'const fern=p.compiled.find(s=>s.owner==="north-fern-bridge").groups.flat().map(x=>objects.get(x.id)).filter(c=>!pin.has(c));'+
   'globalThis.__wsIdleProbe.hooks.section={measured,pin,objects,fern,handles:fern.map(c=>c.handle),witnessReturningWheels};'
 return {code:code.replace(marker,tap+marker),map:null}
}}
const observe={''')
host=replace(host,'async function idle({mod,land,','async function idle({mod,R,land,')
host=replace(host,' const unexpected=()=>assert.fail(\'unexpected input, collection or save\')',' let callbacks=0;const unexpected=()=>{callbacks++}')
host=replace(host,'    const perf=measureNative(phys.world)','''    hooks.plug=phys.world.createCollider(R.ColliderDesc.cuboid(.09,.09,.09).setTranslation(513,-201,511))
    phys.world.updateSceneQueries()
    const perf=measureNative(phys.world)''')
host=host[:host.index(' marks.push(snapshot(0))')]+' const trialRun='+str(trial).lower()+',faultRun='+str(name in ('probe','control')).lower()+'\n'+(D/'cycle.mjs').read_text()+host[host.rindex('\n}\nawait withHost'):]
if sys.argv[7:]==['verify']:
 assert (dest/'host.mjs').read_text()==host
 print(name,'verified');sys.exit()
dest.mkdir(mode=0o700)
(dest/'node_modules').symlink_to(root/'node_modules')
(dest/'host.mjs').write_text(host)
env=dict(HOME=str(dest),PATH=os.environ['PATH'],LANG='C.UTF-8',NODE_ENV='production',GOMAXPROCS='1',UV_THREADPOOL_SIZE='1',RAYON_NUM_THREADS='1',OMP_NUM_THREADS='1',OPENBLAS_NUM_THREADS='1')
load=os.getloadavg();t=time.monotonic()
with (dest/'native.log').open('x')as log:
 proc=subprocess.run(['node','--v8-pool-size=1',dest/'host.mjs',dest],cwd=root,env=env,stdout=log,stderr=subprocess.STDOUT,timeout=180)
m=dict(mode=name,trial=trial,elapsed=time.monotonic()-t,load=[load,os.getloadavg()],cpu=sorted(os.sched_getaffinity(0)),
 rssKiB=resource.getrusage(resource.RUSAGE_CHILDREN).ru_maxrss,hostSha=sha(host.encode()),exit=proc.returncode)
(dest/'run.json').write_text(json.dumps(m))
assert digest(inventory(root))==FOUR
print('\n'.join(s[:158]for s in(dest/'native.log').read_text().splitlines()[-13:]))
assert proc.returncode==0
