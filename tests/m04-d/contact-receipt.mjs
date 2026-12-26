// Supplemental S14 contact attribution. Never turns a pressure-test failure into a pass.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {join} from 'node:path'
const [dir,dest]=process.argv.slice(2)
assert(dir&&dest)
const get=p=>JSON.parse(read(join(dir,p+'.json')))
const seam=get('seam26'),post=get('post26')
const hash=p=>createHash('sha256').update(read(p)).digest('hex')
const sources=Object.fromEntries(['src/cartography/m02-world-ride.ts','src/physics.ts','src/game.ts',
  'tests/m04-d/ridge-pause.mjs','tests/m04-d/sign-contact.mjs'].map(p=>[p,hash(p)]))
assert(seam.world===post.world&&seam.build===post.build)
assert.equal(seam.rows.length,18)
const centered=seam.rows.filter(x=>x.side===0&&x.speed===.82&&[-.85,1.1].includes(x.stop))
assert(centered.length===4&&centered.every(r=>r.status==='PASS'))
const holds=seam.rows.filter(x=>x.status==='HOLD')
assert(holds.length>0)
const stressFirst=holds.flatMap(x=>x.faults).find(f=>f[8]==='climb')
assert(stressFirst&&stressFirst[9]===1)
assert(post.rows[0].side===0&&post.rows[0].hits.length===0)
assert(post.rows[1].hits.some(h=>h.wall&&post.rows[1].climbs.some(c=>c.tick===h.tick+1&&c.beforeWall)))

const proof={lane:'M04-D',layer:'L0',world:seam.world,build:seam.build,status:'HOLD',sources,
 collisionOwner:'M02 S14 station-sign',characterOwner:'Adventure and original Rapier controller',
 changes:{geometry:0,lights:0,collision:0,drawCalls:'NOT RUN',screens:'NOT RUN',android:'NOT RUN'},
 pressure:{scope:seam.scope,trace:seam.trace,ticks:seam.ticks,total:seam.rows.length,holds:holds.length,
   status:'HOLD',seam:seam.nose,axis:seam.axis,reference:'along positive downhill, side positive towards track, metres',
   rows:seam.rows.map(r=>({direction:r.direction,stop:r.stop,side:r.side,stride:r.speed,status:r.status,
      ticks:r.ticks,notOnFoot:r.notOnFoot,maxBurst:r.maxBurst,standRefusals:r.blocked,maxFoot:r.maxFoot,headMin:r.headMin})),
   fields:seam.fields,firstClimb:stressFirst,contact:post}}
write(dest,JSON.stringify(proof,(_,v)=>typeof v==='number'?+v.toFixed(9):v,2)+'\n',{flag:'wx'})
console.log('HOLD',holds.length,'of',seam.rows.length,'pressure legs. Centered rest samples passed',centered.length)
