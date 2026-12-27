// Read a completed milestone prefix, without replacing an unobserved leg with donor values.
import assert from "node:assert/strict"
import {readFileSync as read,writeFileSync as write,existsSync} from "node:fs"
import {createHash} from "node:crypto"
const [base,out]=process.argv.slice(2)
assert(out,"PRIVATE_TRAIN_RESULT NEW_RECEIPT")
const hash=b=>createHash("sha256").update(b).digest("hex")
const bytes=read(base+".live.json")
const {short,stats,samples}=JSON.parse(bytes)
const h="m02.tide-ledge.b",n="m02.silver-ridge.b"
const expected=["platform-"+h,"board-"+h,"signal","lock-west","lower-deck","ready-high","motion-high","dock-high","clear-high","braked",
 "north-stop","exit-"+n,"foot-"+n,"platform-"+n,"board-"+n,"upper-deck","ready-low","motion-low","dock-low","reverse-signal",
 "lock-main","original-stop","exit-"+h,"foot-"+h]
assert.deepEqual(samples.map(e=>e.event),expected.slice(0,samples.length))
assert(short.id==="m02.ridge-tide.loaded"&&short.closedPort==="m02.ridge-link.run.end"&&!short.oldTideWestInService&&short.noPublicRouting)
assert(samples.length>=10)
const eq=(a,b)=>Math.abs(a-b)<.0001
const events=[]
for(const [i,e] of samples.entries()){
 assert(e.tick>(samples[i-1]?.tick??0)&&e.health===100)
 assert(e.standing&&e.capsule===(e.phase==="walk"))
 assert(e.phase==="walk"||e.vehicle===short.id)
 if(e.phase==="ride")assert(e.deck?.rider&&e.deck.phase!=="fault"&&e.deck.movingWithPin===0)
 if(e.event.startsWith("lock-")){
   const side=e.event.slice(5)
   assert(e.sw.real.proved&&!e.sw.real.moving&&e.sw.real.locked===side&&e.sw.selected===side&&
       (side==="main"||e.sw.authorized)&&!e.sw.denied)
 }
 if(e.event.startsWith("motion-")){
   assert(eq(short.deck,e.sM)&&e.speed===0&&e.deck.phase==="transfer"&&!e.deck.permit)
   assert([...e.deck.gate,...e.deck.pins].every(v=>!v))
 }
 if(e.event.startsWith("dock-")){
   const high=e.event.endsWith("-high"),dir=high?1:0
   assert(e.side===(high?"high":"low")&&e.deck.phase==="dock"&&e.deck.permit&&e.deck.deckFit)
   assert(e.deck.pins[dir]&&e.deck.gate[dir]&&e.deck.align[dir]&&e.deck.movingSteps>=3000)
   assert(eq(e.deck.y,high?short.rise:0)&&eq(e.sM,short.deck)&&e.speed===0)
 }
 if(e.event==="reverse-signal")assert(e.rev.observations===1&&eq(e.rev.s,short.reverseSignal)&&e.rev.brake==="brake"&&e.rev.v===0)
 if(e.event==="north-stop")assert(e.at===n&&e.speed===0)
 if(e.event==="board-"+n)assert(e.car===samples[10].car&&e.at===n&&e.revision===3&&e.observer==="returned")
 if(e.event==="foot-"+h)assert(e.car===samples[0].car&&e.at===h&&e.speed===0&&e.revision===4)
 const {proof,sw,deck,rev,...q}=e
 events.push({...q,brake:deck?.brake,
  ...(/^(motion|dock|ready)-/.test(e.event)?{deck}:{}),...(e.event.startsWith("lock-")?{sw}:{}),
  ...(e.event==="reverse-signal"?{rev}:{}),...((i===0||i===samples.length-1||e.event.startsWith("dock-"))?{proof}:{})})
}
assert(samples[0].at===h&&eq(samples[0].sM,short.home)&&samples[1].revision===1)
assert(eq(samples[2].sM,short.signal)&&samples[2].speed===0)
assert(samples[8].speed>0&&samples[9].speed===0&&!samples[9].at&&samples[9].phase==="ride"&&samples[9].deck.brake==="brake")
assert(stats.up>=3000&&stats.pausedS===stats.up+stats.down&&!stats.openMotion&&!stats.pinMotion&&!stats.missingRider)
assert(stats.maxStep<.42&&stats.offPlatformBrake===1)
const result={status:"PARTIAL",last:events.at(-1).event,next:expected[events.length]??"rail receipt",short,stats,
 rawSHA256:hash(bytes),events}
if(existsSync(base+".rail.json")){
 const feed=read(base+".rail.json")
 const {ready,events:rawEvents,ramp,railEnd,railTiming,cues,journal,p0}=JSON.parse(feed)
 assert.equal(expected.length,samples.length)
 assert.deepEqual(rawEvents.map(e=>e.event),expected)
 for(const [i,e] of rawEvents.entries())for(const [k,v] of Object.entries(e))assert.deepEqual(samples[i][k],v)
 assert(stats.down>=3000&&stats.minimum<0&&stats.maximum>0)
 assert(ramp.status==="PASS"&&ramp.invalid===0&&ramp.sameCar&&ramp.canBoard&&ramp.phase==="back"&&ramp.points.length===21)
 assert(ramp.edgePauses.length===4&&ramp.edgePauses.every(q=>q.ticks===30&&q.groundedAndClear===30))
 assert(railEnd.ground&&railEnd.min===100&&railEnd.station===h&&railEnd.ride==="walk"&&journal.leg==="return")
 assert.equal(railEnd.tick,p0.checked);assert.equal(railEnd.tick,p0.solves)
 assert.equal(p0.walking+p0.riding,p0.solves)
 assert.deepEqual(p0.before,p0.after);assert.deepEqual(p0.final.buffers,[true,true])
 assert(p0.guard.owned===7784&&p0.guard.vehicles===5&&p0.guard.lifts===2)
 Object.assign(result,{status:"PASS",next:null,railSHA256:hash(feed),ready,ramp,railEnd,railTiming,cues,journal,p0})
}
write(out,JSON.stringify(result,null,2)+"\n",{flag:"wx"})
console.log(result.status,result.last,result.next,stats)

