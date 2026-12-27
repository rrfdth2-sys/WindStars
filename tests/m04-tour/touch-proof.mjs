// Recheck the terminal browser trace and exact PNG bytes. Never export V2 payloads.
import assert from "node:assert/strict"
import {readFileSync,writeFileSync} from "node:fs"
import {join} from "node:path"
import {hash,json,inventory} from "../../tools/m04-a/pins.mjs"
const [tour,off,base,out]=process.argv.slice(2)
assert(out,"TOUR_DIR OFF_DIR PRIVATE_CAPTURE_DIR NEW_JSON")
const log=readFileSync(join(base,"run.ndjson"),"utf8").trim().split("\n").map(x=>JSON.parse(x))
const env=log[0]
assert(env.kind==="environment"&&env.tablet&&env.deviceScaleFactor===1)
assert.deepEqual(env.viewport,{width:1280,height:720})
assert.equal(env.entry,"https://appassets.androidplatform.net/index.html")
assert.deepEqual(inventory(tour),env.tour)
assert.deepEqual(inventory(off),env.off)
assert.deepEqual(env.off,json("checks/m04-ab/manifest.json").r8)
assert(env.tour.sha256==="c58983ba0915b9d0fb7466f7a99fb2696b29d108af28a0929f9e4a95d5ca5263")
const round=x=>+x.toFixed(6),distance=(a,b)=>Math.hypot(...a.map((x,i)=>b[i]-x))
const expect=(b,m)=>assert(b,m)
function pick(rows,kind,filter=()=>true){
  const hits=rows.filter(q=>q.kind===kind&&filter(q))
  assert.equal(hits.length,1,kind+" "+hits.length)
  return hits[0]
}
function session(key){
  const start=log.findIndex(o=>o.kind==="opening"&&o.session===key)
  const end=log.findIndex((o,i)=>i>start&&o.kind==="close"&&o.session===key)
  assert(start>=0&&end>start,key)
  const rows=log.slice(start,end+1)
  const boot=pick(rows,"boot"),last=rows.at(-1)
  assert(boot.retained===52211&&boot.buffers&&boot.endBuffers>=2&&!boot.routable&&!boot.contextLost&&!boot.debug&&boot.error<.25)
  assert(!rows.some(r=>r.kind==="HOLD")&&!last.faults.length&&last.foreignLocalKeys<=1)
  return {rows,boot:{loaded:last.loaded,restoreErrorM:round(boot.error),retained:boot.retained,buffers:boot.buffers,
    endBuffers:boot.endBuffers,routable:boot.routable,debug:boot.debug,faults:last.faults.length,foreignKeys:last.foreignLocalKeys,parkingOnly:last.parkingOnly}}
}
function png(rows,name){
  const shot=pick(rows,"shot",q=>q.name===name),raw=readFileSync(join(base,name+".png"))
  assert(shot.sha256===hash(raw)&&shot.bytes===raw.length&&raw.toString("ascii",1,4)==="PNG")
  assert(raw.readUInt32BE(16)===1280&&raw.readUInt32BE(20)===720&&shot.health===100&&shot.ground&&!shot.busy)
  return {name,sha256:shot.sha256,bytes:shot.bytes}
}
function scene(data,label,tile){
  const {rows,boot}=data
  const image=png(rows,label),shot=pick(rows,"shot",s=>s.name===label)
  const stat=pick(rows,"census",s=>s.label===label),sample=pick(rows,"intervals",s=>s.label===label)
  assert(shot.format==="world"&&shot.quality===2&&!shot.adaptive&&!shot.flow&&shot.weather===0)
  assert.deepEqual(shot.size,[1280,720])
  assert(sample.n===sample.rows.length&&sample.n>=4)
  assert(stat.accounted===stat.main.draws&&stat.total.calls>=stat.main.draws)
  if(tile)assert(stat.owners.some(o=>o.name.includes(tile)&&o.draws>0&&o.triangles>0),"missing "+tile)
  else assert(!stat.owners.length&&!stat.additional.draws&&!stat.additional.triangles)
  return {image,boot,p:shot.p,yaw:shot.yaw,pitch:shot.pitch,time:shot.time,quality:shot.quality,size:shot.size,weather:shot.weather,
    adaptive:shot.adaptive,flow:shot.flow,calls:stat.total.calls,triangles:stat.total.triangles,
    mainDraws:stat.main.draws,mainTriangles:stat.main.triangles,
    localDraws:stat.additional.draws,localTriangles:stat.additional.triangles,owners:stat.owners,
    colliders:shot.colliders,bodies:shot.bodies,timing:{n:sample.n,p50:sample.p50,p95:sample.p95}}
}
function site(id,name,hand,badge,layer,region,tile){
  const a=session("tour-"+hand),b=session("off-saved/"+id),r=a.rows
  const saved=pick(r,"persistence",o=>o.id===id)
  assert(saved.region===region&&saved.layer===layer&&saved.cleared&&saved.yawError<.025)
  const map=r.filter(o=>o.kind==="map")
  assert.deepEqual(map.map(o=>o.layer),[layer,layer,layer,layer])
  assert.deepEqual(map.map(o=>Number(o.title.match(/已访 (\d+)\/6/)[1])),[0,0,1,1])
  assert(map[0].buttons.includes(badge)&&map[1].buttons.includes("×")&&map[2].stamps===name)
  assert(map[3].stamps===name&&!map[3].clear&&!map[3].buttons.includes("×"))
  const start=pick(r,"state",q=>q.id==="start")
  const arrived=pick(r,"state",q=>q.id==="arrived-facing-away")
  assert(arrived.hint.includes("转身")&&arrived.hint.includes(name))
  const moves=r.filter(q=>q.kind==="stick"),samples=moves.flatMap(q=>q.rows)
  assert(samples.length>0&&samples.every(q=>q.ground&&q.hp===100))
  const last=moves.at(-1)
  assert(last.gap<=.72&&distance(arrived.p,start.p)>2)
  const shots=["approach","zero","look","seen","exit"].map(key=>png(r,id+"-"+key))
  const on=scene(a,id+"-on",tile),off=scene(b,id+"-off")
  for(const key of ["quality","size","time","adaptive","weather","flow","colliders","bodies"])assert.deepEqual(on[key],off[key],key)
  const footGapM=distance(on.p,off.p),yawGapRad=Math.abs(Math.atan2(Math.sin(on.yaw-off.yaw),Math.cos(on.yaw-off.yaw)))
  const pitchGapRad=Math.abs(on.pitch-off.pitch)
  expect(footGapM<.12&&yawGapRad<.025&&pitchGapRad<.002,"unmatched view")
  return {id,name,badge,layer,region,tile,shots,stick:{start:start.p,arrived:arrived.p,movedM:round(distance(arrived.p,start.p)),samples:samples.length,
    grounded:samples.every(q=>q.ground),endOffsetM:round(last.gap),facingAwayHint:arrived.hint},
    maps:map.map(o=>({title:o.title,stamps:o.stamps,buttons:o.buttons})),cleared:saved.cleared,
    off,on,footGapM:round(footGapM),yawGapRad:round(yawGapRad),pitchGapRad:round(pitchGapRad),
    frameDelta:{calls:on.calls-off.calls,triangles:on.triangles-off.triangles,colliders:on.colliders-off.colliders,bodies:on.bodies-off.bodies}}
}
const sites=[site("mica","折光大矿厅","return/mica","↩","L-1","windstars.base.network.prism-atrium","mica-brow")]
const result={status:"PASS",scope:"Only the atrium private V2 handoff. Touch input in production Web, offline. Full trip tested separately by the native runner.",
  entry:env.entry,browser:env.browser,playwright:env.playwright,scriptSHA256:env.harness,renderer:log.find(k=>k.kind==="boot").gpu,
  tour:env.tour,defaultOff:env.off,sites,
  limits:["Petal browser HOLD, native PASS","Non-parking preference key outside the V2 prefix counted, exact key not captured. The runner rejects production save and backup keys.","Shared SwiftShader intervals, not device FPS","Android NOT RUN","full unified acceptance NOT RUN"]}
writeFileSync(out,JSON.stringify(result,null,2)+"\n",{flag:"wx",mode:0o600})
console.log(result.status,sites.map(s=>[s.name,s.on.localDraws,s.on.localTriangles,s.frameDelta]))
