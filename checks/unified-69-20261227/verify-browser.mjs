// Offline cross-check for the two independent production sessions. No profile access.
import assert from 'node:assert/strict'
import {readFileSync as read,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {join,resolve} from 'node:path'
const sha=x=>createHash('sha256').update(x).digest('hex')
const hash='6306e2c92ceeb58afcafb48e907a004604f6ceb8d1e72b531671c0e893af7d56',launcher='3309d2f752e70a01d0d1be2a591ef3dbe0addb8d7d5ed44ac2c976a595deea2c',entry='https://appassets.androidplatform.net/index.html'
const model='cc2b0e4f5699d6973fbde738722dda8aba452e8c2ccc44f9082b25e010363826'
const order='start foot align up berth platform choose arrived open aisle inside-refused window ready seated space-clear standing doorway plate plate-refused deck closed return-gate down world end'.split(' ')
function station(r){
 assert.equal(r.web,hash);assert.equal(r.entry,entry);assert.equal(r.launcher,launcher);assert.equal(r.model,model)
 assert.equal(r.driver,'c4169c2cdb540d39b0e969d639ff825ef723f1718d7f64588edbc9c1ed76bae5')
 assert(r.state==='PASS'&&r.fresh&&!r.error&&r.origin==='M02-48 isolated exterior V2')
 assert.deepEqual(r.errors,[]);assert(r.assets>0&&r.assets<=101)
 assert.deepEqual(r.events.map(q=>q.name),order)
 const e=Object.fromEntries(r.events.map(o=>[o.name,o])),s=r.stats
 assert(e.start.station&&e.start.offline&&e.start.cannotCall&&e.start.receiver&&e.start.hidden&&e.start.old===8&&!e.start.deck&&s.legacy===8)
 assert(s.steps===s.solves&&s.steps===e.world.tick-e.start.tick&&s.frames>=s.walkFrames&&s.walkFrames>0)
 assert(s.bad===0&&s.fallbacks===0&&s.minQuality===2&&s.peak>0&&s.airFrames===0&&s.climbFrames===0)
 const clicks='passenger deploy retract sit vista vista stand retract retract'.split(' ').map(k=>[k,true])
 assert.deepEqual(s.clicks,clicks);assert.deepEqual(s.presses,clicks)
 assert.deepEqual(e.end,{name:'end',state:'PASS',frames:s.frames,steps:s.steps,airFrames:0,climbFrames:0,errors:0})
 let last=0,walkSteps=0
 for(const ev of r.events.slice(0,-1)){
  assert(ev.tick>last&&ev.ground&&ev.anim!=='climb'&&ev.quality===2&&ev.active>0&&ev.active<7784&&ev.fallback==='',ev.name)
  if(ev.label){
   assert(ev.label===ev.name&&ev.steps>0&&ev.steps<=ev.tick-last&&ev.error>=0&&ev.error<.16)
   walkSteps+=ev.steps
  }
  last=ev.tick
  if(ev.tick<e.arrived.tick){assert.equal(ev.phase,'yard');continue}
  const open=ev.tick>=e.open.tick&&ev.tick<e.closed.tick,seated=['seated','space-clear'].includes(ev.name)
  assert(ev.phase==='docked'&&ev.speed===0&&ev.brake==='brake'&&ev.legs===1&&Math.abs(ev.distance-18.73929)<.001)
  assert(ev.door===open&&ev.fixed===open&&ev.queued===0)
  assert(ev.seat===(seated?'seated':'walk')&&ev.capsule===!seated)
  assert.equal(ev.blocked,Number(ev.tick>=e['inside-refused'].tick)+Number(ev.tick>=e['plate-refused'].tick))
 }
 assert.equal(r.events.filter(e=>e.label).length,13)
 for(const k of ['up','platform','choose','arrived','open','plate','plate-refused','deck','closed','return-gate'])assert(e[k].deck)
 for(const k of ['aisle','inside-refused','window','ready','standing','doorway'])assert(e[k].cabin&&!e[k].deck)
 assert(!e.down.deck&&!e.world.deck&&!e.world.cabin&&e.world.hidden&&e.world.error<.16)
 return {walkSteps,frames:s.frames,walkFrames:s.walkFrames,solves:s.solves,trusted:s.clicks.length}
}
function camp(r){
 assert.equal(r.manifest,hash);assert.equal(r.entry,entry);assert.equal(r.launcher,launcher)
 assert(r.site==='camp'&&r.status==='PASS'&&r.restoredNativeTick===null&&r.errorM<.25&&r.touch)
 assert.deepEqual(r.errors,[]);assert(r.assets>0&&r.assets<=101)
 for(const s of [r.initial,r.during,r.observed]){
  assert(s.quality===2&&!s.contextLost&&s.offline&&s.ground&&!s.busy&&s.hp===100&&s.bones===65)
  assert(s.total===7784&&s.protected===7784&&s.buffers.length===2&&s.buffers.every(Boolean)&&!s.fallback&&!s.fullResets)
  assert(s.vehicles===5&&s.lifts===2&&s.bodies===1414&&s.owners===3&&s.authority==='native-services-only')
  assert(!s.routable&&s.endBuffers>=2&&s.noPublicRouting&&s.closedPort==='m02.ridge-link.run.end')
 }
 assert(r.before.title.includes('0/6')&&r.after.title.includes('1/6')&&r.after.stamps==='风梳双岩')
 assert(r.during.hint.includes('双岩')&&r.before.buttons.includes('03'))
 assert.deepEqual(r.touchEvents.filter(x=>x[1]).map(x=>x[0]),['map','SUMMARY','01','map','SUMMARY','×'])
 const d=r.drive
 assert(d.anims.walk&&d.anims.run&&d.firstJump&&d.landed>d.firstJump&&d.height>.2&&d.air>0)
 assert(d.steps===d.solves&&d.quality===2&&d.bad===0&&d.way.length===6&&d.way.every(w=>w.error<1))
 assert.equal(d.frames,Object.values(d.anims).reduce((a,b)=>a+b,0))
 return {steps:d.steps,frames:d.frames,landed:d.landed,stamps:r.after.stamps}
}
function processOne(kind,folder){
 const check=kind==='camp'?camp:station
 const get=name=>JSON.parse(read(join(folder,name+'.json')))
 let r=get('web')
 if(kind==='camp'){
  const {storage,...rest}=r
  assert.deepEqual(storage.external,['windstars.u01-g-copy-v2.wayfinding.1'])
  assert.deepEqual(storage.preference,{target:null,signs:true})
  r={...rest,drive:get('drive'),observed:get('observed'),touchEvents:storage.inputs,transientTour:true}
  for(const s of [r.initial,r.during,r.observed])delete s.p
  for(const [n,v] of Object.entries(r.drive.images))assert.equal(sha(read(join(folder,n+'.png'))),v.sha256)
  r.windcombSHA=sha(read(join(folder,'windcomb.png')))
  assert.equal(sha(read(join(folder,'world.png'))),r.capture.png.sha256)
  assert.equal(sha(read(join(folder,'map.png'))),r.mapImage.sha256)
 }else{
  delete r.events[0].yaw
  for(const v of r.images)assert.equal(sha(read(join(folder,v.name+'.png'))),v.sha256)
 }
 const summary=check(r)
 const bad=kind==='camp'?[q=>q.drive.solves--,q=>q.initial.buffers.pop(),q=>q.after.stamps='',q=>q.drive.landed=0,q=>q.touchEvents=[],q=>q.initial.quality--]:
 [q=>q.events.splice(10,1),q=>q.stats.airFrames++,q=>q.stats.climbFrames++,q=>q.stats.fallbacks++,q=>q.stats.bad++,q=>q.stats.solves--,q=>q.stats.legacy--,q=>q.stats.minQuality--,q=>q.stats.clicks.push(['vista',false]),q=>q.events.find(e=>e.name==='plate-refused').fixed=false,q=>q.events.find(e=>e.name==='standing').capsule=false,q=>q.events.find(e=>e.name==='world').hidden=false]
 for(const edit of bad){const c=structuredClone(r);edit(c);assert.throws(()=>check(c),assert.AssertionError)}
 console.log(JSON.stringify({...r,summary,rejectedCopies:bad.length},null,2))
}
if(process.argv[2]){
 assert(['station','camp'].includes(process.argv[2]))
 processOne(process.argv[2],resolve(process.argv[3]))
}else{
 const get=f=>JSON.parse(read(new URL(f+'.json',import.meta.url)))
 const a=get('camp')
 assert.equal(get('review').manifest.sha256,hash);assert.equal(get('pack').manifest,hash)
 assert.deepEqual(camp(a),a.summary)
 console.log('PASS camp',hash)
 if(existsSync(new URL('station.json',import.meta.url))){const b=get('station');assert.deepEqual(station(b),b.summary);console.log('PASS station',hash)}
 else {
  const p=get('station-partial'),e=p.events[0]
  assert.equal(p.state,'HOLD');assert.equal(p.web,hash);assert.equal(p.launcher,launcher);assert.equal(p.model,model)
  assert(p.entry===entry&&p.fresh&&e.name==='start'&&e.station&&e.offline&&e.cannotCall&&e.receiver&&e.hidden&&e.old===8&&!e.deck)
  assert.deepEqual(p.events.map(q=>q.name),order.slice(0,p.events.length))
  for(const q of p.events)assert(q.quality===2&&q.tick>0&&q.ground&&q.active>0&&q.active<7784&&!q.fallback)
  console.log('HOLD station, verified only through',p.events.at(-1).name)
 }
}
