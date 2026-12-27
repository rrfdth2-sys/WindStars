"""Generate an input-only ride check using 55's original host, steering, and skinned-vertex audit."""
import sys
from pathlib import Path
from hashlib import sha256
if not __debug__:raise SystemExit("assertions required")
folder,drivers=map(Path,sys.argv[1:3])
mode=sys.argv[3]
assert mode in ['cue','legacy']
base=(folder/'drive.mjs').read_text()
assert sha256(base.encode()).hexdigest()=='92e3a8198b53dc229ee6b58b6226cf382c25cde0307881fff149db9f36641c69'
survey=(drivers/'survey.mjs').read_text()
assert sha256(survey.encode()).hexdigest()=='71e46678d2b1e9ca4f80077a76657415d9d7390950eebc54f2af9e5f640cd100'
def sub(a,b):
    global base
    assert base.count(a)==1,a
    base=base.replace(a,b)
sub("import assert", "import {disk} from './disk.mjs'\nimport assert")
sub(" log('station')",survey[survey.index(' const test='):survey.index(" log('station')")]+" log('station')")
sub('assert(stats.ticks<5200)','assert(stats.ticks<7500)')
if mode=='cue':
    sub('for(let i=0;projected()<target;i++){assert(i<1500);step()}',"""if(label==='north'){
     let slow=false
     while(!snap().notice.includes('建议制动')){
       assert(q()[0][1]<79.5,'missing visible brake cue')
       step()
       if(!slow&&snap().notice.includes('前方试停')){log('slow-notice');slow=true}
     }
     assert(slow)
     log('brake-cue')
     step(12)
     key('KeyW',false)
     step(6)
     log('coast-before-brake')
   }else for(let i=0;projected()<target;i++){assert(i<1500);step()}""")
    sub("   key('KeyW',false)\n   const brake", "   if(label!=='north')key('KeyW',false)\n   const brake")
    sub("assert.equal(s,81.00395234690369)","assert(s>78.32&&s<80.76&&snap().notice.includes('点下车检查'))")
    sub(" const dir=f.right.clone().negate()"," const dir=f.f.clone().sub(f.right).setY(0).normalize()")
sub("!inPatch(80.759999)","!inPatch(78.319999)")
sub(" const from=new V(1,0,-1)", """ const probe=test(3.15,-1,.02,true),shoulder=test(2.02,-1,0)
 assert(probe.carFree&&!probe.goal.reason&&probe.center==='1,-3'&&probe.goal.id===probe.center)
 assert(probe.exit.motion&&probe.board.motion&&probe.corridors[2].n===16)
 assert.equal(shoulder.goal.reason,'owner')
 put('landing.local.json',JSON.stringify({probe,shoulder}))
 const from=new V(1,0,-1)""")
sub('assert(landing.distanceTo(new V(36.342713891,3.510489304,-66.67440593))<.0001)','assert(landing.distanceTo(probe.goal.foot)<.00001)')
sub('for(let i=0;q()[0][1]>80.54;i++){assert(i<155);step()}',"for(let i=0;q()[0][1]>78.25;i++){assert(i<300);step()}")
sub('assert(q()[0][1]<80.76)','assert(q()[0][1]<78.32)')
sub(" log('refuse-adjacent')",""" const adjacent=test(3.15,-1,.02,true)
 log('refuse-adjacent',{center:adjacent.center,footChunk:adjacent.goal.id,reason:adjacent.goal.reason})""")
sub("return {status:'NATIVE_COMPLETED',steps:","return {status:'NATIVE_COMPLETED',probe,shoulder,adjacent,steps:")
# Third pass. Same control flow through the exact 55 stop. Then two short reverse runs.
if mode=='legacy':
    port=Path(__file__).resolve().parent/'planner.mjs'
    with (drivers/'planner.mjs').open('x') as fp:fp.write(port.read_text())
    sub("import {disk}","import {checks} from './planner.mjs'\nimport {disk}")
    sub(" const from=new V(1,0,-1)", """ const planner=[],extra=[],planModule=await mod('cartography/m02-dry-step')
 const diagnose=(point)=>{
    try{
       const result=checks({R,T,w,phys,game,world,scene,frame,s:point.s,p,probe:point,planModule,snap})
       planner.push(result);console.log('independent planner cases',point.s,result.tests.length)
    }catch(error){
       console.log('planner check failed',error.stack)
       planner.push({s:point.s,error:String(error)})
    }
 }
 diagnose(probe)
 const from=new V(1,0,-1)""")
    sub(" const lastFoot=JSON.stringify(save())"," let lastFoot=JSON.stringify(save())")
    sub(" step(6)\n key('KeyS')", """ step(6)
 const backTo=(name,powered,lower,upper)=>{
   key('KeyS')
   if(name==='near56'){
     step(8);assert.equal(q()[0][1],s);log('reverse-dwell')
   }
   let reverseCue=false
   for(let j=0;j<powered;j++){
     step()
     if(!reverseCue&&snap().notice.includes('建议制动')){log('reverse-cue-'+name);reverseCue=true}
   }
   key('KeyS',false)
   assert(q()[0][2]<0)
   log('braking-'+name)
   panel().children.find(b=>b.dataset?.m02==='brake').click();park()
   const stop=q()[0][1],baseRev=+d.m02RideRevision
   log('parked-'+name)
   assert(stop>lower&&stop<upper&&snap().notice.includes('点下车检查'))
   const point=test(3.15,-1,.02,true),near=test(2.02,-1,0)
   assert(point.carFree&&!point.goal.reason&&point.corridors[2].n===16&&near.goal.reason==='owner')
   diagnose(point)
   const rows=[],observe=()=>{
     const prev=p.clone()
     tick()
     assert(p.distanceTo(prev)<.13)
     const row=[stats.ticks,q()[0][1],q()[0][2],d.m02RidePhase,+d.m02RideRevision,+r.busy(),+phys.capsule.isEnabled(),+phys.grounded,...p.toArray()]
     rows.push(row);assert(row[1]===stop&&row[2]===0&&!d.m02Blocker&&!d.m02Station&&!game.air)
     assert.deepEqual(q().slice(1),others)
   }
   button('exit').click()
   for(let j=1;j<=62;j++){observe();assert(+d.m02RideRevision===baseRev+1&&r.busy()===(j<62))}
   const landing=p.clone()
   log('exit-'+name)
   assert(!r.busy()&&phys.grounded&&landing.distanceTo(point.goal.foot)<.00001)
   for(let j=0;j<14;j++){observe();assert(!r.busy()&&phys.grounded)}
   const back=p.clone()
   assert(d.m02CanBoard==='true'&&p.distanceTo(landing)<.18)
   log('ready-'+name)
   lastFoot=JSON.stringify(save())
   assert(game.localUse())
   for(let j=1;j<=62;j++){observe();assert(+d.m02RideRevision===baseRev+2&&r.busy()&&r.mounted()===(j===62))}
   assert(JSON.stringify(save())===lastFoot)
   log('board-'+name)
   extra.push({name,probe:point,near:near.goal.reason,baseRev,landing:landing.toArray(),back:back.toArray(),rows})
   step(6)
 }
 backTo('near56',29,80.86,80.90)
 backTo('lower',142,78.32,78.70)
 key('KeyS')""")
    sub('q()[0][1]>78.25','q()[0][1]>77.95')
    sub("reason:adjacent.goal.reason","footReason:adjacent.goal.reason")
    sub("probe,shoulder,adjacent,steps:", "planner,extra,probe,shoulder,adjacent,steps:")
with (drivers/(mode+'.mjs')).open('x') as dest:dest.write(base)
