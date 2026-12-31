// Private measurement only. Original pinned source remains in place on disk.
import {readFileSync as read} from 'node:fs'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const lock=JSON.parse(read(new URL('trial-lock.json',import.meta.url)))
const sha=x=>createHash('sha256').update(x).digest('hex')
assert.equal(sha(read(new URL('arms.patch',import.meta.url))),lock.patch)
const seen=new Set()
export function apply(s,id){
 const k=Object.keys(lock.changes).find(f=>id===resolve(f))
 if(!k)return s
 const [before,after]=lock.changes[k]
 assert.equal(sha(s),before)
 const alt=read(resolve('../on',k),'utf8')
 assert.equal(sha(alt),after)
 assert(!seen.has(k));seen.add(k)
 const flag='import.meta.env.VITE_WS_PRIVATE_P0_ARM_MISS'
 assert.equal(alt.split(flag).length,k.endsWith('p0-motion83.ts')?2:1)
 return alt.replace(flag,'"1"')
}
export function done(){assert.equal(seen.size,3)}
export const forward=id=>['src/world/p0-motion83.ts','src/cartography/m02-transfer-native-fixture.ts'].some(k=>id===resolve(k))
