// Stock Node, offline. No profile, assets or Web runtime required for this audit.
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const raw=file=>readFileSync(new URL(file,import.meta.url),'utf8')
const json=file=>JSON.parse(raw(file))
const digest=file=>createHash('sha256').update(raw(file)).digest('hex')
const near=(a,b,tol=2e-8)=>assert(Math.abs(a-b)<tol,[a,b,tol].join(' '))
const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))
const xyz=q=>[q.x,q.y,q.z]
const src=json('input.json'),ref=json('../m02-55-69/build.json'),c=json('calibration.json')
const old=json('../m02-55-69/arc.json')
assert.equal(src.commit,'c1a00c286ccb5b17ad94a1e1732b1428e200009b')
assert.equal(src.candidate55.tree,ref.on.source)
assert.equal(src.candidate55.web,ref.on.web)
assert.equal(src.candidate55.launcher,ref.on.launcher)
assert(src.candidate55.flags===36&&src.candidate55.dryGround&&src.candidate55.count===850)
assert.deepEqual(src.reference53,src.switchOff)
assert(src.reference53.web===ref.off.web&&src.reference53.tree===ref.off.source&&!src.switchOff.dryGround)
assert(src.approach.steps===4128&&src.approach.solves===4128&&src.approach.ground&&src.approach.canBoard)
assert.equal(digest('../m02-55-69/m02-dry-step.ts'),ref.on.changedSource['src/cartography/m02-dry-step.ts'])
assert(old.edge==='m02.north-ring.feeder.4'&&old.rims.length===2)
function common(w){
  assert(w.web===src.candidate55.web&&w.launcher===src.candidate55.launcher&&w.fresh)
  assert(w.entry==='https://appassets.androidplatform.net/index.html'&&w.walk===src.approach.trace)
  const e=w.environment
  assert(e.offline&&e.viewport.join('x')==='844x390'&&e.coarse&&e.dpr===1&&e.authority==='native-services-only')
  assert(e.noPublic&&e.closed==='m02.ridge-link.run.end'&&!e.routable&&e.sliderCount===1)
  assert(e.rig===65&&e.clips===28&&e.query&&w.assets===88&&!w.errors.length)
  assert(w.cold.flow&&w.cold.adaptive&&w.cold.weather===0&&w.restoreError<.001)
  assert(w.before.preserved===6&&w.before.candidateKeys===2)
  assert(w.closedLog.status==='PASS'&&w.closedLog.crc32cChecked>0&&w.closedLog.originals===6)
  assert(w.closedLog.candidateKeys===2&&!w.closedLog.deletions&&!w.closedLog.legacyOverwrites)
  assert.deepEqual(w.closedLog.unchanged,w.before.hashes)
  assert(w.summary.fixed===w.summary.solves&&w.summary.continuous&&w.summary.healthy&&w.summary.bothBuffers)
  assert(w.inputs.every(x=>x[3]&&!['auto','ws-full-perf-run'].includes(x[2])))
  const downs=w.inputs.filter(x=>x[1]==='pointerdown')
  assert(downs.every(x=>x[4]==='touch'))
  assert.deepEqual(downs.map(x=>x[2]),w.summary.trustedTouches)
  assert.deepEqual(w.summary.trustedTouches.slice(0,4),['board','forward','brake','speed'])
}
common(c)
assert(c.status==='HOLD'&&c.stops.length===7&&!c.inputs.some(x=>x[2]==='exit'))
for(const [trial,cut,s,v,up,brake,end,rest] of c.stops){
  assert(rest<80.76||rest>81.04)
  assert(cut<=up&&up<brake&&brake<end&&Math.sign(v)===Math.sign(rest-s))
  assert(c.inputs.some(t=>t[0]===up&&t[1]==='pointerup'&&t[2]===(v>0?'forward':'back')))
  assert(c.inputs.some(t=>t[0]===brake&&t[1]==='click'&&t[2]==='brake'))
}
// Fit the two observed transfer endpoints to the original 55 fixed-step profile.
// No frame is treated as a substitute for six independent position measurements.
function trajectory(rows,events,action,start,serial){
  const outgoing=action==='exit',held=events['back-in-seat'],s=held.train[1],seat=held.actor
  const interval=rows.filter(q=>q.step>start&&q.step<start+62)
  assert(interval.length>=9&&interval.every(q=>q.phase===action&&q.revision===serial&&q.busy&&!q.capsule))
  const after=rows.find(q=>q.step>=start+62)
  assert(after&&after.step-start<68&&after.phase===(outgoing?'walk':'ride'))
  const foot=xyz(outgoing?interval.at(-1):interval[0])
  const fraction=i=>Math.max(0,Math.min(1,(i-16)/36))
  function at(n){
    const t=fraction(outgoing?n:62-n)
    return seat.map((v,i)=>v+(foot[i]-v)*t+(i===1?1.6*t*(1-t):0))
  }
  const err=Math.max(...interval.map(q=>distance(xyz(q),at(q.step-start))))
  assert(err<2e-7)
  const direction=old.rail.map((v,i)=>i===1?0:(v-old.seat[i])/.18)
  near(Math.hypot(...direction),1)
  const offset=(v,i)=>v+direction[i]*(s-old.s)
  near(distance(seat,old.seat.map(offset)),0)
  const rail=old.rail.map(offset)
  const rims=old.rims.map(a=>[...a.slice(0,3).map(offset),...a.slice(3)])
  const gap=(a,b,rim)=>{
    const dx=(rim[0]-rail[0])/.58,dz=(rim[2]-rail[2])/.58
    near(Math.hypot(dx,dz),1)
    const clearance=t=>{
      const [x,y,z]=a.map((v,i)=>v+t*(b[i]-v)-rim[i])
      return Math.hypot(Math.max(0,Math.abs(x*dz-z*dx)-rim[3]/2),
        Math.max(0,Math.abs(x*dx+z*dz)-rim[5]/2),
        Math.max(0,Math.abs(y+.897)-.545-rim[4]/2))-.287
    }
    let lo=0,hi=1
    for(let j=0;j<72;j++){
       const u=(2*lo+hi)/3,v=(lo+2*hi)/3
       if(clearance(u)<clearance(v))hi=v;else lo=u
    }
    return Math.min(clearance(lo),clearance(0),clearance(1))
  }
  let minimum=Infinity
  for(let i=1;i<=62;i++)for(const rim of rims)minimum=Math.min(minimum,gap(at(i-1),at(i),rim))
  assert(minimum>=.010)
  return {action,click:start,lastTransitionSample:interval.at(-1).step,firstCompletedSample:after.step,
    samples:interval.length,maxResidualM:err,profileMinRimGapMM:1000*minimum,foot}
}
export function audit(load=raw,log=console.log){
 const file='touch.json',w=JSON.parse(load(file))
 common(w)
 assert.equal(w.status,'PASS')
 assert.deepEqual(w.before,c.before)
 for(const field of ['atStop','atLanding','atExploration','atReturn','atReboard','atRejection','after'])assert.deepEqual(w[field],w.before)
 assert.deepEqual(w.cold,w.finalSettings)
 assert.equal(w.groundSave.layer,'L0')
 assert.equal(w.groundSave.region,'windstars.base.site.mirror')
 const rows=[]
 for(const [name,pin] of Object.entries(w.frames)){
    const table=load(name)
    assert.equal(createHash('sha256').update(table).digest('hex'),pin)
    const [header,...data]=table.trim().split('\n').map(s=>s.split('\t'))
    for(const fields of data){
      assert.equal(fields.length,header.length)
      rows.push(Object.fromEntries(header.map((k,i)=>[k,['command','arm','phase'].includes(k)?fields[i]:Number(fields[i])])))
    }
 }
 const m=w.summary
 assert(rows.length===m.count&&rows[0].serial===m.first&&rows.at(-1).serial===m.last)
 const states={}
 let fixed=0,solves=0,peak=0,maxSeat=0
 for(let i=0;i<rows.length;i++){
   const q=rows[i],p=rows[i-1]
   if(i){
    assert(q.serial===p.serial+1&&q.step===p.step+q.fixed)
    assert(Math.abs(q.s-p.s)<=q.fixed*3.1/60+1e-7)
   }
   assert(q.guard===q.step+1&&q.fixed===q.steps&&q.fixed===q.solves)
   assert(q.owned===7784&&q.vehicles===5&&q.lifts===2&&q.bothBuffers&&q.pins&&q.otherStill)
   assert(!q.fallback&&!q.lost&&!q.blocker&&q.hp===100)
   if(q.phase==='walk')assert(!q.busy&&q.foot&&q.capsule)
   else assert(q.busy&&!q.capsule&&q.carActive)
   if(q.phase==='ride'){
     assert([1,3].includes(q.revision)&&q.seatError<.00004)
     maxSeat=Math.max(maxSeat,q.seatError)
   }
   peak=Math.max(peak,Math.abs(q.v))
   states[q.phase]=(states[q.phase]??0)+1;fixed+=q.fixed;solves+=q.solves
 }
 assert.deepEqual(states,m.phase)
 assert(fixed===solves&&fixed===m.fixed&&solves===m.solves)
 near(maxSeat,m.peakSeatError);near(peak,m.peakSpeed)
 const events=Object.fromEntries(w.events.map(q=>[q.name,q]))
 for(const q of w.events){
   const r=rows.find(x=>x.serial===q.serial)
   assert(r&&r.step===q.step&&r.phase===q.phase&&r.revision===q.revision)
   near(r.s,q.train[1]);near(r.v,q.train[2]);near(distance(xyz(r),q.actor),0)
 }
 const e=events,home=e.platform,seat=e.seated,ground=e.ground,far=e['explore-rest'],back=e.returned
 const drive=e['drive-again'],refused=e['adjacent-refused'],again=e['back-in-seat']
 assert(home.station===src.approach.station&&home.board&&home.foot&&home.collider&&!home.busy)
 assert(seat.phase==='ride'&&seat.revision===1&&seat.train[1]===3.6&&seat.value===3.1)
 assert(e['north-approach'].train[2]>1&&e.staged.command==='PARK'&&e.staged.train[2]===0&&e.creep.value===.5)
 assert(w.inputs.some(x=>x[1]==='input'&&x[2]==='speed'&&x[5]===.5))
 const stable=w.events.findLast(x=>x.name.startsWith('stable'))
 const station=stable.train[1]
 assert(station>=80.76&&station<=81.04&&!stable.station&&stable.reason==='BRAKE')
 const ready=rows.filter(q=>q.step>=stable.step-18&&q.step<=stable.step)
 assert(ready.length>=4&&ready.every(q=>q.arm==='brake'&&q.command==='PARK'&&q.v===0))
 assert(rows.filter(q=>q.step>=stable.step&&q.step<=again.step).every(q=>Math.abs(q.s-station)<1e-8&&q.v===0))
 assert(ground.text.includes('跨栏上车')&&ground.board&&!ground.station&&ground.collider&&ground.foot)
 assert(!far.board&&!far.busy&&far.collider&&far.foot)
 assert(back.board&&back.collider&&back.foot&&back.text.includes('跨栏上车'))
 const feet=rows.filter(q=>q.step>=ground.step&&q.step<=back.step)
 assert(feet.length===w.onFootFrames&&feet.every(q=>q.phase==='walk'&&q.capsule&&q.foot&&!q.busy))
 near(distance(ground.actor,far.actor),w.distance)
 near(distance(ground.actor,back.actor),w.returnError)
 near(Math.max(...feet.map(q=>distance(ground.actor,xyz(q)))),w.maxRange)
 assert(w.distance>2.4&&w.returnError<.18&&w.walkSpan===back.step-ground.step)
 assert(again.phase==='ride'&&again.revision===3&&again.train[1]===station)
 assert(drive.train[1]<station-.39&&drive.train[2]<-.15&&drive.command==='DRIVE'&&drive.gear===-1)
 assert(refused.train[1]<80.76&&refused.train[2]===0&&refused.train[1]===e['final-park'].train[1])
 assert(!refused.station&&refused.text.includes('停稳再下车')&&refused.phase==='ride'&&refused.revision===3&&!refused.collider)
 const clicks=(key,low,high)=>w.inputs.filter(x=>x[1]==='click'&&x[2]===key&&x[0]>=low&&x[0]<=high&&x[4]==='touch')
 assert(clicks('board',home.step,seat.step).length===1)
 const exit=clicks('exit',stable.step,ground.step),board=clicks('board',back.step,again.step)
 assert(exit.length===1&&board.length===1&&clicks('exit',e['final-park'].step,refused.step).length===1)
 const controls=w.inputs.filter(x=>x[1]==='pointerdown').map(x=>[x[0],x[2]])
 assert(controls.filter(([n,k])=>k==='stick'&&n>ground.step&&n<back.step).length>=2)
 assert(controls.some(([n,k])=>k==='back'&&n>=again.step&&n<drive.step))
 // Check the full reservation interval and gear reversal independently of event labels.
 const grant=w.inputs.find(x=>x[1]==='click'&&x[2]==='exit'&&x[0]>=stable.step&&x[0]<=ground.step)
 const backPress=w.inputs.find(x=>x[1]==='pointerdown'&&x[2]==='back'&&x[0]>again.step)
 assert(grant&&backPress)
 const atRest=rows.filter(q=>q.step>=e.stopped0.step&&q.step<=backPress[0])
 assert(atRest.every(q=>q.v===0&&Math.abs(q.s-station)<1e-8))
 assert(atRest.filter(q=>q.step<=grant[0]).every(q=>q.command==='PARK'&&q.arm==='brake'&&q.revision===1))
 assert(atRest.filter(q=>q.phase==='walk').every(q=>Boolean(q.board)===Boolean(q.carActive)))
 assert(atRest.filter(q=>!q.carActive).every(q=>q.phase==='walk'&&!q.board&&q.capsule))
 const pause=rows.find(q=>q.step>backPress[0]&&q.command==='DWELL')
 const reverse=rows.find(q=>q.step>backPress[0]&&q.command==='DRIVE')
 assert(pause&&reverse&&pause.v===0&&pause.gear===1&&pause.step<reverse.step&&reverse.gear===-1)
 assert(reverse.step-backPress[0]>=9)
 assert(rows.filter(q=>q.step>=e.creep.step).every(q=>Math.abs(q.v)<=.500001))
 assert(rows.filter(q=>q.step>=refused.step).every(q=>q.phase==='ride'&&q.revision===3&&q.arm==='brake'&&q.v===0))
 assert.equal(w.hashes.runner,digest('again.mjs'))
 assert.equal(digest('land-again.mjs'),'ce4df0b6fb2844ffc97d6037616c00df4b778c2e468402d2e438295154e63d58')
 assert.equal(digest('walk.mjs'),'89974bbb809b5a5fbadf8421e2f61ff09eaca0cbc83dd7534006d98bef94acbc')
 const out=trajectory(rows,e,'exit',exit[0][0],2)
 const ret=trajectory(rows,e,'board',board[0][0],3)
 const reboardDistance=distance(out.foot,ret.foot)
 assert(reboardDistance<.18)
 log(JSON.stringify({file,frames:rows.length,fixed,solves,touchDown:controls.length,station,out,ret,
  reboardDistance,walkM:w.distance,restartMps:drive.train[2],refusalAt:refused.train[1],oldKeys:w.after.preserved},null,2))
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)audit()
