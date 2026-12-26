// Make a portable record of a paired run. Includes no scene meshes or save payload.
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {join} from 'node:path'

const [dir,out]=process.argv.slice(2)
assert(dir&&out)
const hash=file=>createHash('sha256').update(read(file)).digest('hex')
const get=k=>JSON.parse(read(join(dir,k+'.json')))
const off=get('spawn-off'),on=get('spawn-on'),check=get('s26-build'),entry=get('s26-on.m04d')
const optics=get('optics-after'),legacy=get('negative26')
const source='src/preview/m04-d/session.ts'
assert.equal(optics.source,hash(source))
assert.equal(legacy.results.length,13)
assert.equal(on.mode,'on');assert.equal(off.mode,'off')
assert.deepEqual(check.flagAbsent,check.explicitOff)
assert.deepEqual(check.enabled,entry.build)
assert(entry.ridge&&entry.enabled&&entry.discovery&&entry.visual&&!entry.measure)
assert.equal(check.unmodifiedAssets,70)
assert.equal(check.world,on.world)
for(const k of ['world','build','inputHash','trace','waypoints','photo','trains','viaduct','closest',
   'length','bounds','before','census','minHealth','ticks','gap','returns','spawn','minRail','head','maxFoot']){
  assert.deepEqual(off[k],on[k],k)
}
for(const r of [off,on]){
  assert(!r.screen&&r.ticks>5000&&r.gap<.3&&r.largest<.33)
  assert.equal(r.posesRestored+r.relocations+r.blocked+r.air+r.water+r.early,0)
  assert.equal(r.damage.length,0)
  assert.equal(r.minHealth,100)
  assert(r.viaduct.through>=2&&r.viaduct.headMin>=2.15&&r.head>=2.1&&r.maxFoot<.25)
  assert(r.trains.length===3&&r.trains.every(t=>t[2]===0))
}
assert.equal(off.reward,null)
assert.equal(on.reward.revision,5)
assert.equal(on.reward.discovered.length,4)
assert.deepEqual(on.reward.collected,['windstars.m04d.swallow-pass.star.001'])
assert.deepEqual(on.events.map(e=>e.rev),[1,2,3,4,5])
const negative=['offscreen','walking','creeping','betweenFrames']
for(const k of negative)assert.equal(optics.cases[k].awards,0)
const historic=existsSync(join(dir,'optics-before.json'))?get('optics-before'):null
if(historic){
  assert.equal(historic.source,'1e509cb707bcc97c203503f7f33aec1becdd76d659daf970bc3ca62637dcf05c')
  for(const k of negative)assert.equal(historic.cases[k].awards,1)
}
const route=JSON.parse(read('tests/m04-d/from-spawn.json'))
const proof={lane:'M04-D',version:1,status:'PASS native',world:on.world,layer:'L0',
  privateDonor:on.build,build:check,entryBase:entry.base,
  sources:Object.fromEntries([source,'tests/m04-d/from-spawn.mjs','tests/m04-d/from-spawn.json',
    'tests/m04-d/optics.mjs','src/preview/m04-d/swallow-pass.generated.json'].map(p=>[p,hash(p)])),
  scope:'Default constructor to pine, down the ridge, back across the existing stone bridge to the starting ground. No restore, relocation, sprint, attack, climbing or vehicle.',
  runtime:'Original R8 scene, M02 unified three services, original sealed Forge cold cohort, village and cottage facades. Native simulation, synthetic controls and in-memory storage.',
  route:{hash:on.inputHash,approach:route.approach,loop:'studio/examples/m04-d/swallow-pass.json',return:'reverse approach',
    departure:on.spawn,arrival:on.returns,gapM:on.gap,pathAABB:on.bounds,metres:on.length,
    ticks:on.ticks,initialSettlingTicks:on.settle,largestStepM:on.largest,
    originalOwners:on.trains,preSettlement:{bodies:on.before[0],colliders:on.before[1]},
    postSettlement:{bodies:on.census[0],colliders:on.census[1]},restoreCalls:on.posesRestored,postConstructorWarps:on.relocations,
    healthMin:on.minHealth,damage:on.damage,bridgeEnemyMin3dM:on.closest,
    notGroundedAfterSettle:on.air,standRefusals:on.blocked,wet:on.water,minHeadMCap4:on.head,
    maxFootDeltaM:on.maxFoot,minimumSampledRailAxisM:on.minRail,
    underpassI02:on.viaduct,viaductSample:'Every tick inside approach window, every fifth tick elsewhere. Head ray starts 0.24m above player feet.',
    traces:{on:on.trace,off:off.trace},traceFields:'tick, XYZ, grounded walk, HP, XYZ of original metal foe',
    events:on.events,view:on.photo,sessionKey:legacy.onlyWriter,collected:on.reward.collected},
  optics:{baseline:historic??'optional, old code only',candidate:optics,otherF02Cases:legacy.results},
  visual:{change:'Reuses the current bronze enamel ember value. Pure visual feedback and collection guard. No edits to geometry, tiles, collision owners, LOD or light sources.',
    deltas:{materials:0,triangles:0,instances:0,textures:0,lights:0,colliders:0,bodies:0},
    placement:['swallow-pass.receipt.json','ridge-dye.receipt.json']},
  limits:{browser:'NOT RUN',screenshots:'NOT RUN',renderPassesAndFrameIntervals:'NOT RUN',android:'NOT RUN',
    note:'The optical test uses bounded third-person look angles at the pine and actual obstruction probes. No rendered frame or gesture input is claimed.'}}
write(out,JSON.stringify(proof,(_,v)=>typeof v==='number'?+v.toFixed(9):v,2)+'\n',{flag:'wx'})
console.log('PASS paired default-start round trip',on.ticks,on.gap,on.minHealth,on.trace)
