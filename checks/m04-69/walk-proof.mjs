// Join fresh 69 outputs to the archived, already measured M04 trace. No previous game/renderer is launched.
import assert from "node:assert/strict"
import {readFileSync as read} from "node:fs"
import {join} from "node:path"
import {createHash} from "node:crypto"
const [native,restore,older]=process.argv.slice(2)
assert(older,"NEW_WALK NEW_RELOAD OLD_M04_06_ROUTE_NDJSON")
const sha=b=>createHash("sha256").update(b).digest("hex")
const raw=read(join(native,"route.ndjson")),archived=read(older)
assert.equal(sha(archived),"4d5598752de3b75f01efee9e6e8bff3e931c23bb026942314d683d17999edbe9")
const rows=b=>b.toString().trim().split("\n").map(s=>JSON.parse(s))
const a=rows(archived),b=rows(raw),walk=JSON.parse(read(join(native,"result.json"))),again=JSON.parse(read(join(restore,"reload.json")))
assert.equal(walk.recipe,"312161e0e4fa227d9ad7beddb33c88e5a26e57652d1a044657ea3932678bee83")
assert(walk.status==="PASS"&&again.status==="PASS")
assert.equal(b.length,79)
const way=b.filter(e=>e.kind==="way")
assert.equal(way.length,73)
const redact=({active,buffers,retained,colliders,protectedForge,bodies,...x})=>x
for(const [i,e] of b.entries()){
  assert(e.stand&&e.ground&&e.min===100&&e.hp===100&&e.ride==="walk")
  if(e.kind==="spawn"||e.kind==="home"){
    assert.equal(e.region,"windstars.base.site.meadow")
    assert(e.layer==="L0"&&e.buffers.every(Boolean)&&e.protectedForge===7784&&e.active===106&&e.bodies===1414)
    assert.deepEqual(redact(e),redact(a[i]))
  }else assert.deepEqual(e,a[i])
}
assert.deepEqual(b.filter(e=>e.kind==="observation"),walk.stamps)
assert.deepEqual(walk.returns.map(e=>e.visited.length),[2,3])
assert.deepEqual(walk.end.visited,["风梳双岩","霞荫花湾","折光大矿厅"])
assert.equal(walk.end.tick,9689)
assert(again.errorM<.25&&again.end.visited.length===0&&again.end.ground&&again.end.stand)
const {checked,refused,air,wall,climb,wet,movingCapsuleOff,groundGapM}=walk.stats
assert(checked===1611&&[refused,air,wall,climb,wet,movingCapsuleOff].every(x=>x===0))
assert(groundGapM<.3&&walk.timing.maxDelta<.22&&walk.timing.air===3)
const {p0}=walk
assert.deepEqual(p0.before,p0.after)
assert.equal(p0.solves,walk.end.tick)
assert.equal(p0.checked,walk.end.tick)
assert(!p0.final.fallback&&!p0.guard.fallbacks&&p0.high<7784&&p0.final.steps===p0.solves)
assert(p0.final.buffers.length===2&&p0.final.buffers.every(Boolean)&&p0.guard.vehicles===5&&p0.guard.lifts===2)
assert.equal(p0.final.wokenHandles,p0.final.retiredHandles)
assert(p0.final.wokenHandles>0)
assert(walk.storage.localKeys.every(k=>k.startsWith("windstars.u01-g-m02-unified-copy-v2.")))
const state=({tick,m,p,layer,region,visited,active,colliders,bodies})=>({tick,m,p,layer,region,visited,active,colliders,bodies})
const sights=walk.stamps.map((s,i)=>{
  assert(s.before.length===i&&s.afterSplitHold===i&&s.visited.length===i+1&&s.visited.at(-1)===s.stamp)
  assert(s.visible.groups.length>0&&s.visible.ndc.every(v=>Math.abs(v)<1))
  return {stamp:s.stamp,tick:s.tick,m:s.m,p:s.p,region:s.region,layer:s.layer,tile:s.visible.tile,seed:s.visible.seed,
    footErrorM:s.footErrorM,cpuGroups:s.visible.groups.length,before:i,afterSplitHold:s.afterSplitHold,after:s.visited.length}
})
const report={status:"PASS",scope:"69 full native map, ordinary directional Adventure input, CPU camera and in-memory menu, no player saves",
  recipe:walk.recipe,trace:sha(raw),oldTrace:sha(archived),sameCheckpoints:way.length,sameObservations:sights.length,
  comparedRows:b.length,campExclusions:["buffers","retained","active","protectedForge","bodies","colliders"],
  start:state(walk.start),sights,changes:walk.changes.map(({tick,region,layer})=>({tick,region,layer})),
  returns:walk.returns.map(state),movement:{...walk.stats,maxStepM:walk.timing.maxDelta,initialSettlingAirTicks:walk.timing.air},
  privateReload:{...state(again.end),errorM:again.errorM,badges:["01","03"]},p0,storage:walk.storage}
console.log(JSON.stringify(report,null,2))
