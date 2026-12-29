"""Small replays on original 127K Four. Import the P0-128 host utilities from the supplied directory."""
import json,os,sys,subprocess
from pathlib import Path
HERE=Path(__file__).resolve().parent
assert __debug__

def run(old,private,folder,mode,op,exp=None):
 sys.path.insert(0,str(old))
 from build import digest,inventory,manifest,read,sha
 from native import replace
 p=private
 a=p/'Four/coach'
 source=a
 web=p/'webA'
 if exp:
  source=p/exp/'coach'
  web=p/('web'+exp)
 proof=read(web/'proof.json')
 assert digest(inventory(source))==proof['source'] and manifest(inventory(web/'runner/web'))==proof['manifest']
 assert digest(inventory(a))=='701134f53f37cf41fa780dfdae29f68c993b82c45a9e05a4eceec47e783717ae'
 assert sha((a/'src/world/sealed-cells.ts').read_bytes())=='95dcb6f92f88a86e00f3708e7f5439bb0253c1d11c46de6f819c2f8cb73987c5'
 assert sha((a/'src/world/local-index.ts').read_bytes())=='7b8f2f63b32c0f846f14e6a001a390c2e292717993facc1aefc9d9b6f4088ba4'
 assert sha((a/'node_modules/@dimforge/rapier3d-compat/rapier.cjs.js').read_bytes())=='05a44b80ea34fd1041a0bf9dbcd4b1f39fe75f4512714edc16b29fb2bf55a770'
 tide,seed=p/'input.json',p/'seed.json'
 assert sha(tide.read_bytes())=='490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6'
 assert sha(seed.read_bytes())=='c64ae69d60628d943c991247f6f513e050419756c9abcebb6309933e3f856ed0'
 assert mode in ('tide','walk','rider') and not folder.exists()
 base=p/('nA-'+mode+'6')
 assert read(base/'samples.json')['n']==dict(tide=576,walk=144,rider=352)[mode]
 body=(base/'host.mjs').read_text()
 assert body.endswith((old/'course.mjs').read_text())
 if exp:
  before,after=[read(w/'observed.json')['effective']for w in (p/'webA',web)]
  body=replace(body,'const flags='+json.dumps(before)+';','const flags='+json.dumps(after)+';')
  body=replace(body,str(p/'webA/runner/web'),str(web/'runner/web'))
 assert op=='trace' and not exp and mode=='tide'
 if op=='trace':
  body=replace(body,'function measureNative(w){',(HERE/'trace.mjs').read_text()+'\nfunction measureNative(w){\n trace129(w)')
  body=replace(body,'     tick(++n)','     traceBegin129(n+1);tick(++n);traceEnd129()')
  body=replace(body,' const result={which,marks,actions',' const result={which,marks,actions,builds129,sites129,local:canvas.__p0LocalRead()')
 if op in ('trace','short','window','probe'):
  body=body[:body.index("   phase='west'")]+" }\n"+body[body.index(" const result={which,marks,actions"):]
 if mode=='rider'and op!='long':
  body=body[:body.index("   const a=p.clone()")] +body[body.index(" }else{\n   phase='call'"):]
 folder.mkdir()
 (folder/'node_modules').symlink_to(source/'node_modules')
 (folder/'host.mjs').write_text(body)
 env=dict(HOME=str(folder),PATH=os.environ['PATH'],LANG='C.UTF-8',NODE_ENV='production',GOMAXPROCS='1',UV_THREADPOOL_SIZE='1',RAYON_NUM_THREADS='1',OMP_NUM_THREADS='1',OPENBLAS_NUM_THREADS='1')
 with (folder/'native.log').open('w')as log:
  x=subprocess.run(['node','--v8-pool-size=1',folder/'host.mjs',folder,mode,tide,seed],cwd=source,env=env,stdout=log,stderr=subprocess.STDOUT)
 if x.returncode:
  print('\n'.join(t[:220]for t in (folder/'native.log').read_text().splitlines()[-14:]));raise SystemExit(x.returncode)
 r=read(folder/'samples.json')
 print(folder.name,r['n'],r['course'],round(r['elapsed']/1000,3),flush=True)
if __name__=='__main__':run(*[Path(s).resolve()for s in sys.argv[1:4]],*sys.argv[4:])
