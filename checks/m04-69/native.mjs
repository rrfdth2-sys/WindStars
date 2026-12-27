// Adapt only disposable Node test drivers. Production code and map are loaded from the staged 69 source.
import assert from "node:assert/strict"
import {readFileSync as read,writeFileSync as write,existsSync,mkdirSync,symlinkSync} from "node:fs"
import {resolve,join,dirname} from "node:path"
import {pathToFileURL} from "node:url"
import {createHash} from "node:crypto"
import {spawnSync} from "node:child_process"
process.umask(0o077)
const [checks,host,stage,donor,rec,out,prior]=process.argv.slice(2).map(x=>resolve(x))
assert(out&&!existsSync(out),"CHECKS57 WORK69 STAGE M04_06 REC NEW_OUTPUT [PRIOR_NATIVE]")
const pin=(p,h)=>{const b=read(p);assert.equal(createHash("sha256").update(b).digest("hex"),h,p);return b.toString()}
const lib=join(checks,"inputs.mjs")
pin(lib,"a2430837ec2f331132e46f5c5d8099816e08228e881c7d255349cad56bbb3262")
const {baseEnv,sub,source,webInventory,json,recovery}=await import(pathToFileURL(lib))
const root=join(stage,"coach"),web=join(host,"web-coach"),run=out+".driver"
assert.equal(source(root).sha256,json(join(stage,"stage.json")).candidate)
assert.equal(source(join(host,"coach")).sha256,"87aa56313129457671257ca308a2fafa9a08ff3c3e49364aa21604533746c82f")
assert.equal(webInventory(web).manifest.sha256,"809381dba46ef1643a5ef86352706da4e96d5b29323122f6156e4eb4979e592a")
recovery(rec)
const profile=JSON.parse(pin(join(host,"recipe.json"),"ddb196216162d709f2f1c582aaf5440b42f73c7e8ad45ac09856a6d355d5d519"))
const m=JSON.parse(pin(join(donor,"checks/m04-ab/manifest.json"),"96bc2452a8efa9ac522ac4b5f9b7ea900fdcba5a081481a4ae87844e8c5be568"))
const manifest=join(donor,"checks/m04-ab/manifest.json")
const recipe=join(donor,"studio/examples/m04-tour/walk-back.json")
pin(recipe,"d3357e6b93107f7aae7daa925acd1a43b0ae338fdd7cb61cbfc4e32164ad06fe")
const put=(k,v)=>{const file=join(run,k);mkdirSync(dirname(file),{recursive:true});write(file,v,{flag:"wx"})}
mkdirSync(run)
symlinkSync(join(root,"node_modules"),join(run,"node_modules"),"dir")
for(const k of ["tools/m04-a/pins.mjs","tools/m04-a/survey.mjs"])put(k,pin(join(root,k),m.modules[k]))
const test=k=>"tests/m04-tour/"+k+".mjs"
const donorTest=(k,h)=>pin(join(donor,test(k)),h)
put(test("journal"),donorTest("journal","6f7d25b69638116ae26cb52a381b26e39084d88c3248346775ecd95f54023de4"))
let h=pin(join(root,"tools/m04-a/native-host.mjs"),m.modules["tools/m04-a/native-host.mjs"])
h=sub(h,"Object.entries(buildEnv)","Object.entries("+JSON.stringify(profile.flags)+")")
h=sub(h,"const base=verify(recovery,atlas),{web,disk,flora}=base;browserAdapter(web);",
   'const base={web:atlas,disk:join(recovery,"field-habitat-v1/districts.json"),flora:join(recovery,"flora.json")},'+
   '{web,disk,flora}=base;browserAdapter(web);')
h=sub(h,'cacheDir:resolve(".m04-a-cache")','envFile:false,cacheDir:resolve(new URL("../../cache",import.meta.url).pathname)')
h=sub(h,'const canvas=new UI(),game=', 'const canvas=Object.assign(new UI(),{parentElement:document.body}),game=')
h=sub(h,'hero,save(){},clearFootInput()', 'hero,save(){},coachLook:()=>0,clearFootInput()')
h=sub(h,'(await mod("cartography/m02-forge-cold-cohort.local")).armColdForge(phys,canvas);',
   '(await mod("world/sealed-cells")).armSealedCells(phys,canvas);\n'+
   '    assert(!canvas.dataset.m02ForgeCold&&canvas.__p0Query56&&canvas.__p0Dock55&&canvas.__p0Guard53);\n'+
   '    const rig=hero.actor.getObjectByName("Liora").skeleton.bones;assert(rig.length===65&&hero.clips.size===28);')
put("tools/m04-a/native-host.mjs",h)
let scene=donorTest("scenario","f98fc59d55c24ece0ae39b97c589bf687eadf4ce1d5495b1b7ddc2d1dc87b87d")
scene=sub(scene,'"checks/m04-ab/manifest.json"',JSON.stringify(manifest))
scene=sub(scene,'{...m.host,...m.modules}',JSON.stringify(source(root).files))
scene=sub(scene,'    const b=(await mod("cartography/m04b-lamina.local"))',`    const w=phys.world,counts=()=>[w.colliders.len(),w.bodies.len()]
    const before=counts()
    const b=(await mod("cartography/m04b-lamina.local"))`)
scene=sub(scene,'    game.warp=()',`    const after=counts()
    console.log("mount",before,after,canvas.__p0SealedRead(),canvas.__p0Guard53())
    assert.deepEqual(before,after)
    assert.equal(before[1],1414)
    assert(before[0]>20000&&before[0]<23000)
    const owners=JSON.parse(canvas.dataset.m02Unified)
    assert(owners.authority==="native-services-only"&&new Set(owners.owners).size===3)
    const audit={before,after,ownerCount:owners.owners.length,authority:owners.authority,bones:65,clips:28,
      total:7784,low:Infinity,high:0,minWorld:Infinity,maxWorld:0,checked:0,solves:0,
      baseSteps:canvas.__p0SealedRead().steps,buffers:2,vehicles:5,lifts:2}
    const stepWorld=w.step
    w.step=function(...args){audit.solves++;return stepWorld.apply(this,args)}
    function inspect(){
      const c=canvas.__p0SealedRead(),guard=canvas.__p0Guard53()
      assert(c.retirement&&c.total===7784&&c.buffers.length===2&&c.buffers.every(Boolean))
      assert(!c.fallback&&!guard.fallbacks,JSON.stringify({tick:ticks,reason:c.fallback,guard:guard.reason}))
      assert(guard.owned===7784&&guard.vehicles===5&&guard.lifts===2&&phys.capsule.isEnabled())
      assert.equal(audit.solves,ticks)
      assert.equal(c.steps-audit.baseSteps,ticks)
      audit.checked++;audit.low=Math.min(audit.low,c.active);audit.high=Math.max(audit.high,c.active)
      audit.minWorld=Math.min(audit.minWorld,w.colliders.len());audit.maxWorld=Math.max(audit.maxWorld,w.colliders.len())
      assert.equal(w.bodies.len(),1414)
    }
    game.warp=()`)
scene=sub(scene,'      ticks++;dist+=delta;', '      ticks++;inspect();dist+=delta;')
scene=sub(scene,'lod,T,mod,land,zone,book,h,d,a,b,m,step,pos,log,timing','lod,T,mod,land,zone,book,h,d,a,b,m,step,pos,log,timing,audit')
put(test("scenario"),scene)
let walk=donorTest("walk-back","5936eb8d52c0f7bc6f70b9975e37f608d83d85b417413e623e660634ee020790")
walk=sub(walk,"canvas.forgeColdReadOnly()","canvas.__p0SealedRead()")
walk=sub(walk,"c.buffersEnabled&&c.retained===52211","c.buffers.every(Boolean)&&c.total===7784&&!c.fallback")
walk=sub(walk,"buffers:c.buffersEnabled,retained:c.retained,active:c.activeForge","buffers:c.buffers,protectedForge:c.total,active:c.active,colliders:phys.world.colliders.len(),bodies:phys.world.bodies.len()")
walk=sub(walk,"    stamps.push(row);record(row)",`    stamps.push(row);record(row)
    assert(!r.yardTransferSaveTarget?.())
    book.data.position=world.locate(p,yaw)
    assert(book.persist())
    const slot=Object.fromEntries([...localStorage.data].filter(([k])=>k.startsWith(copyPrefix)))
    assert.deepEqual(JSON.parse(slot[copyPrefix+SLOT]),book.data)
    write(item.tile+".slot.local.json",slot)
    write(item.tile+".pose.json",row)`)
walk=sub(walk,'  write("result.json",result)',`  assert(!stats.wall&&!stats.air)
  assert.equal(s.audit.solves,timing.steps)
  result.p0={...s.audit,final:canvas.__p0SealedRead(),guard:canvas.__p0Guard53()}
  result.storage={localKeys:[...localStorage.data.keys()],sessionKeys:[...sessionStorage.data.keys()]}
  assert(result.storage.localKeys.every(k=>k.startsWith(copyPrefix)))
  write("result.json",result)`)
put(test("walk-back"),walk)
const result=spawnSync(process.execPath,[join(run,test("walk-back")),rec,web,recipe,out,...(prior?[prior]:[])],{cwd:root,env:baseEnv(),stdio:"inherit"})
assert.equal(result.status,0)
assert.equal(source(root).sha256,json(join(stage,"stage.json")).candidate)
