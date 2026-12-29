"""Read-only host extension for a bounded, multi-region path. No renderer."""
from pathlib import Path
import runpy,sys,hashlib,os,subprocess
assert __debug__
D=Path(__file__).resolve().parent
L,F,P,U,Z=map(lambda x:Path(x).resolve(),sys.argv[1:6])
folder,arm=sys.argv[6:8]
assert arm in ('A','B')
root=P/'Four/coach'
dest=Z/folder
original=P/'spawn-idle/r3'
runpy.run_path(str(F/'run.py'))['run'](L,P,original,'A',True)
from native import replace
from build import inventory,digest,FOUR
prepare=runpy.run_path(str(U/'prepare.py'))['prepare']
host=prepare((original/'host.mjs').read_text(),arm,U,root,replace,L,F)
host=replace(host,'observe,{name:"m04-a-read-only-host"','capture,observe,{name:"m04-a-read-only-host"')
host=replace(host,'const observe={','''const capture={name:'identify-route',enforce:'pre',transform(code,id){
 if(!id.endsWith('/cartography/m02-return-unified-closed.ts'))return
 const marker=' return {sha:p.sha,metres:p.metres,physicalObjects:'
 assert.equal(code.split(marker).length,2)
 return {code:code.replace(marker,' globalThis.__wsIdleProbe.hooks.line={measured,objects,routeTrack,closed};'+marker),map:null}
}}
const observe={''')
host=replace(host,' const unexpected=()=>assert.fail(\'unexpected input, collection or save\')',' let callbacks=0;const unexpected=()=>{callbacks++}')
host=host[:host.index(' marks.push(snapshot(0))')]+(D/'route.mjs').read_text()+host[host.rindex('\n}\nawait withHost'):]
if sys.argv[8:]==['verify']:
 assert (dest/'host.mjs').read_text()==host
 print(folder,'verified');sys.exit()
dest.mkdir()
(dest/'node_modules').symlink_to(root/'node_modules')
(dest/'host.mjs').write_text(host)
env=dict(HOME=str(dest),PATH=os.environ['PATH'],LANG='C.UTF-8',NODE_ENV='production',GOMAXPROCS='1',UV_THREADPOOL_SIZE='1',RAYON_NUM_THREADS='1',OMP_NUM_THREADS='1',OPENBLAS_NUM_THREADS='1')
with (dest/'native.log').open('w')as log:
 proc=subprocess.run(['node','--v8-pool-size=1',dest/'host.mjs',dest],cwd=root,env=env,stdout=log,stderr=subprocess.STDOUT,timeout=180)
assert digest(inventory(root))==FOUR
print('\n'.join(s[:170]for s in(dest/'native.log').read_text().splitlines()[-15:]));assert proc.returncode==0
