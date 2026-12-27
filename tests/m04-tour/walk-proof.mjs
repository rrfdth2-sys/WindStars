// Project the two native test outputs onto an allowlist. No storage or actor payloads.
import assert from "node:assert/strict"
import {readFileSync,writeFileSync} from "node:fs"
import {join} from "node:path"
import {json,digest,hash} from "../../tools/m04-a/pins.mjs"

const [recipe,walkDir,reloadDir,clearance,out]=process.argv.slice(2)
assert(out,"RECIPE WALK_DIR RELOAD_DIR CLEARANCE_JSON NEW_JSON")
const spec=json(recipe),walk=json(join(walkDir,"result.json")),reload=json(join(reloadDir,"reload.json"))
const path=readFileSync(join(walkDir,"route.ndjson"),"utf8")
const trace=path.trim().split("\n").map(line=>JSON.parse(line)),test=json(clearance)
const meters=x=>+x.toFixed(5)
const stamps=spec.routes.flatMap(v=>v.sites)
assert(walk.status==="PASS"&&reload.status==="PASS"&&walk.recipe===digest(spec))
assert.deepEqual(trace.filter(r=>r.kind==="observation"),walk.stamps)
assert.equal(trace.at(0).kind,"spawn")
assert.equal(trace.at(-1).kind,"home")
assert.equal(trace.at(-1).tick,walk.timing.steps)
for(const r of trace)assert(r.ground&&r.stand&&r.min===100&&r.hp===100&&r.ride==="walk")
assert.deepEqual(walk.stamps.map(s=>s.stamp),stamps.map(s=>s.stamp))
assert(walk.returns.length===spec.routes.length&&reload.errorM<.25&&reload.end.visited.length===0)
const {checked,refused,air,wall,climb,wet,movingCapsuleOff,groundGapM}=walk.stats
assert(checked>0&&[refused,air,wall,climb,wet,movingCapsuleOff].every(n=>n===0))
assert(groundGapM<.3&&walk.timing.maxDelta<.22&&walk.timing.wet===0)
const {old,next,oldStem}=test
assert(test.stepMaxM===.2&&test.sideM===.6&&oldStem.wall>0&&oldStem.climb>0)
assert(old.bad>0&&old.side>0&&next.bad===0&&next.side===0)
assert(next.samples>1000&&next.sideSamples===next.samples*2)
const sweep=({samples,bad,sideSamples,side})=>({samples,bad,sideSamples,side})
function camp({tick,m,p,layer,region,min,stand,ground,buffers,retained,visited}){
  assert(region===spec.origin.region&&layer===spec.origin.layer&&min===100&&stand&&ground&&buffers&&retained===52211)
  return {tick,m,p,layer,region,min,stand,ground,buffers,retained,visits:visited.length}
}
const report={
  status:"PASS",scope:"M04 isolated R8, native Adventure and Rapier. CPU camera, no WebGL in this check.",
  recipe:walk.recipe,traceSHA256:hash(path),checkpoints:trace.filter(r=>r.kind==="way").length,
  approach:{stepMaxM:test.stepMaxM,offsetsM:[-test.sideM,test.sideM],before:sweep(old),after:sweep(next),
    oldFirstDirection:{wallTicks:oldStem.wall,climbTicks:oldStem.climb,firstTick:oldStem.first.tick,p:oldStem.first.p}},
  start:camp(walk.start),
  observations:walk.stamps.map((s,i)=>{
    assert(s.region===stamps[i].region&&s.visible.seed===stamps[i].seed)
    assert(s.before.length===i&&s.afterSplitHold===i&&s.visited.length===i+1&&s.visited.at(-1)===s.stamp)
    assert(s.ground&&s.stand&&s.visible.groups.length>0&&s.visible.ndc.every(v=>Math.abs(v)<1))
    return {stamp:s.stamp,tick:s.tick,m:s.m,p:s.p,region:s.region,layer:s.layer,tile:s.visible.tile,seed:s.visible.seed,
      offsetM:meters(s.footErrorM),yaw:meters(s.yaw),cameraDistanceM:s.visible.range,cpuGroups:s.visible.groups.length,
      before:s.before.length,interrupted:s.afterSplitHold,after:s.visited.length}
  }),
  regions:walk.changes.map(({tick,layer,region})=>({tick,layer,region})),
  home:walk.returns.map(camp),reload:{...camp(reload.end),errorM:meters(reload.errorM)},
  movement:{checked,refused,air,wall,climb,wet,movingCapsuleOff,groundGapMaxM:meters(groundGapM),
    stepMaxM:meters(walk.timing.maxDelta),initialSettlingAirTicks:walk.timing.air-air},
  limits:["WebGL NOT RUN by native tests","Android NOT RUN","full unified acceptance NOT RUN"]
}
writeFileSync(out,JSON.stringify(report,null,2)+"\n",{flag:"wx",mode:0o600})
console.log(report.status,report.checkpoints,report.home.map(q=>[q.m,q.visits]),report.reload.visits)
