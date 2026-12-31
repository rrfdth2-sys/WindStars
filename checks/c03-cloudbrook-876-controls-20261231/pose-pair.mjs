// One diagnostic replay of the clear route. Preserve all original controls and assertions.
// Log the doubles behind the pose digest for a numerical comparison in private storage only.
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
assert.equal(process.argv[5],'clear')
assert(['A','C'].includes(process.argv[6]))
const source=readFileSync(new URL('./matched.mjs',import.meta.url),'utf8')
const pin='9c4208a587b9307e65e5280fdd384090df92ed58b9aaf46c354e470b3b2641f5'
assert.equal(createHash('sha256').update(source).digest('hex'),pin)
const root=new URL('./native.mjs',import.meta.url).href
const hook=`once("boneDigest.update(J(pose))","boneDigest.update(J(pose));append(join(out,'local-poses.jsonl'),J(pose)+String.fromCharCode(10))")`
const k="await import('data:text/javascript;base64,'"
assert.equal(source.split(k).length,2)
const code=source.replace("new URL('./native.mjs',import.meta.url)",'new URL('+JSON.stringify(root)+')').replace(k,hook+'\n'+k)
await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'))
