import assert from 'node:assert/strict'
import {run} from './observer68.mjs'
await run('empty',{},async({report,page,mark,wait,drag,safe,flush})=>{
 const spawn=await mark('spawn')
 assert.equal(report.initial.count,0)
 assert.equal(spawn.quality,'高')
 assert.equal(spawn.region,'风语草原')
 assert(spawn.ground&&!spawn.busy)
 const tour=page.locator('dialog[open] details[data-m04-tour="m04-six-walks"]')
 const menu=async()=>{
  await page.keyboard.press('KeyM')
  await tour.waitFor({state:'attached'})
  if(!await tour.evaluate(d=>d.open))await tour.locator('summary').click()
  return await tour.evaluate(d=>({
   title:document.querySelector('#title').textContent,open:d.open,summary:d.querySelector('summary').textContent,
   options:[...d.querySelectorAll('button')].map(b=>b.textContent),
   layers:[...document.querySelectorAll('#layerNav [data-layer]')].map(b=>[b.dataset.layer,b.disabled]),
   atlas:!!document.querySelector('#atlas')?.getClientRects().length,
   travel:document.querySelector('#wayFast')?.disabled===false,
   index:document.querySelector('#chartIndex')?.disabled===false
  }))
 }
 const close=async()=>{if(await page.locator('dialog[open]').count())await page.keyboard.press('Escape')}
 const picked=await safe('map-and-tour',async()=>{
   report.map=await menu()
   await tour.locator('button').filter({hasText:'风梳双岩'}).click()
   await page.waitForFunction(()=>!document.querySelector('dialog').open&&document.querySelector('#route').textContent.includes('沿草坡往双岩'))
   await mark('guided')
   return true
 })
 await close()
 await safe('walk',async()=>{
   const before=await mark('beforeWalk')
   await page.keyboard.down('KeyS')
   try{await wait(s=>s.n-before.n>=48)}finally{await page.keyboard.up('KeyS')}
   const released=await mark('release')
   await wait(s=>s.n>=released.n+24)
   const end=await mark('walk')
   assert(Math.hypot(end.xyz[0]-before.xyz[0],end.xyz[2]-before.xyz[2])>1)
 })
 await safe('view',async()=>{
   report.drag=await drag(-96)
   const after=await mark('drag')
   await wait(s=>s.n>=after.n+12)
 })
 await safe('attack',async()=>{
   const pre=await mark('beforeZ')
   await page.keyboard.press('KeyZ')
   await wait(s=>s.n>pre.n&&/slash|lunge|cut|heavy|thrust|chase/i.test(s.action+' '+s.anim),72)
   const hit=await mark('attack')
   await wait(s=>s.n>=hit.n+36&&s.ground)
   await mark('recovered')
 })
 if(picked)await safe('end-tour',async()=>{
   report.revisit=await menu()
   await tour.locator('button').filter({hasText:'结束指引'}).click()
   await page.waitForFunction(()=>!document.querySelector('dialog').open&&!document.querySelector('#route').textContent.includes('双岩'))
   await mark('ended')
 })
 await close()
 await safe('preferences',async()=>{
   await page.keyboard.press('Escape')
   await page.locator('dialog[open] #quality').waitFor({state:'attached'})
   report.settings=await page.evaluate(()=>({
     title:document.querySelector('#title').textContent,
     quality:document.querySelector('#quality').selectedOptions[0].text,
     adaptive:document.querySelector('#adaptive').checked,
     controls:['choosePack','importSave','exportSave','c03-skill-mode'].map(k=>{const b=document.getElementById(k);return [k,!!b&&!b.hidden,!b?.disabled]})
   }))
   await page.locator('dialog[open] #close').click()
   await page.waitForFunction(()=>!document.querySelector('dialog').open)
 })
 await close()
 const q=await mark('afterMenu')
 await wait(s=>s.n>=q.n+12)
 await mark('final')
 await flush()
})
