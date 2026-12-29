"""Generate a single clean Four replay with read-only coverage observations."""
import json,sys,os,hashlib,subprocess,runpy
from pathlib import Path
here=Path(__file__).resolve().parent
assert __debug__
def run(L,F,P,Y,out,mode,verify=False):
 orig=Y/'r3'
 runpy.run_path(str(F/'run.py'))['run'](L,P,orig,'A',True)
 from build import inventory,digest,FOUR,sha
 from native import replace
 root=P/'Four/coach'
 assert sha((root/'src/world/p0-owner53.ts').read_bytes())=='614fa9200eac1ff20fc188c63bd803672563548c047377bc88e773bec3e95f81'
 assert sha((root/'studio/forge/p0-playable-guarded.ts').read_bytes())=='e1ec48e3ac1f2f34811368d5a5fc350fedc4fb02d0e678f1328e93a57ddf1a1e'
 host=(orig/'host.mjs').read_text()
 if mode=='trace':
  host=replace(host,'plugins:[observe,','plugins:[coverageSource,observe,')
  host=replace(host,'    const perf=measureNative(phys.world)','    audit.init(phys);const perf=measureNative(phys.world)')
  host=replace(host,'await withHost(null,null,idle,',(here/'trace.mjs').read_text()+'\nawait withHost(null,null,idle,')
  host+="\nwrite(join(process.argv[2],'trace.json'),JSON.stringify({frames:audit.frames,meta:audit.meta}),{flag:'wx'})\n"
 elif mode in ('A','B','shadow','off'):
  if mode!='A':
   staged={}
   for name,a,b in json.loads((here/'changes.json').read_text()):
    staged[name]=replace(staged.get(name,(root/name).read_text()),a,b)
   source='const staged='+json.dumps(staged)+';\n'
   source+='const trial={name:"coverage",enforce:"pre",transform(code,id){const path=id.split("/coach/").at(-1);if(Object.hasOwn(staged,path))return {code:staged[path],map:null}}};\n'
   host=replace(host,'plugins:[observe,','plugins:[trial,observe,')
   host=replace(host,'const ts=require(',source+'const ts=require(')
   if mode!='off':host=replace(host,'const flags={','const flags={"VITE_WS_PRIVATE_P0_COVER_128":"1",')
  if mode=='shadow':
   from cases import prepare
   host=prepare(host,mode,here,root,replace)
 else:raise ValueError(mode)
 if verify:
  assert host.encode()==(out/'host.mjs').read_bytes()
  print(mode,'verified');return
 out.mkdir()
 (out/'node_modules').symlink_to(root/'node_modules')
 (out/'host.mjs').write_text(host)
 env=dict(HOME=str(out),PATH=os.environ['PATH'],LANG='C.UTF-8',NODE_ENV='production',GOMAXPROCS='1',UV_THREADPOOL_SIZE='1',RAYON_NUM_THREADS='1',OMP_NUM_THREADS='1',OPENBLAS_NUM_THREADS='1')
 with (out/'native.log').open('w')as log:
  proc=subprocess.run(['node','--v8-pool-size=1',out/'host.mjs',out],cwd=root,env=env,stdout=log,stderr=subprocess.STDOUT,timeout=120)
 assert digest(inventory(root))==FOUR
 print('\n'.join(s[:182]for s in(out/'native.log').read_text().splitlines()[-15:]));assert proc.returncode==0
if __name__=='__main__':run(*[Path(s).resolve()for s in sys.argv[1:6]],sys.argv[6],verify=sys.argv[7:]==['verify'])
