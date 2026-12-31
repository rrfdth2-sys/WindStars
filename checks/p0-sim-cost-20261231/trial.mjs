// Only the B probe imports this module. The path is local to its private scratch root.
import {readFileSync as read} from 'node:fs'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const sha=x=>createHash('sha256').update(x).digest('hex')
export const stamp=JSON.parse(read(new URL('trial-lock.json',import.meta.url)))
assert.equal(sha(read(new URL('nested.patch',import.meta.url))),stamp.patch)
assert.equal(stamp.path,'src/world/solver-regions.ts')
const target=resolve(stamp.path)
const alt=read(resolve(process.argv[2],'../../on',stamp.path),'utf8')
assert.equal(sha(alt),stamp.member)
let hits=0
export function apply(s,id){
 if(id!==target)return s
 assert.equal(sha(s),stamp.original)
 hits++
 return alt
}
export function done(){assert.equal(hits,1)}
