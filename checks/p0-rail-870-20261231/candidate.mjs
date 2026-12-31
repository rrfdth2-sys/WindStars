// Measurement only. Substitute the one verified TypeScript file only in B.
import {readFileSync as read} from 'node:fs'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const lock=JSON.parse(read(new URL('trial-lock.json',import.meta.url)))
const sha=x=>createHash('sha256').update(x).digest('hex')
assert.equal(sha(read(new URL('deck.patch',import.meta.url))),lock.patch)
let count=0
export function apply(s,id){
 if(id!==resolve(lock.member))return s
 assert.equal(sha(s),lock.before)
 const alt=read(resolve('../on',lock.member),'utf8')
 assert.equal(sha(alt),lock.after)
 count++
 return alt
}
export function done(){assert.equal(count,1)}
