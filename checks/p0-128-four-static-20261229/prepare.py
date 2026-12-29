"""Always start at the original Four modules. Only the disposable Vite graph changes."""
import json,hashlib
def prepare(s,mode,d,root,once,L,F):
 assert mode in ('A','B','baseline','probe','off')
 if mode in ('B','probe','off'):
  files={}
  expected={"src/cartography/m02-return-unified-closed.ts":"308217a8ac2857623f5c7e6caf79caa2aac6cdd8d5c11a16ca046f5706832df8","src/world/solver-regions.ts":"9ce5fc0ae30b6f565b2e2e32fcc190301419c47f73e2b0d8b185627d0653b376","src/world/sealed-cells.ts":"95dcb6f92f88a86e00f3708e7f5439bb0253c1d11c46de6f819c2f8cb73987c5"}
  for name,a,b in json.loads((d/'changes.json').read_bytes()):
   raw=(root/name).read_bytes()
   assert expected[name]==hashlib.sha256(raw).hexdigest()
   files[name]=once(files.get(name,raw.decode()),a,b)
  assert set(files)==set(expected)
  script='const staged='+json.dumps(files)+';\n'
  script+='const trial={name:"static",enforce:"pre",transform(code,id){const path=id.split("/coach/").at(-1);if(Object.hasOwn(staged,path))return {code:staged[path],map:null}}};\n'
  s=once(s,'plugins:[observe,','plugins:[trial,observe,')
  s=once(s,'const ts=require(',script+'const ts=require(')
  if mode!='off':s=once(s,'const flags={','const flags={"VITE_WS_PRIVATE_P0_STATIC_128":"1",')
 if mode in ('probe','baseline'):
  s=once(s,'async function idle({mod,land,','async function idle({mod,R,hero,land,')
  s=once(s,'    const perf=measureNative(phys.world)','''    hooks.plug=phys.world.createCollider(R.ColliderDesc.cuboid(.09,.09,.09).setTranslation(512,-201,511))
    phys.world.updateSceneQueries()
    const perf=measureNative(phys.world)''')
  s=once(s,"const observe={",'''const survey={name:"diagnostic",enforce:"pre",transform(code,id){
 if(!id.endsWith('/cartography/m02-return-unified-closed.ts'))return
 const marker=' return {sha:p.sha,metres:p.metres,physicalObjects:'
 assert.equal(code.split(marker).length,2)
 return {code:code.replace(marker,' globalThis.__wsIdleProbe.hooks.line={objects,routeTrack,closed,measured,watchReturning,witnessReturningWheels};'+marker),map:null}
}}
const observe={''')
  s=once(s,'observe,{name:"m04-a-read-only-host"','survey,observe,{name:"m04-a-read-only-host"')
  course=(L/'course.mjs').read_text()
  test=once((d/'safety.mjs').read_text(),'// BUTTONS',course[course.index(' function button(k)'):course.index(' function walk(')])
  s=s[:s.index(' marks.push(snapshot(0))')]+' const checking='+str(mode=='probe').lower()+'\n'+test+s[s.rindex('\n}\nawait withHost'):]
 else:
  s=once(s,'i<=120;i++){','i<=96;i++){\n  if(i===25)keys.add("KeyW");if(i===85)keys.clear()')
  s=once(s,'if(i===48||i===120)','if(i===24||i===96)')
  s=once(s,'thread,stages:result,masked','thread,stages:result,sleep:regions().stationary??null,masked')
  s=once(s,' const elapsed=clock()-start',''' const elapsed=clock()-start
 assert(states.at(-1).ground&&Math.floor(p.z/16)===6)
 console.log('static',JSON.stringify(regions().stationary??null),states.at(-1).ground)
 ''')
 return s
