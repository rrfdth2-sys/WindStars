// Independent unrounded transforms, limited to the first release of the rise control.
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
let r=readFileSync(new URL('./route.mjs',import.meta.url),'utf8')
assert.equal(createHash('sha256').update(r).digest('hex'),'d99f92738e3ae9fb801d9b7feadf97351430782d3a1fe8319f71995c4bc8f001')
const begin=r.indexOf('const i=s.indexOf(" mark('),end=r.indexOf(" observe('returned-to-shallow')"),last=r.indexOf('\n`+s.slice(j)',end)
assert(begin>0&&begin<end&&end<last)
const extra=`sub("const i=s.indexOf(",\`substitute('boneDigest.update(J(pose))',"boneDigest.update(J(pose));append(join(out,'full.jsonl'),J([s.steps,__snap().last,__snap().acc,pose])+String.fromCharCode(10))")
const i=s.indexOf(\`)
`
r=r.slice(0,begin)+extra+r.slice(begin,end)+` observe('returned-to-shallow')
 assert(step()===147&&game.swim&&!game.ascendInWater&&!held.size&&!caps.size&&!game.queue.length)
 assert(!env.errors.length)
 console.log('END OF TEMPORARY POSE OBSERVATION',step())
 return`+r.slice(last)
await import('data:text/javascript;base64,'+Buffer.from(r).toString('base64'))
