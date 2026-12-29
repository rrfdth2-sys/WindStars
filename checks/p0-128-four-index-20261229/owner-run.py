"""Small replays on original 127K Four. Import the P0-128 host utilities from the supplied directory."""
import json,os,sys,subprocess
from pathlib import Path
HERE=Path(__file__).resolve().parent
assert __debug__

def run(old,private,folder,op,verify=False):
 assert op in ('short','probe','fault','probe-fault')
 mode='tide'
 sys.path.insert(0,str(old))
 from build import digest,inventory,manifest,read,sha
 from native import replace
 p=private
 a=p/'Four/coach'
 source=a
 web=p/'webA'
 proof=read(web/'proof.json')
 assert digest(inventory(source))==proof['source'] and manifest(inventory(web/'runner/web'))==proof['manifest']
 assert digest(inventory(a))=='701134f53f37cf41fa780dfdae29f68c993b82c45a9e05a4eceec47e783717ae'
 assert sha((a/'src/world/sealed-cells.ts').read_bytes())=='95dcb6f92f88a86e00f3708e7f5439bb0253c1d11c46de6f819c2f8cb73987c5'
 assert sha((a/'src/world/local-index.ts').read_bytes())=='7b8f2f63b32c0f846f14e6a001a390c2e292717993facc1aefc9d9b6f4088ba4'
 assert sha((a/'node_modules/@dimforge/rapier3d-compat/rapier.cjs.js').read_bytes())=='05a44b80ea34fd1041a0bf9dbcd4b1f39fe75f4512714edc16b29fb2bf55a770'
 tide,seed=p/'input.json',p/'seed.json'
 assert sha(tide.read_bytes())=='490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6'
 assert sha(seed.read_bytes())=='c64ae69d60628d943c991247f6f513e050419756c9abcebb6309933e3f856ed0'
 assert verify or not folder.exists()
 base=p/('nA-'+mode+'6')
 assert read(base/'samples.json')['n']==576
 body=(base/'host.mjs').read_text()
 assert body.endswith((old/'course.mjs').read_text())
 if op.startswith('probe'):
  from owned_calls import memory_only
  names=['src/world/sealed-cells.ts','src/cartography/m02-world-ride.ts','src/cartography/m02-intertie-switch.ts','src/physics.ts','src/cartography/m02-shaft-entry.ts','src/cartography/m02-loaded-lift-device.ts','src/cartography/m02-s43-carrier.ts']
  code={name:(a/name).read_text()for name in names}
  flag=memory_only(code,replace)
  for name,text in code.items():
   code[name]=text.replace('import.meta.env.'+flag+'==="1"','true')
  plugin='const altered='+json.dumps(code)+';\nconst dispatchIndex={name:"preflight-index",enforce:"pre",transform(s,id){const k=id.split("/coach/").at(-1);return Object.hasOwn(altered,k)?{code:altered[k],map:null}:null}};\n'
  body=replace(body,'function measureNative(w){',plugin+'function measureNative(w){')
  body=replace(body,'plugins:[{name:"m04-a-read-only-host"','plugins:[dispatchIndex,{name:"m04-a-read-only-host"')
 body=replace(body,' const result={which,marks,actions',' const result={which,marks,actions,fore:canvas.__p0Preflight128?.(),sealed:h()')
 if op in ('fault','probe-fault'):
  body=replace(body,'phys=new Physics();','phys=new Physics();const early=phys.world.colliders.raw.coSetTranslation;')
  body=replace(body,'const perf=measureNative(phys.world)',(HERE/'fault-add.mjs').read_text())
  body=replace(body,'    ;(await mod("world/sealed-cells")).armSealedCells(phys,canvas)','''    const coldBefore=new Set(membership.filter(c=>c.isEnabled()))
    ;(await mod("world/sealed-cells")).armSealedCells(phys,canvas)
    const coldRoster=membership.filter(c=>coldBefore.has(c)&&!c.isEnabled())
    assert.equal(coldRoster.length,7784-106)''')
  body=replace(body,'{...context,membership,','{...context,early,plug,ties,coldRoster,membership,')
  body=replace(body,'async({mod,membership,','async({mod,R,early,plug,ties,coldRoster,membership,')
  f=(old/'faults.mjs').read_text()
  f=replace(f,'const initial=h().fullIndexes','const initial=perf.ni')
  f=replace(f,'const when=h().fullIndexes,live','const during=canvas.__p0Preflight128?.().limited??false;const when=perf.ni,live')
  f=replace(f,'proof={direct','proof={during,direct')
  f=replace(f,'buildsAtRead:h().fullIndexes-when','buildsAtRead:perf.ni-when')
  f=replace(f,'assert.equal(initial,h().fullIndexes)','assert.equal(initial,perf.ni)')
  f=replace(f," phase='standing';",(HERE/'owned-negative.mjs').read_text()+"\n phase='standing';")
  f=replace(f,"{kind:'DIAGNOSTIC ONLY'","{kind:'DIAGNOSTIC ONLY',series,outside,owner:owner(),hidden:hidden.length,actualUpdates:perf.ni")
  body=body[:body.index(" if(which==='walk'||which==='probe')")]+f+body[body.rindex('\n}\nawait withHost'):]
 if op in ('short','probe'):
  body=replace(body,"phase='approach';advance(240);","phase='approach';advance(48);")
  body=body[:body.index("   phase='west'")]+" }\n"+body[body.index(" const result={which,marks,actions"):]
 if verify:
  assert (folder/'host.mjs').read_bytes()==body.encode()
  return sha(body.encode())
 folder.mkdir()
 (folder/'node_modules').symlink_to(source/'node_modules')
 (folder/'host.mjs').write_text(body)
 env=dict(HOME=str(folder),PATH=os.environ['PATH'],LANG='C.UTF-8',NODE_ENV='production',GOMAXPROCS='1',UV_THREADPOOL_SIZE='1',RAYON_NUM_THREADS='1',OMP_NUM_THREADS='1',OPENBLAS_NUM_THREADS='1')
 with (folder/'native.log').open('w')as log:
  x=subprocess.run(['node','--v8-pool-size=1',folder/'host.mjs',folder,mode,tide,seed],cwd=source,env=env,stdout=log,stderr=subprocess.STDOUT)
 assert digest(inventory(a))==proof['source']
 if x.returncode:
  print('\n'.join(t[:220]for t in (folder/'native.log').read_text().splitlines()[-14:]));raise SystemExit(x.returncode)
 if op.endswith('fault'):
  q=read(folder/'negative.json');print(folder.name,q['solves'],q['proof'],q['owner'],flush=True);return
 r=read(folder/'samples.json')
 print(folder.name,r['n'],r['course'],round(r['elapsed']/1000,3),flush=True)
if __name__=='__main__':run(*[Path(s).resolve()for s in sys.argv[1:4]],*sys.argv[4:])
