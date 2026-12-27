import assert from "node:assert/strict"
import {readFileSync as read,writeFileSync as write} from "node:fs"
import {createHash} from "node:crypto"
process.umask(0o077)
const [path,out]=process.argv.slice(2)
assert(out,"APPROACH NEW_RESULT_JSON")
const a=JSON.parse(read(path)),seed=JSON.parse(read(path+".slot.local.json")),b=a.p0
const home="m02.tide-ledge.b",prefix="windstars.u01-g-m02-unified-copy-v2."
assert.deepEqual(a.origin.p,[0,18.33768,115])
assert(a.end.station===home&&a.end.ground&&a.end.layer==="L-2"&&a.end.min===100&&a.end.ride==="walk")
assert.deepEqual(a.route.records.at(-1).p,a.end.p)
assert(a.route.records.every((p,i,list)=>p.tick>(list[i-1]?.tick??0)&&p.m>=(list[i-1]?.m??0)&&p.ride==="walk"))
assert.equal(a.timing.wet,0)
assert.equal(a.end.tick,b.solves)
assert.equal(b.walking,b.solves)
assert.equal(b.checked,b.solves)
assert.equal(b.final.controllers,b.walking)
assert.deepEqual(b.before,b.after)
assert.deepEqual(b.final.buffers,[true,true])
assert(!b.final.fallback&&!b.guard.fallbacks&&b.final.total===7784&&b.guard.owned===7784)
assert(a.legacy.checkedExport&&a.legacy.preservedKeys===6&&!a.legacy.reloadWrites&&a.legacy.input==="synthetic v2")
assert(Object.keys(seed).length===a.savedKeys&&Object.keys(seed).every(k=>k.startsWith(prefix)))
assert.equal(JSON.parse(seed[prefix+"windstars.save.2"]).position.layer,"L-2")
const result={status:"PASS",entry:"Adventure default, no seed",origin:a.origin,end:a.end,
 route:{columns:["tick","metres","x","y","z","layer","ground","hp"],points:a.route.records.map(r=>[r.tick,r.m,...r.p,r.layer,r.ground,r.hp]),
 nearestFoeM:a.route.nearest,wet:a.route.wet,airIncludingSpawn:a.route.air},
 trace:createHash("sha256").update(JSON.stringify(a.route.records)).digest("hex"),
 timing:a.timing,p0:b,isolatedCopyKeys:a.savedKeys,compatibility:a.legacy}
write(out,JSON.stringify(result,null,2)+"\n",{flag:"wx"})
console.log("PASS",result.end)

