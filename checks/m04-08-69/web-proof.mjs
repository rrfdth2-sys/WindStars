// Compact the launcher's read-only observations. No save values or device paths.
import assert from "node:assert/strict"
import {readFileSync as read,writeFileSync as write} from "node:fs"
import {createHash} from "node:crypto"
import {join} from "node:path"
const [dir,out]=process.argv.slice(2)
assert(out,"PRIVATE_WEB_RESULTS NEW_FILE")
const hash=b=>createHash("sha256").update(b).digest("hex")
const raw=read(join(dir,"result.json"))
const {events,...common}=JSON.parse(raw)
assert.equal(common.status,"PASS")
assert.deepEqual(common.errors,[])
for(const [name,shot] of Object.entries(common.shots)){
 const bytes=read(join(dir,name+".png"))
 assert.equal(hash(bytes),shot.sha256);assert.equal(bytes.length,shot.bytes)
}
assert.deepEqual(events.map(e=>e.name),["restored","boarded","signal-moving","signal-stopped","brake-after-release","off-platform-refusal",
   "locked-west","locked-main","return-moving","return-stopped","alighted"])
const invariant=Object.keys(events[0]).filter(k=>events.every(q=>JSON.stringify(q[k])===JSON.stringify(events[0][k])))
const shared=Object.fromEntries(invariant.map(k=>[k,events[0][k]]))
const changes=events.map(e=>Object.fromEntries(Object.entries(e).filter(([k])=>!invariant.includes(k))))
for(const [i,e] of events.entries()){
 assert.deepEqual({...shared,...changes[i]},e)
 assert(!e.fallback&&!e.fullResets&&!e.lost&&!e.blocker&&e.slider===0&&e.hp===100&&e.active===106&&e.quality===2)
 assert(!e.adaptive&&e.offline&&e.bodies===1414&&e.colliders===21802&&e.owned===7784)
 assert.deepEqual(e.buffers,[true,true])
 assert(e.steps>(events[i-1]?.steps||0))
 assert.equal(e.phase,i===0||i===events.length-1?"walk":"ride")
 assert.equal(e.capsule,!e.busy)
}
assert(events[2].speed>0&&events[8].speed<0)
assert(events[3].s===2.55&&events[3].speed===0&&events[4].brake==="brake")
assert(events[5].text.includes("站台")&&events[5].busy&&!events[5].station)
for(const [i,side] of [[6,"west"],[7,"main"]]){
 const q=events[i].sw
 assert(q.real.proved&&!q.real.moving&&q.real.locked===side&&q.selected===side&&!q.denied)
}
assert.equal(events[0].car,events.at(-1).car)
assert(events.at(-1).ground&&events.at(-1).board&&events.at(-1).revision===2)
const result={...common,rawSHA256:hash(raw),shared,changes}
write(out,JSON.stringify(result,null,2)+"\n",{flag:"wx"})
console.log("PASS",events.length,shared.active,events.at(-1).steps)

