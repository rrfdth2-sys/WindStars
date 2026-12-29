import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {loadavg} from 'node:os'
import {R,inputs,classification,sha} from './entry.mjs'
import {bench,memory} from './metrics.mjs'
import {life,negatives} from './life.mjs'
import {seams} from './seams.mjs'
const out=process.argv[3]
const stamp=()=>({utc:new Date().toISOString(),load:loadavg(),memory:memory(),cpuAllowed:readFileSync('/proc/self/status','utf8').match(/^Cpus_allowed_list:\s*(.+)$/m)?.[1]})
const save=(name,data)=>{
 const p=join(out,name)
 assert(!existsSync(p),'use a fresh private output directory')
 writeFileSync(p,typeof data==='string'?data:JSON.stringify(data,null,1)+'\n',{flag:'wx',mode:0o600})
}
const start=stamp()
const timing=bench()
save('timing.json',timing)
const cycle=life()
save('cycle.json',cycle)
console.log('cycle',cycle.marks.length,cycle.events.length,cycle.open)
save('fallback.json',negatives())
const cases=[],csv=['case,i,offset32,flat,steep,normalFlat,normalSteep,A0,A90,A91,A91b,Aback,B0,B90,B91,B91b,Bback']
for(const [tag,atPlayer,symmetric]of [['remote-asymmetric',false,false],['present-asymmetric',true,false],['present-symmetric',true,true]]){
 const pair=[seams(false,atPlayer,symmetric),seams(true,atPlayer,symmetric)]
 const blocks=pair.flatMap(x=>x.series)
 const rows=blocks[0].rows.map((row,i)=>{
  const list=blocks.map(b=>b.rows[i])
  for(const r of list){
   assert.equal(r.i,row.i)
   assert.equal(r.dx,row.dx)
   assert.equal(r.flat,row.flat)
   assert.equal(r.steep,row.steep)
   assert.equal(r.flatNy,row.flatNy)
   assert.equal(r.steepNy,row.steepNy)
   assert.equal(r.ny,r.ok?r.flatNy:r.steepNy)
   assert.equal(r.toi,Math.min(r.flat,r.steep))
  }
  return [tag,row.i,row.dx*32,row.flat,row.steep,row.flatNy,row.steepNy,...list.map(r=>Number(r.ok))].join(',')
 })
 csv.push(...rows)
 for(const b of blocks){b.rowsDigest=sha(JSON.stringify(b.rows));delete b.rows}
 cases.push({tag,pair})
 console.log(tag,blocks.map(b=>b.changed))
}
save('seams.csv',csv.join('\n')+'\n')
save('seams.json',cases)
const runtime={node:process.version,rapier:R.version(),start,end:stamp(),inputs,classification,
 harness:Object.fromEntries(['lab','entry','owner','audit','seams','life','metrics'].map(k=>[k+'.mjs',sha(readFileSync(new URL(k+'.mjs',import.meta.url)))]))}
save('inputs.json',runtime)
console.log('completed',runtime.end.utc)
