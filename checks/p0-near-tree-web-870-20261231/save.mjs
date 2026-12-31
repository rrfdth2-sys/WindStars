// Preserve exact byte-level round trip to the fresh local session. No profile, paths, asset data or images.
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {resolve,join} from 'node:path'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const [work,output]=process.argv.slice(2).map(p=>resolve(p))
const hash=v=>createHash('sha256').update(v).digest('hex')
const data=k=>read(join(work,k),'utf8')
const put=(k,s)=>{
 const t=typeof s==='string'?s:JSON.stringify(s)+'\n'
 assert(t.endsWith('\n')&&t.length<72000)
 assert(!/https?:|file:\/\/|\.codex|libfile|BEGIN [\w ]*PRIVATE KEY|token=|password=|[\\/]workspace[\\/]/i.test(t))
 write(join(output,k),t,{flag:'wx'})
}
const raw=data('readout.json'),d=JSON.parse(raw)
assert(d.complete&&d.documents===1&&d.fresh&&d.errors.length===0)
assert(d.captures.map(x=>x.zone).join(',')==='meadow,crystal,shore')
const receipt={sha256:hash(raw),bytes:Buffer.byteLength(raw),keys:Object.keys(d),zones:d.captures.map(x=>x.zone)}
for(const row of d.captures)put(row.zone+'.json',row)
d.captures=[]
put('session.json',d)
put('lease.json',data('lease.json'))
const events=data('../once.log').split('\n').filter(x=>/^NEAR(frame|pixels) /.test(x))
assert(events.length>0&&events.every(x=>/^NEAR(frame|pixels) (A1|B|A2) (main|mirror|grade) [0-9,]+ [0-9]+$/.test(x)))
put('stamps.txt',events.join('\n')+'\n')
const restored=JSON.parse(read(join(output,'session.json')))
restored.captures=receipt.zones.map(k=>JSON.parse(read(join(output,k+'.json'))))
assert.equal(hash(JSON.stringify(restored)+'\n'),receipt.sha256)
put('receipt.json',receipt)
console.log(receipt)
