// Reassemble compact, independent step and event files using the original
// JSON serialization. The hash covers the entire emitted trace, including timing.
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const load=k=>JSON.parse(readFileSync(new URL(k+'.json',import.meta.url)))
const runs=load('runs')
for(const key of ['A','B']){
 const a=load(key+'-events'),{source,driver,trace,...tail}=a
 const rows=[1,2,3].flatMap(n=>load(key+'-steps-'+n))
 const raw=JSON.stringify({source,driver,trace,rows,...tail})+'\n'
 const sha=createHash('sha256').update(raw).digest('hex')
 assert.equal(sha,runs[key].raw)
 console.log(key,rows.length,a.events.length,sha)
}
