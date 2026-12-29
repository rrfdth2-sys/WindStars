import assert from 'node:assert/strict'
import {writeFileSync,existsSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {proof,hash} from './host.mjs'
import {auditGeometry} from './geometry.mjs'
import {boundaries,guards} from './guards.mjs'
import {seams} from './sword.mjs'
import {reload} from './ownership.mjs'
import {vehicles} from './play.mjs'
import {walk} from './walk.mjs'
import {cost} from './cost.mjs'
const dir=process.argv[3]
function save(name,data){
 const path=join(dir,name)
 assert(!existsSync(path))
 writeFileSync(path,typeof data==='string'?data:JSON.stringify(data,null,1)+'\n',{flag:'wx',mode:0o600})
}
const utc=new Date().toISOString()
save('geometry.json',auditGeometry())
const {csv,...tests}=seams()
save('seams.csv',csv);save('seams.json',tests)
save('edges.json',boundaries())
const {csv:raw,...ids}=reload()
save('physical.csv',raw);save('physical.json',ids)
save('fallback.json',guards())
save('ride.json',vehicles());save('walk.json',walk())
console.log('safety complete')
const {csv:timing,rows}=cost()
save('timing.csv',timing);save('timing.json',rows)
const scripts=['geometry.mjs','guards.mjs','host.mjs','sword.mjs','ownership.mjs','play.mjs','walk.mjs','cost.mjs','lab.mjs','stable-hits128.ts','changes.json']
save('evidence.json',{utc,end:new Date().toISOString(),proof,scripts:Object.fromEntries(scripts.map(n=>[n,hash(readFileSync(new URL(n,import.meta.url)))]))})
console.log(rows.map(r=>[r.tag,r.loopMs,r.progress,r.windows.map(w=>w.threadUs).reduce((x,y)=>x+y,0)]))
