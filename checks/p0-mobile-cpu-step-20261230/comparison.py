"""Use the release menu host. Only two source modules differ in B. Both arms have identical timing boundaries."""
from candidate import modules,once,here
import json
def prepare(s,root,arm):
 data=modules(root,arm=='B')
 guard='src/world/p0-owner53.ts'
 flag='VITE_WS_PRIVATE_P0_CELL_STREAM'
 assert flag not in s
 if arm=='B':s=once(s,'const flags={','const flags={"'+flag+'":"1",')
 # Capture the operator result after the timing has stopped, without an extra query.
 data[guard]=once(data[guard],'    const plan=planner.planFrame({complete:!fault,expected,actors:rows,geometryEpoch:epochByWorld.get(w)});',
  '''    const frame={complete:!fault,expected,actors:rows,geometryEpoch:epochByWorld.get(w)};
    const cpu0=globalThis.stampCPU(),w0=performance.now();
    const plan=planner.planFrame(frame);
    globalThis.seePlan(globalThis.stampCPU()-cpu0,performance.now()-w0,frame,plan,bounded,registry.cellM);''')
 if arm=='B':
  data[guard]=once(data[guard],'  const planner=createGuardedForgePlanner(','''  if(import.meta.env.VITE_WS_PRIVATE_P0_CELL_STREAM!=="1")throw new Error("missing test flag");
  const planner=createGuardedForgePlanner(''')
 cfg='const staged='+json.dumps(data)+';\nconst observe={name:"two-files",enforce:"pre",transform(code,id){const key=id.split("/coach/").at(-1);if(Object.hasOwn(staged,key))return {code:staged[key],map:null}}};\n'
 s=once(s,'const flags={',cfg+'const flags={')
 s=once(s,'plugins:[{name:"m04-a-read-only-host"','plugins:[observe,{name:"m04-a-read-only-host"')
 s=once(s,'    const beforeArm=phys.world.colliders.len()','    beforeInstall(phys.world)\n    const beforeArm=phys.world.colliders.len()')
 s=once(s,'const run=async',(here/'measure.mjs.in').read_text()+'\nconst run=async')
 s=s[:s.index(' const tick=(n=1)=>{')]+(here/'input.mjs.in').read_text()+'\n'+s[s.index(' const start=runState()'):]
 s=once(s,'   selected.click()\n',"""   recordFrame("menu",()=>selected.click(),true)
   phase="arrival"
""")
 s=once(s,'   tick(32)','   tick(36)')
 s=s[:s.index(' travel("L0","site-5")')]+(here/'route.mjs.in').read_text()
 return s
