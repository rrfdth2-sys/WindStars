// Portable receipt checks only. No private game source, fixture, profile, browser or GPU required.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
const expected={
  "adapter.json": "f76dd5bd8ff342788ef59a29875c227078405668360dd2b8847bb074c9aa4685",
  "approach.json": "ba372ea1b11175db3994633a279139eaae66d6de95c08ce55108f571c0ea6844",
  "cross.mjs": "9c02d7d140e5e0ff78ac9c439af9569088a1e2f6ce6c34fbcc8a8ec75de5912f",
  "depart.json": "d6b138f42315b98b0fd747af65c2ddb4880e6bf1d4adc35803d1ec565fbe9e56",
  "driver.mjs": "ff08177d5617fa9988e3703af7290805e50c929449af051f81f6ab4e4b30fe5c",
  "extract.mjs": "c9afa4a4ab0430baa371d02bc5cc76811ce1710296f863dbdb2c1ea9992c0cf3",
  "identity.json": "bcf8a0aa421592917b64da6a3799cf283e9bbbfa6cd39ab6a5fad3744d2dee41",
  "interlock.json": "364287c4834687f332c775b42324520e946766e816faa7fd839aae2b6ba4c06a",
  "postflight.json": "81616f417cd1fc99498426e8022933344ad1e8c73f9eb343864170efddaca62a",
  "postflight.py": "f53d4734991b7587039f0b4b1731ab6296d542ca5655ce01c40d97c2e76dc329",
  "prepare.mjs": "f399a9972934fa7dfe7f5f7e07e6f92e6f0235b711f58d311c163ca424683c4c",
  "recover.mjs": "e1ec448baff1c56abe131107da41ff585569d81c8be80f5a2d099a36976b57ca",
  "regression.json": "41c3c09bd4215184da11e1cf2eddba43beca0199e6f3e51ff6e7c23074ef7b8c",
  "regression.mjs": "95d19c20236e217411a179a01cc1b067196741792dbe72d0240276445ee528cc",
  "repeat.json": "a88f6864bcf59a5cca59a8a1b0bc9325577f6c0a0894b97177a4e9508d721365",
  "ride.json": "f17d489c063a281b429eb5c7d6355e13a23b205b7357b0f174793fc32f5eea16",
  "station.json": "67b4623951048d7c5b5a3f059f60a7cc2766cdc8dd59c628cdf5bcd4d85e4f07",
  "support.mjs": "44832de52ea4827d280b84280ab8c3acef85c1d958888c60094e04d05c966709"
}
const sha=b=>createHash('sha256').update(b).digest('hex'),eq=assert.deepEqual
const data={}
for(const [k,h] of Object.entries(expected)){
  const bytes=readFileSync(new URL(k,import.meta.url))
  assert.equal(sha(bytes),h,k)
  if(k.endsWith('.json'))data[k.slice(0,-5)]=JSON.parse(bytes)
}
const event=(r,n)=>r.events.find(x=>x.s===n)
const close=(a,b)=>assert(Math.abs(a-b)<.001)
const source='103010a000a17d357c240f6bba68414efe27bf473e230861b9af0ddae68a8488'
const controls=['passenger','deploy','retract','sit','vista','vista','stand','retract','retract','deploy','retract']
const labels=['ramp-foot','outside-ramp','at-coach-berth','aisle','at-window','door-line','edge','safe','return-aisle','return-window','exit-aisle','dry-deck','deck-to-ramp','ramp-out','world-out']
function probe(samples,down){
  for(const [name,first] of [['outside-ramp',466],['ramp-out',down]]){
    const a=samples[name].filter(x=>x.skin)
    eq(a.map(x=>x.n),[first,first+1,first+2,first+3])
    for(const x of a)assert(x.face&&x.edgeMargin>.009&&x.normalY>.946&&Math.abs(x.normalDot-1)<1e-5&&Math.abs(x.gap-.012)<.0005)
  }
}
function check(data){
 const {identity:id,adapter:ad,approach:ap,interlock:il,depart:d,station:s,ride:r,repeat:c,regression:g,postflight:p}=data
 assert(id.candidate===source&&id.files===852&&id.unchanged===842&&id.sourceFiles===849&&id.baseFlags===34)
 assert(id.archive==='1c683e91ae54856b1be498bf55a78f8f81bdbdf0e41b8ae08d40abb94a042dfe'&&id.allMembersCompared===123&&id.crc)
 assert(id.webFiles===101&&id.launch==='OK 101 '+id.web&&id.trail.at(-1)===source)
 assert(ad.source===source&&ad.files===852&&ad.fixture===id.fixture&&ad.combined48==='dd2c19e5851b8579d8c480c14e96d41960bae32453715c402aec6d3ca1ce8377')
 assert(p.source===source&&p.archive===id.archive&&p.members===123&&p.base===id.original&&p.allBytesMatch&&p.crc&&p.web===id.web&&p.launcher===id.launch&&p.model===id.model)
 assert(p.sourceInodesShared===0&&p.tscNoEmit===0&&p.flags===34&&p.mappedViaConfig===7&&p.privateVite===27)
 eq(p.adapters,[s.pins.proof,r.pins.proof,c.repeat.pins.proof])
 assert(ap.source===source&&ap.rawPrefixHash===s.audit.ingress&&ap.rows===666&&ap.walking===642&&ap.legacy===8)
 assert(il.source===source&&il.rawPrefixHash===s.audit.interlock&&il.test===s.pins.proof&&il.ticks===1942)
 for(const {p0,...m} of il.marks)eq(m,event(s,m.s))
 eq(g.historical.cases.map(x=>[x.air,x.climb[0],x.height,x.newGroundedAtSameTicks]),[[21,457,.339107,21],[21,468,.339107,21]])
 assert(g.current.source===source&&g.current.raw===s.audit.raw&&g.current.samples.length===36&&g.current.startMatchesRounded)
 for(const [i,t] of g.current.samples.entries()){
   assert(t[0]===454+i&&t[2]===0&&t[3]===1&&t[4]===1&&!t[5]&&!t[6])
   if(t[0]>=457)assert.equal(t[7],'walk')
 }
 for(const [q,ride] of [[s,false],[r,true]]){
   const m=n=>event(q,n),n=ride?5063:2864,w=q.walk,a=q.audit,i=q.integrity,t=q.trips,f=q.finish
   assert.equal(q.status,ride?'PASS_RIDE':'PASS_STATION')
   assert(q.pins.source===source&&q.pins.web===id.web&&q.pins.host===ad.host48&&q.pins.fixture===id.fixture)
   assert(q.inputs.model===id.model&&q.inputs.manifest===id.web&&q.inputs.seed===id.seed)
   assert(a.steps===n&&a.solves===n&&q.path.worldSteps===n&&a.parts===(ride?112:73))
   assert(a.ingress===s.audit.ingress&&a.seated===s.audit.seated&&a.seated===d.normalizedBeforeDepart)
   assert(q.legacy===8&&q.events.filter(x=>x.tick>0).every(x=>x.grounded&&x.protectedKeys===8))
   eq(q.candidateWrites,['windstars.u01-g-m02-unified-copy-v2.windstars.save.2','windstars.u01-g-m02-unified-copy-v2.wind-stars-v1'])
   assert(q.tour.quality===2&&q.tour.collisionDelta===0&&q.tour.beforeRidge[0]===21792)
   eq(q.tour.initial,q.tour.final)
   assert(q.station.restored&&!q.station.publicRoute&&q.station.owners.length===3&&m('mounted').bones===65&&m('mounted').clips===28)
   assert(m('restored').yardHidden&&m('restored').deckM>12&&m('v2-before-station').ordinarySave&&m('choose').steps===642&&m('choose').tick===666)
   eq(w.sections.map(x=>x.label),labels)
   assert(w.sections.every(x=>x.ticks===x.last-x.first+1&&x.air===0&&x.climb===0&&x.wall===0&&x.maxUp===0&&x.last===m(x.label).tick))
   assert(w.sections.reduce((n,x)=>n+x.ticks,0)===1919&&w.ticks===1919&&w.ground===1919&&w.computed===1919)
   eq([w.air,w.climb,w.wall,w.assist,w.autostep,w.snap],[0,0,0,0,.32,.31])
   eq(w.terminal,{run:.365,width:1.45,drop:.125,meshColliderError:0,rotationDot:1,solids:1})
   eq(w.tread[0],ap.firstContact)
   assert(w.tread[0].tick===457&&w.tread[0].height===.216998&&w.tread.every(x=>x.ground&&x.computed&&!x.climb&&!x.wall&&x.step===.32&&x.height<.32&&x.vy===0))
   const ct=w.contactTicks
   assert(ct['outside-ramp']['exit.6']===14&&!ct['ramp-out']['exit.6'])
   for(let k=0;k<7;k++)assert(ct['outside-ramp']['exit.'+k]>0)
   eq([ct.aisle.plate,ct.edge.plate,ct['return-aisle'].plate,ct['dry-deck'].plate],[14,28,18,16])
   assert(i.vehicles===5&&i.lifts===2&&i.bothBuffers===n&&i.coachTicks===n-666&&i.locked===t.lockedTicks)
   const act=[...controls]
   if(ride)act.splice(6,0,'depart','return')
   eq(q.clicks.map(x=>x[1]),act)
   assert(m('called').live.v===0&&!m('called').live.door&&m('opened').live.fixed&&m('opened').live.door&&m('opened').stepM===.52)
   const locks=['inside-refused','plate-refused','plate-clear','sealed-again'].map(m)
   eq(locks.map(x=>x.hits),[['clear','avatar'],['avatar'],['clear','clear'],['clear','clear']])
   assert(locks.every((x,j)=>x.closed===(j>=2)&&x.fixed===(j<2)&&x.live.door===(j<2)&&x.refused===+(j<2)&&x.live.blocked===(j?2:1)))
   assert(locks[0].cabin&&!locks[1].cabin&&locks[1].deck&&locks[2].offsetM>locks[1].offsetM+.4&&m('same-car-reentry').live.cabin)
   const seat=m('seated'),stand=m('stand-40')
   eq(seat.camera,['window','exterior','window'])
   assert(seat.live.seat==='seated'&&!seat.live.capsule&&seat.safeReload&&!seat.queue&&seat.commands.length===6)
   assert(stand.live.capsule&&stand.live.cabin&&stand.tick===stand.from+40&&stand.driftM<.005&&stand.queue===0&&stand.actions.length===0)
   assert(t.same&&t.unchangedMine&&t.handleCount===5&&t.peakBody<=.07&&t.peakGap<.001)
   close(t.metres.calling,18.73928985)
   assert(f.ground&&f.closed&&f.panelHidden&&f.positionError<.16&&f.legacy===8&&f.finalEnabled&&f.finalGround)
   assert(!f.preJumpAir&&f.postJumpAir===81&&q.path.airTicks===81&&!q.path.climbTicks&&q.path.noRescueWarp)
   assert(m('ordinary-reload').canStand&&m('ordinary-reload').error<.01&&m('jump-landed').tick===n&&m('jump-landed').backToGround)
   const order=['choose','called','opened','inside-refused','seated',...(ride?['east-end','back-same-train']:[]),'stand-40','door-line','plate-refused','plate-clear','same-car-reentry','sealed-again','ramp-out','ordinary-reload','jump-landed'].map(k=>m(k).tick)
   assert(order.every((x,j)=>!j||x>order[j-1]))
   if(ride){
     eq(t.motions,['calling','docked','outbound','east','inbound','docked'])
     close(t.occupiedM,37.47858)
     close(t.totalM,56.21787)
     assert(t.lockedTicks===2194&&m('east-end').noExit&&m('east-end').locked&&!m('east-end').live.door&&m('east-end').live.v===0)
     assert(m('back-same-train').live.legs===3&&m('back-same-train').live.fixed&&!m('back-same-train').live.lock)
     eq(i.active,[106,7784])
     eq(i.firstFallback,d.first)
     assert(d.status==='HOLD_MOVING_PERFORMANCE'&&d.first.tick===1589&&d.first.reason==='new-attachment'&&i.full===3475&&i.fallbacks['new-attachment']===3475)
     eq(d.clicked,[1588,'depart'])
     assert(d.lockedOutbound===512&&d.selected[0].active===106&&d.selected[1].active===7784)
     probe(w.near6,4712)
   }else{
     eq(t.motions,['calling','docked'])
     assert(t.occupiedM===0&&t.lockedTicks===0&&w.near6===null&&i.full===0&&!i.firstFallback)
     eq(i.active,[106,106])
   }
 }
 assert(s.syntheticKeys!==r.syntheticKeys)
 assert(c.status==='PASS_NATIVE_REPEAT'&&c.stationSHA256===expected['station.json']&&c.rideSHA256===expected['ride.json'])
 assert(c.sameWalkSamples===1919&&c.sameProbeSamples===26&&c.identicalRidePrefix===1588&&c.exactRowsExceptSupport===2864&&c.exactMilestones===32)
 const q=c.repeat
 assert(q.pins.base===s.pins.driver&&q.audit.normalized===s.audit.raw&&q.audit.marks===s.audit.marks&&q.legacy===8)
 eq(q.integrity,s.integrity)
 assert(q.trace===s.path.trace&&q.coachTrace===s.path.coachTrace&&c.departureCheckpointSHA256===d.raw)
 probe(q.near6,2513)
 for(const [k,v] of Object.entries(q.near6)){
   eq(v,r.walk.near6[k].map(x=>({...x,n:x.n-(k==='ramp-out'?2199:0)})))
 }
}
check(data)
// Every mutation exercises the semantic validator after input hashes have already passed.
const tests={
 'wrong-source':x=>x.ride.pins.source=x.identity.original,
 'changed-package':x=>x.postflight.members--,
 'dropped-solve':x=>x.ride.audit.solves--,
 'historical-air':x=>x.station.walk.sections[1].air=21,
 'historical-climb':x=>x.station.walk.sections[1].climb=1,
 'bad-controller-ground':x=>x.station.walk.computed--,
 'step-override':x=>x.station.walk.autostep=.35,
 'old-wall':x=>x.regression.current.samples[2][6]=1,
 'wrong-terminal':x=>x.station.walk.terminal.drop=0,
 'no-plate-contact':x=>x.ride.walk.contactTicks.edge.plate=0,
 'unsafe-retraction':x=>event(x.station,'plate-refused').closed=true,
 'wrong-sweep':x=>event(x.station,'inside-refused').hits=['avatar'],
 'stuck-plate':x=>event(x.ride,'plate-clear').fixed=true,
 'lost-camera':x=>event(x.ride,'seated').camera.pop(),
 'seat-leak':x=>event(x.station,'stand-40').queue=1,
 'door-at-east':x=>event(x.ride,'east-end').live.door=true,
 'new-vehicle':x=>x.ride.trips.same=false,
 'missing-buffer':x=>x.ride.integrity.bothBuffers--,
 'wrong-save-count':x=>event(x.station,'ordinary-reload').protectedKeys=7,
 'pre-jump-air':x=>x.station.finish.preJumpAir=1,
 'unsafe-ground':x=>event(x.ride,'ordinary-reload').canStand=false,
 'missing-full-mode':x=>x.ride.integrity.full=0,
 'early-fallback':x=>x.station.integrity.full=1,
 'floating-capsule':x=>x.ride.walk.near6['ramp-out'].find(t=>t.skin).gap=.027,
 'edge-only':x=>x.repeat.repeat.near6['ramp-out'].find(t=>t.skin).edgeMargin=0,
 'probe-drift':x=>x.repeat.repeat.audit.normalized=x.repeat.repeat.audit.raw
}
for(const [name,mutate] of Object.entries(tests)){
 const copy=structuredClone(data)
 mutate(copy)
 assert.throws(()=>check(copy),{code:'ERR_ASSERTION'},name)
}
console.log(JSON.stringify({status:'PASS_NATIVE_EVIDENCE',pinned:Object.keys(expected).length,solves:[2864,5063,2864],walkEach:1919,negativeCasesRejected:Object.keys(tests),productionWebCompletion:'HOLD',movingPerformance:'HOLD',deviceFPS:'UNMEASURED'},null,2))
