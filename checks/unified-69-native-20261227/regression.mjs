// Compare the historical failure window only. Never feed old motion back to the game.
import {readFileSync,readdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const [ref,dir]=process.argv.slice(2)
const bytes=readFileSync(ref),sha=b=>createHash('sha256').update(b).digest('hex')
assert.equal(sha(bytes),'adc04081613ca0fe1f15d115ece130284fef479db2a672a9741a05e786fedcab')
const old=JSON.parse(bytes),file=n=>readFileSync(join(dir,n),'utf8')
const q=JSON.parse(file('complete.local.json')),m=q.events.find(e=>e.s==='restored')
assert(q.state==='PASS_STATION'&&q.source==='103010a000a17d357c240f6bba68414efe27bf473e230861b9af0ddae68a8488')
const raw=readdirSync(dir).filter(s=>s.startsWith('steps-')).sort().map(file).join('')
assert.equal(sha(raw),q.reads.rawHash)
const rows=raw.trimEnd().split('\n').map(s=>JSON.parse(s))
assert.equal(rows.length,q.ticks)
assert.equal(old.status,'HOLD_CLIMB_REPRODUCED_BOTH')
const cases=old.runs.map(a=>{
  assert.equal(a.matchedByCenter,'m02.ridge-tide.exchange.exit.6')
  assert.deepEqual(m.position,a.approach)
  assert.equal(a.firstWall.tick,456)
  assert.equal(a.firstWall.hits[0].height,.339107)
  assert.equal(a.air.length,21)
  assert.equal(a.climb.length,1)
  const t=a.air[0]
  assert.equal(a.climb[0].tick,t)
  const still=a.air.map(n=>rows[n-1])
  assert(still.every((x,i)=>x.n===t+i&&x.ground&&x.computed&&!x.wall&&!x.climb&&!x.air&&x.anim==='walk'&&x.vel[1]===0))
  return {flag:a.flag,oldApproachSteps:a.steps,firstWall:a.firstWall.tick,height:a.firstWall.hits[0].height,wallTicks:a.wallSteps,offGround:[t,a.air.at(-1)],air:a.air.length,climb:a.climb.map(x=>x.tick),peakVy:a.peakUp,newGroundedAtSameTicks:still.length}
})
const range=rows.slice(453,489)
const round=x=>Number(x.toFixed(6))
const samples=range.map(x=>{
  assert(x.label==='outside-ramp'&&x.ground&&x.computed&&!x.wall&&!x.climb&&!x.air&&x.limit===.32&&x.snap===.31&&x.vel[1]===0)
  return [x.n,round(x.p[1]-rows[x.n-2].p[1]),x.vel[1],+x.ground,+x.computed,+x.climb,+x.wall,x.anim,[...new Set(x.hits.map(h=>h[0]))].join('+')]
})
console.log(JSON.stringify({
  status:'PASS_WINDOW',scope:'Earlier P0-55 / 49-input comparison, two historical failures. One fresh unified 69 station run. Different builds and later timing. No historical trajectory reused.',
  historical:{commit:'28563111c9b56eea45d78a9512693da98a22d301',path:'checks/m02/local-m02-train-ux-20261224/49-input/ramp.json',sha256:sha(bytes),originalStatus:old.status,cases},
  current:{source:q.source,test:q.test,raw:q.reads.rawHash,startMatchesRounded:true,autostep:.32,snap:.31,firstDiscrete:q.reads.tread[0],columns:['tick','footDeltaY','vy','ground','computedGround','climb','wall','animation','discreteHits'],samples}
},null,2))
