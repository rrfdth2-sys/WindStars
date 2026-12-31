// Optional same-input side-by-side check on both hashed entries. Extend only the test driver.
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const arm=process.argv[6]
assert(['A','B','C'].includes(arm))
let s=readFileSync(new URL('./native.mjs',import.meta.url),'utf8')
assert.equal(createHash('sha256').update(s).digest('hex'),'9b99afb0c4a09b1abc14757fb4b9e80f599880b06eedcf38343cf4adccb48923')
function once(what,value){assert.equal(s.split(what).length,2);s=s.replace(what,()=>value)}
if(arm==='B')once('6bf56cd26161375d8fbbfcbf34aab4aa3840d99fbbf3ca4c554be9e2f20e3004','ab14f4a36fe823cc138c295daa345822eb1cd24d8822a0bbe83a81cff5fe1403')
if(arm==='B'){
 const dom=readFileSync(process.argv[2]+'/dom.json','utf8')
 assert.equal(createHash('sha256').update(dom.replace('./assets/index-BtfiJCKx.js','./assets/index-CpMJfTBK.js')).digest('hex'),'4b972c80a74457a3d6d01ea0dd9009a2aab235ae5c06b1e3b87b3c6ca739d4ae')
 once('4b972c80a74457a3d6d01ea0dd9009a2aab235ae5c06b1e3b87b3c6ca739d4ae','4811ac674ed9458d7233ad483bf6dfc65a1cb37c2f37f99afac11f6af60a4053')
}
if(arm==='C'){
 const dom=readFileSync(process.argv[2]+'/dom.json','utf8')
 assert.equal(createHash('sha256').update(dom.replace('./assets/index-DgaoxjOy.js','./assets/index-CpMJfTBK.js')).digest('hex'),'4b972c80a74457a3d6d01ea0dd9009a2aab235ae5c06b1e3b87b3c6ca739d4ae')
 once('4b972c80a74457a3d6d01ea0dd9009a2aab235ae5c06b1e3b87b3c6ca739d4ae','842e22cbb2828b204bc09e02ec445bb6157362cda9c5c7d84260ada5358280e5')
 once('6bf56cd26161375d8fbbfcbf34aab4aa3840d99fbbf3ca4c554be9e2f20e3004','d868ce003f0f09ebbc16498b1abc99eeb7d0d7f277a148fd0222af292ea8135e')
}
once("['edge','clear','switch']","['edge','clear','approach','roster']")
once(" if(route==='edge'){",`
 if(route==='roster'){
 // Terminal census only. Enumeration triggers conservative wake. Never mix it into a gameplay run.
 const prior=seal(),note0=[prior.fallback,prior.active,prior.steps,prior.buffers]
 const world=phys.world
 const sceneShapes=[],target=[],repr=v=>[v.x,v.y,v.z]
 world.forEachCollider(c=>{
  const t=c.shapeType(),p=repr(c.translation()),q=c.rotation(),fixed=c.parent()?.isFixed()??true
  const half=t===1?repr(c.halfExtents()):null
  const descriptor=[p,[q.x,q.y,q.z,q.w],t,half,fixed,c.isEnabled(),c.isSensor(),c.collisionGroups(),c.solverGroups()]
  const inBox=t===1&&Math.abs(p[0]+2.8)<.25&&Math.abs(p[1]-18.3676)<.002&&Math.abs(p[2]-114.59)<.25
  const inMesh=t===6&&Math.abs(p[0]+3)<.001&&Math.abs(p[1]-17.761)<.001&&Math.abs(p[2]-114)<.001
  if(fixed&&(process.argv[6]==='C'?inMesh:inBox))target.push(descriptor)
  else sceneShapes.push(descriptor)
 })
 assert.equal(target.length,1)
 const roster={stone:target[0],remaining:sceneShapes.length,signature:digest(J(sceneShapes))}
 const now=seal()
 const observation={arm:process.argv[6],note0,note1:[now.fallback,now.active,now.steps,now.buffers],roster}
 put(['roster',observation])
 write(join(out,'roster.json'),J(observation,null,1)+'\\n',{flag:'wx'})
 console.log("Census",roster.remaining,roster.signature)
 return
 }
 if(route==='approach'){
  // Unchanged 0.85 s normal gait, jump, hold for 4 ticks, stick off at 60 ticks.
  // All input instants are fixed independently of the action or contact observed.
  mark('west')
  axis=thumb(-.65,0)
  await advance(51)
  mark('west-jump')
  await tap('jump',4)
  await advance(5)
  up(axis)
  await advance(122)
  mark('return')
  axis=thumb(.8,0);await advance(30);up(axis)
  await advance(36)
  mark('return-attack')
  await tap('attack',2)
  await advance(52)
 }else if(route==='edge'){`)
once("const record={route,","const record={route,arm:process.argv[6],")
await import('data:text/javascript;base64,'+Buffer.from(s).toString('base64'))
