// Passive Rapier measurement. No added world query, input, collision solve or game write.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
const [base,out]=process.argv.slice(2)
const read=n=>readFileSync(join(base,n),'utf8')
const sha=s=>createHash('sha256').update(s).digest('hex')
const old=read('yard.mjs'),host=read('host.ts'),fixture=read('input.json'),pins=JSON.parse(read('pins.json'))
const original={ride:'a91eb769293dd1c75afbafe75213f8fe2a8f409ab4caffea15f5e9a97f4d794d',station:'1be747e9d94ac72e53b43a95643de1e6bdeaa7b5d2ec10bf8731ca14f6e1b9e5'}
assert.equal(sha(old),original[pins.test])
assert.equal(sha(host),'ec3698a99b01d1c6524917e3342c70f653506d7b13c0cc9814f253b4599770ef')
assert.equal(sha(fixture),'490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6')
assert.equal(pins.driver,sha(old))
assert.equal(pins.proof,sha(old+host))
const anchor='    const record={n,label,p:p.toArray(),'
assert.equal(old.split(anchor).length,2)
const code=old.replace(anchor,[
'    const near6=(label==="outside-ramp"||label==="ramp-out")?collider.contactCollider(phys.capsule,.05):null;',
'    const support6=near6?{gap:near6.distance,normalY:near6.normal1.y,normalDot:new V(0,1,0).applyQuaternion(board.quaternion).dot(near6.normal1),',
'      topLocal:new V().copy(near6.point1).sub(board.position).applyQuaternion(board.quaternion.clone().invert()).toArray(),',
'      half:board.scale.toArray().map(x=>x*.5),offset:k.offset(),enabled:collider.isEnabled()&&!collider.isSensor(),',
'      capsuleDelta:new V().copy(phys.capsule.translation()).sub(p).toArray()}:null;',
'    const record={support6,n,label,p:p.toArray(),'
].join('\n'))
mkdirSync(out)
const put=(n,b)=>writeFileSync(join(out,n),b,{flag:'wx',mode:0o600})
put('yard.mjs',code)
put('host.ts',host)
put('input.json',fixture)
execFileSync(process.execPath,['--check',join(out,'yard.mjs')])
const meta={...pins,base:sha(old),driver:sha(code),proof:sha(code+host)}
put('pins.json',JSON.stringify(meta,null,2)+'\n')
console.log(meta)
