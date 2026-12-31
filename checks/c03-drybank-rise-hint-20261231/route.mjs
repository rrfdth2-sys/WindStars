// Shortened, paired HUD gate. Baseline and candidate go through the same original input code.
import {readFileSync as read} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
let s=read(process.argv[7],'utf8')
assert.equal(createHash('sha256').update(s).digest('hex'),'b752e526df77b1225f50cbecc97537131f59649aca950e1f10fd72657c8a27de')
const arm=process.argv[8]
assert(['A','B'].includes(arm))
const sub=(a,b)=>{assert.equal(s.split(a).length,2);s=s.replace(a,()=>b)}
if(arm==='B'){
 sub('8eaa0f4a3757def19ce2765f142e0bc034b0d5a44de855d8df55ef3c0a7a141a','1ac0cf826b602236006013124bd72156c41d48a3d6c06f972a3771ff3ec1dde2')
 sub('34267cc88a3c14bd32276e876be7d350b503556814c215638df50d0540e6d145','b3086ab6c10fe5ea023a94eb9ebd0266036d624c38b033d17b0dcc24f81594dc')
 sub('574e2a40605c3647f4a923c9104b78c85f83a2d3c0a764126ae6c4fca6fe28ee','b57d76fc20b0855a1d49e38128984641fc9e43a24fd1d39bd770af45f0009a0c')
 sub('42fb21e8c92f15e023248c3151ecbd667f4f5478672e839b62752490dc49158b','0b86220c71bcb353bb53eedcd62c7ff78661a7578f86d9e3589ab56127aa6633')
}
const i=s.indexOf(" mark('walk-in')"),j=s.indexOf("`+s.slice(j)",i)
assert(i>0&&j>i)
s=s.slice(0,i)+`
 const observe=label=>{
  const hud=['run','jump','en','route','context'].map(k=>el(k).textContent)
  put(['edge',step(),label,+game.swim,+game.ascendInWater,...hud])
  mark(label)
 }
 const pressUntil=async(button,cond,limit)=>{
   const id=down(button)
   try{await until(cond,limit)}finally{up(id)}
 }
 observe('dry-left')
 axis=thumb(0,1)
 try{
  await until(()=>game.swim,90)
  observe('shallows')
  await until(()=>game.p.z<53.9,56)
 }finally{up(axis)}
 await advance(4)
 assert(game.swim&&!game.ascendInWater)
 observe('dive')
 await pressUntil('run',()=>game.p.y< -1.31,55)
 await advance(4)
 assert(game.swim&&game.ascendInWater)
 observe('rise')
 await pressUntil('jump',()=>!game.ascendInWater,65)
 assert(game.swim)
 observe('returned-to-shallow')
 await advance(5)
 assert(game.swim&&!game.ascendInWater)
 observe('swim-back')
 axis=thumb(0,-1)
 try{
  await until(()=>game.p.z>54.18&&game.swim&&!game.ascendInWater,116)
  observe('surface-jump')
  await tap('jump',2)
  observe('jump-edge')
  await until(()=>!game.swim&&feet()&&game.p.y>.04,120)
  observe('shore')
 }finally{up(axis)}
 await stable(55)
 assert(!game.swim&&game.p.y>0)
 checkpoint('ashore')
 observe('dry-right')
`+s.slice(j)
await import('data:text/javascript;base64,'+Buffer.from(s).toString('base64'))
