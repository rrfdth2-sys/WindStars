"""Inject comparison witnesses into the short, untimed, disposable safety run."""
import json
def prepare(s,mode,d,root,once):
 assert mode=='shadow'
 s=once(s,'async function idle({mod,land,','async function idle({mod,studio,R,land,')
 s=once(s,'    const perf=measureNative(phys.world)','''    hooks.early=phys.world.colliders.raw.coSetTranslation
    hooks.plug=phys.world.createCollider(R.ColliderDesc.cuboid(.08,.08,.08).setTranslation(500,-190,500))
    phys.world.updateSceneQueries()
    const perf=measureNative(phys.world)''')
 # Run the exact previous planner, not a second copy of the proposed implementation.
 base=root/'studio/forge/p0-playable-guarded.ts'
 s=once(s,'plugins:[trial,observe,','plugins:[proofPlugin,trial,observe,')
 s=once(s,'const staged=', '''const proofPlugin={name:"compare-prior",enforce:"pre",
 resolveId(name){if(name==="virtual:prior-guard")return resolve("studio/forge/prior-shadow.ts")},
 load(id){if(id===resolve("studio/forge/prior-shadow.ts"))return '''+json.dumps(base.read_text())+'''}}
 const staged=''')
 s=once(s,"const trial={name:",'''const probeSrc="src/world/p0-owner53.ts"
 staged[probeSrc]='import {createGuardedForgePlanner as denseGuard} from "virtual:prior-guard";\\n'+staged[probeSrc].replace('  const zones=new Map',`  const dense=denseGuard(w,registry,owned,{enabled:true,geometryEpoch:epoch,domain:solverDomain53,playerPath58:use58?()=>bounded:undefined});
  const shadow=globalThis.__wsIdleProbe.hooks;
  shadow.compare=(frame)=>shadow.comparePlan(planner.planFrame(frame),dense.planFrame(frame));
  shadow.registry=registry;
  const zones=new Map`).replace('    const plan=planner.planFrame({complete:!fault,expected,actors:rows,geometryEpoch:epochByWorld.get(w)});',`
    const frame={complete:!fault,expected,actors:rows,geometryEpoch:epochByWorld.get(w)};
    const plan=shadow.compare(frame);shadow.seen++;shadow.frame={...frame,actors:rows.slice()};`)
 const sub="studio/forge/p0-playable-guarded.ts"
 staged[sub]=staged[sub].replace("if(grid&&bins){","if(grid&&bins){globalThis.__wsIdleProbe.hooks.grid++;")
 const trial={name:''')
 s=once(s,'const observe={',"""hooks.seen=0;hooks.grid=0
hooks.comparePlan=(a,b)=>{assert.deepEqual(a,b);return a}
const observe={""")
 tools=d.parent/'p0-128-four-20261229'
 course=(tools/'course.mjs').read_text()
 fault=(tools/'faults.mjs').read_text()
 test=(d/'safety.mjs').read_text()
 test=once(test,'// BUTTONS',course[course.index(' function button(k)'):course.index(' function walk(')])
 test=once(test,'// TIDE',fault[fault.index(' const low=j(d.m02TideShaft)'):fault.index(" phase='standing'")])
 s=s[:s.index(' marks.push(snapshot(0))')]+test+s[s.rindex('\n}\nawait withHost'):]
 return s
