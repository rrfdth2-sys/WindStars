// Same legacy fixture as M02-64. Never supply a live player's profile.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {resolve,join} from 'node:path'
import {sha,run,work} from './observer68.mjs'
const [seedFile,extraFile,phase]=process.argv.slice(5)
assert(['station','resume'].includes(phase))
function fixture(name,digest){
 const b=read(resolve(name));assert.equal(sha(b),digest)
 return JSON.parse(b)
}
const old=fixture(seedFile,'490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6')
const extra=fixture(extraFile,'c64ae69d60628d943c991247f6f513e050419756c9abcebb6309933e3f856ed0')
old.position={region:'windstars.base.site.silver',layer:'L0',xyz:[49.5,19.589317319238802,-182.057755],yaw:0}
const key='windstars.save.2',copy=Object.fromEntries([
 [key,old],['wind-stars-v1',{open:[0,1],found:[5,20]}],['windstars.backup.pre2',{open:[0],found:[5]}],
 ['windstars.backup.import',old],['windstars.u01-g-copy-v2.'+key,old],['windstars.u01-g-ridge-link-copy-v2.'+key,old],
 ['windstars.m02-coach47.windstars.u01-g-m02-unified-copy-v2.'+key,extra],
 ['windstars.u01-g-jade-mirror-copy-v2.'+key,extra]
].map(([k,v])=>[k,JSON.stringify(v)]))
assert.equal(sha(JSON.stringify(Object.entries(copy))),'aefb32a4f6eceb5d4a1c2602a654a16ec7e77aed68d774a9258c15e665ae70dc')
const dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]))
const station=[-94.55598900613522,29.0568,-194.12351106938866]
await run(phase,copy,async({report,page,mark,wait,drag,safe,flush})=>{
 const initial=await mark('entry')
 assert.equal(report.initial.exact,8)
 assert.equal(initial.quality,'高')
 const valid=s=>s.call&&!s.board&&!s.busy&&s.ground&&s.capsule&&s.tide?.[1]&&s.tide[2]==='brake'&&
   !s.tide[0]&&!s.tide[3]&&dist(s.xyz,station)<1.36&&Math.abs(s.stock[1]-1.8)<1e-9&&s.stock[2]===0
 await wait(valid)
 const ready=await mark('ready')
 async function saveMenu(){
   await page.keyboard.press('Escape')
   await page.locator('dialog[open] #quality').waitFor({state:'attached'})
   await page.locator('dialog[open] #close').click()
   await page.waitForFunction(()=>!document.querySelector('dialog').open)
   const time=await page.evaluate(()=>document.querySelector('#world').__p0SealedRead().steps)
   await wait(s=>s.n-time>=18&&s.ground)
 }
 if(phase==='station'){
   // One small step along the deck. Look angle and changed feet distinguish the new save from its seed.
   report.drag=await drag(-141)
   await page.keyboard.down('ControlLeft')
   try{
     await page.keyboard.down('KeyW')
     try{await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>done(true))))}
     finally{await page.keyboard.up('KeyW')}
   }finally{await page.keyboard.up('ControlLeft')}
   const moved=await mark('released')
   await wait(s=>s.n-moved.n>=48&&s.ground)
   const settled=await mark('settled')
   assert(valid(settled))
   await saveMenu()
   const saved=await mark('saved')
   assert(valid(saved))
   assert(saved.saved?.position&&Math.abs(saved.saved.position.yaw)>.2)
 }else{
   const last=JSON.parse(read(join(work,'station.json'))).marks.at(-1)
   const diff=dist(last.xyz,ready.xyz)
   report.deltaFromLastM=diff
   assert(diff<.12)
   assert.deepEqual(report.initial.initial.position.region,last.saved.position.region)
   assert.equal(report.initial.initial.position.layer,last.saved.position.layer)
   assert.equal(report.initial.initial.position.yaw,last.saved.position.yaw)
   assert(dist(report.initial.initial.position.xyz,last.saved.position.xyz)<.1)
   await wait(s=>s.n-ready.n>=48&&valid(s))
   await mark('stableCold')
 }
 const click=async key=>{
   const box=await page.evaluate(k=>{
     const b=document.querySelector('#m02-rail-controls [data-m02="'+k+'"]')
     if(!b||b.hidden||b.disabled)throw Error('control unavailable '+k)
     const {x,y,width,height}=b.getBoundingClientRect()
     if(!b.contains(document.elementFromPoint(x+width/2,y+height/2)))throw Error('occluded '+k)
     return {x,y,width,height,label:b.textContent}
   },key)
   assert(box.width>=44&&box.height>=44)
   report[key]=box
   await page.mouse.click(box.x+box.width/2,box.y+box.height/2)
 }
 await click('call')
 await wait(s=>s.tide?.[0]&&s.stop&&!s.board&&s.stock[1]>1.865&&s.stock[2]>.10,125)
 const moved=await mark('departed')
 if(phase==='station'){
   // Stop well before the shaft. Normal close on safe ground after this user-initiated brake.
   await click('stop-tide')
   await wait(s=>!s.tide?.[0]&&s.tide?.[3]==='user-stop'&&s.stock[2]===0,160)
   const halt=await mark('halt')
   await wait(s=>s.n-halt.n>=48&&s.ground&&s.stock[2]===0)
   await saveMenu()
   const done=await mark('savedAtHalt')
   assert(!done.board&&!done.call&&!done.busy&&done.ground&&done.capsule)
   assert(done.stock[1]>1.86&&done.stock[2]===0)
 }else{
   await wait(s=>s.n-moved.n>=12&&s.tide?.[0]&&s.stock[1]>moved.stock[1],125)
   await mark('requestedAgain')
 }
 await flush()
})
