// DryBank high. Reuse the exact prior CPUOnly host, untrusted events on the existing controls.
// A single session, one marker, no injected state or fabricated trusted clicks.
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const prev=process.argv[6]
let s=readFileSync(prev,'utf8')
assert.equal(createHash('sha256').update(s).digest('hex'),'9b99afb0c4a09b1abc14757fb4b9e80f599880b06eedcf38343cf4adccb48923')
const substitute=(a,b)=>{assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b)}
substitute("['edge','clear','switch']","['lake']")
substitute('9040000a2119be6af4e44487781c897398890d60aab8d9d20800bdeac1a523b3','34267cc88a3c14bd32276e876be7d350b503556814c215638df50d0540e6d145')
substitute('df1be56ee50f45b8656c6f781482c472be0a85fb7af144b202ec68acb158e72e','574e2a40605c3647f4a923c9104b78c85f83a2d3c0a764126ae6c4fca6fe28ee')
substitute('6bf56cd26161375d8fbbfcbf34aab4aa3840d99fbbf3ca4c554be9e2f20e3004','42fb21e8c92f15e023248c3151ecbd667f4f5478672e839b62752490dc49158b')
substitute('4b972c80a74457a3d6d01ea0dd9009a2aab235ae5c06b1e3b87b3c6ca739d4ae','8eaa0f4a3757def19ce2765f142e0bc034b0d5a44de855d8df55ef3c0a7a141a')
substitute('a.p[1]>-2&&game.health>0','a.p[1]>-6&&game.health===100')
substitute('CloudBrook 876 full boot','DryBank 876 full boot')
substitute('const originalFetch=globalThis.fetch',`assert.equal(localStorage.length,0)
const originalFetch=globalThis.fetch`)
substitute(" const sample=()=>{",`
 const prefix='windstars.mirror-perf.127k.'
 const special=prefix+'windstars.u01-g-m02-unified-copy-v2.'
 const slot=special+'windstars.save.2',mirror=special+'wind-stars-v1'
 const fields=['visits','unlocked','stars','items','quests','enabled']
 let previous='',lastPose='',priorHUD=''
 const saved=(cause,force=false)=>{
  const keys=Array.from({length:localStorage.length},(_,i)=>localStorage.key(i))
  const wayKey='windstars.u01-g-copy-v2.wayfinding.1'
  const clean=keys.every(k=>[slot,mirror,wayKey,prefix+'m02-unified-yard.park.v1'].includes(k))
  const main=localStorage.getItem(slot),legacy=localStorage.getItem(mirror)
  assert(clean&&main&&legacy,'fresh scoped slot pair')
  const d=JSON.parse(main),now=digest(main),way=localStorage.getItem(wayKey)
  if(previous!==now||force){
   const progress=Object.fromEntries(fields.map(k=>[k,d[k].map(v=>digest(J(v)).slice(0,16)).sort()]))
   put(['store',step(),cause,now,digest(legacy),keys.length,clean,d.prefs.quality,d.prefs.adaptive,d.position?.layer,progress,way?digest(way):null])
   previous=now
  }
 }
 // pagehide calls the actual game's persistence handler in a fresh memory store.
 // No writes to gameplay fields or saves are issued by this observer.
 const checkpoint=label=>{window.dispatchEvent(new Event('pagehide'));saved(label,true)}
 const sample=()=>{`)
substitute("  last=row",`  last=row
  const mode=game.traversal.mode,anim=game.traversalAnim
  const depth=game.motion.depth,stance=a.pose
  const sol=canvas.__p0SolverRead(),yard=JSON.parse(canvas.dataset.m02UnifiedYard||'null')
  const safe=yard&&!yard.routeGrant&&yard.receiver.closed&&yard.receiver.bufferEnabled&&yard.receiver.bufferSolid&&!yard.receiver.authority&&!yard.receiver.donorMounted
  assert(safe)
  put(['medium',s.steps,+game.swim,+game.ascendInWater,+game.glide,+game.fly,+game.climb,mode,
   round(depth),anim?.strokePhase===undefined?null:round(anim.strokePhase),round(hero.spread??0),
   +phys.wall,+safe,sol.steps,sol.restored,sol.bypass,round(hero.actor.rotation.x),digest(J(bones.map(b=>b.quaternion.toArray().map(round)))).slice(0,12)])
  const hud=[el('run').textContent,el('jump').textContent,el('en').textContent,el('route').textContent]
  if(priorHUD!==J(hud)){priorHUD=J(hud);put(['hud',s.steps,...hud])}
  if(stance!==lastPose||s.steps%60===0){
   console.log('POSE',s.steps,stance,mode,...a.p.map(round),+game.swim,+game.ascendInWater,round(depth),hud[0],hud[1])
   lastPose=stance
  }
  saved('auto')`)
const i=s.indexOf(" if(route==='edge'){"),j=s.indexOf(" guardClear();mark('done')",i)
assert(i>0&&j>i)
s=s.slice(0,i)+`
 mark('before-map')
 checkpoint('start')
 const site='windstars.base.water.shallows'
 click('map')
 await tick()
 assert(dialog.open&&el('title').textContent.startsWith('自由传送'))
 const menu=el(site)
 assert(menu&&menu.isConnected&&!menu.disabled&&menu.textContent.includes('织藻浅滩')&&typeof menu.onclick==='function')
 put(['dest',step(),menu.id,menu.textContent,el('title').textContent,game.p.toArray().map(round)])
 click(site)
 assert(!dialog.open)
 const pos=()=>game.p.toArray().map(round)
 const landing=canvas.__p0SolverRead()
 put(['arrive',step(),pos(),el('toast')?.textContent??'',landing.steps,landing.restored,landing.bypass,seal().buffers])
 assert(landing.steps===13&&landing.restored===13&&!landing.bypass&&seal().buffers.every(Boolean))
 saved('land-request',true)
 console.log('ARRIVED',step(),...pos())
 ts=__snap().last
 mark('dry-bank')
 await stable(36)
 assert(!game.swim&&game.p.y>0&&Math.hypot(game.p.x-22.364,game.p.z-59.364)<.25)
 checkpoint('dry')
 mark('walk-in')
 axis=thumb(0,.58)
 await until(()=>game.swim,285)
 mark('swim-outbound')
 move(axis,0,1)
 await until(()=>game.p.z<51.8,173)
 up(axis)
 await advance(27)
 assert(game.swim&&!phys.grounded)
 checkpoint('surface')
 mark('dive')
 other=down('run')
 await until(()=>game.p.y< -1.82||phys.grounded,88)
 up(other)
 mark('neutral-depth')
 await advance(36)
 checkpoint('depth')
 if(game.swim&&game.ascendInWater){
  mark('rise')
  other=down('jump')
  await until(()=>!game.ascendInWater,75)
  up(other)
  await advance(20)
 }
 mark('swim-back')
 axis=thumb(0,-1)
 await until(()=>!game.swim&&phys.grounded,178)
 mark('walk-out')
 move(axis,0,-.58)
 await until(()=>game.p.z>=59.25,253)
 up(axis)
 await stable(55)
 assert(!game.swim)
 checkpoint('ashore')
 mark('walk-attack')
 axis=thumb(0,-.58);await advance(22);up(axis)
 await tap('attack',2);await wait('slash1',18)
 await idle(62);guardClear()
 checkpoint('after-slash')
 mark('jump-glide')
 // Continue away from the water. Two normal jump presses, then fold in air.
 axis=thumb(0,-.82);await advance(8)
 await tap('jump',2)
 await wait('air',25)
 await tap('jump',2)
 await wait('glide',20)
 await advance(15)
 await tap('jump',2)
 up(axis)
 await stable(130)
 mark('after-glide')
 axis=thumb(0,-.52);await advance(17);up(axis);await stable(45)
 checkpoint('final')
`+s.slice(j)
await import('data:text/javascript;base64,'+Buffer.from(s).toString('base64'))
