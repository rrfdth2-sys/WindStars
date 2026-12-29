"""Generate a private, in-memory instrumented native diagnostic. No source or save writes."""
from pathlib import Path
import sys,os,subprocess,json,hashlib
assert __debug__
here=Path(__file__).resolve().parent
def run(tools,p,out,arm,verify=False):
 assert arm in ("A","B","fault")
 sys.path.insert(0,str(tools))
 from build import read,inventory,manifest,digest,sha,FOUR,MANIFEST
 from native import replace
 root=p/'Four/coach'
 proof=read(p/'webA/proof.json')
 assert digest(inventory(root))==proof['source']==FOUR and not proof['sourceDelta']
 assert manifest(inventory(p/'webA/runner/web'))==proof['manifest']==MANIFEST
 original=(p/'nA-walk6/host.mjs').read_text()
 assert original.endswith((tools/'course.mjs').read_text())
 host=original[:-len((tools/'course.mjs').read_text())]
 assert 'const flags='+json.dumps(read(p/'webA/observed.json')['effective'])+';' in host
 assert sha((root/'src/main.ts').read_bytes())=='95f0230173cc990f558b3af24f7fdd143d7f13860d090be018577afee9b47d89'
 assert sha((p/'inputs/field-habitat-v1/districts.json').read_bytes())=='5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4'
 assert sha((p/'inputs/flora.json').read_bytes())=='6dfcb5e33583a30bc7e730e3010c4a9a2188f3e94e620caf76ce272f26685b5c'
 host=replace(host,'plugins:[{name:"m04-a-read-only-host"','plugins:[observe,{name:"m04-a-read-only-host"')
 host=replace(host,'(await mod("art")).monuments(scene);','const landmarks=(await mod("art")).monuments(scene);')
 host=replace(host,'return await run({...context,membership','return await run({...context,landmarks,membership')
 host=replace(host,'if(tour&&seed)await seed(localStorage,saveModule);','assert(!seed&&tour&&localStorage.length===0&&sessionStorage.length===0);')
 host=replace(host,'const zone=(await mod("valley"))','assert(!book.data.position);const zone=(await mod("valley"))')
 # Type erasure only. Use the original input, fixed step and collection code in main.ts.
 text=(root/'src/main.ts').read_text()
 stars=text[text.index('  const points: (number[] | null)'):text.index('  const ambientDrift =')]
 stars=replace(stars,': (number[] | null)[]','').replace('pt![','pt[').replace('= pt!,','= pt,')
 tick=text[text.index('  const key = (s: string)'):text.index('  const shaftLayer=')]
 tick=replace(replace(tick,'(s: string)','(s)'),'simulate(dt: number)','simulate(dt)')
 body=host+(here/'observe.mjs').read_text()+(here/'spawn.mjs').read_text()
 body=replace(replace(body,'// ORIGINAL_POINTS',stars),'// ORIGINAL_FIXED',tick)
 if arm!='A':
  changed={}
  for mod,a,b in json.loads((here/'trial.json').read_text()):
   name='src/cartography/'+mod+'.ts'
   changed[name]=replace(changed.get(name,(root/name).read_text()),a,b)
  plug='const staged='+json.dumps(changed)+';\n'
  plug+='const trial={name:"idle-desk",enforce:"pre",transform(code,id){const path=id.split("/coach/").at(-1);if(Object.hasOwn(staged,path))return {code:staged[path],map:null}}};\n'
  body=replace(body,'plugins:[observe,','plugins:[trial,observe,')
  body=replace(body,'const flags={','const flags={"VITE_WS_PRIVATE_P0_IDLE_YARD_128":"1",')
  body=replace(body,'const ts=require(',plug+'const ts=require(')
  body=replace(body," const spec=trace[name]??{},pair=inject[name]"," if(name==='m02-transfer-desk')source=source.replace('if(rest){','if(rest){globalThis.__wsIdleProbe.hit(\"closed\");')\n const spec=trace[name]??{},pair=inject[name]")
 if arm=='fault':
  body=replace(body,'    const perf=measureNative(phys.world)','    hooks.plug=phys.world.createCollider(R.ColliderDesc.cuboid(.14,.22,.12).setTranslation(703,110,700))\n    const perf=measureNative(phys.world)')
  body=replace(body,'globalThis.__wsIdleProbe.hooks.yard.push(', 'globalThis.__wsIdleProbe.hooks.inspect={site,rig,desk,button,safeFloor};globalThis.__wsIdleProbe.hooks.yard.push(')
  body=body[:body.index(' marks.push(snapshot(0))')]+(here/'fault.mjs').read_text()+body[body.rindex('\n}\nawait withHost'):]
 if verify:
  assert (out/'host.mjs').read_bytes()==body.encode()
  print('host verified')
  return
 out.mkdir()
 (out/'node_modules').symlink_to(root/'node_modules')
 (out/'host.mjs').write_text(body)
 env=dict(HOME=str(out),PATH=os.environ['PATH'],LANG='C.UTF-8',NODE_ENV='production',GOMAXPROCS='1',UV_THREADPOOL_SIZE='1',RAYON_NUM_THREADS='1',OMP_NUM_THREADS='1',OPENBLAS_NUM_THREADS='1')
 with (out/'native.log').open('w')as log:
  proc=subprocess.run(['node','--v8-pool-size=1',out/'host.mjs',out],cwd=root,env=env,stdout=log,stderr=subprocess.STDOUT,timeout=105)
 assert digest(inventory(root))==FOUR
 print('\n'.join(row[:210] for row in (out/'native.log').read_text().splitlines()[-16:]))
 assert proc.returncode==0
if __name__=='__main__':run(*[Path(s).resolve() for s in sys.argv[1:4]],sys.argv[4],verify=sys.argv[5:]==['verify'])
