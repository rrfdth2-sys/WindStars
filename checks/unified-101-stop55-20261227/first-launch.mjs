// Exercise the bytes extracted from the archive. No profile seed and no writes to game state.
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write,mkdirSync,existsSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
process.umask(0o077)
const [gameDir,unused,out]=process.argv.slice(2).map(s=>resolve(s))
assert(gameDir===unused&&out&&!existsSync(out))
const hash=data=>createHash('sha256').update(data).digest('hex')
const boot=join(gameDir,'play.mjs'),raw=JSON.parse(read(join(gameDir,'web.receipt.json')))
assert.equal(hash(read(boot)),raw.launcher)
assert.equal(raw.launcher,'1518cf34d25f0d1db6e9bcf5dd319145723e844348251a3c3d5e44ad02d9de5e')
assert.equal(raw.web.sha256,'8f4c748acd67bd7522f91d62f39583c7ceb607a872567e5d756787d5d4c99712')
const game=await import(pathToFileURL(boot))
const viewport={width:576,height:336}
const args=['--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding',
 '--disable-audio-output','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
mkdirSync(out)
const {page,ctx,fresh,errors,seen}=await game.openWorld({high:true,test:{directory:out,browser:process.env.CHROMIUM_BIN,viewport,args}})
const info={status:'PARTIAL',source:raw.source,web:raw.web.sha256,launcher:raw.launcher,entry:game.entry,
  launcherPath:'openWorld high from extracted ZIP, test browser and isolated profile',fresh,seeded:false,viewport,version:ctx.browser().version(),
  screens:{},errors,deviceFPS:'NOT RUN',android:'NOT RUN'}
const save=()=>write(join(out,'first.json'),JSON.stringify(info,null,2)+'\n')
async function screen(id){
 const buf=await page.screenshot({path:join(out,id+'.png'),timeout:55000})
 info.screens[id]=hash(buf)
}
async function state(){
 return page.evaluate(()=>{
  const q=k=>document.querySelector(k),c=q('#world'),d=c.dataset,p=c.__p0SealedRead(),g=c.__p0Guard53(),h=c.c03ReadOnly
  const gl=c.getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info'),s=JSON.parse(d.m02TideShaft),owner=JSON.parse(d.m02Unified)
  return {step:p.steps,active:p.active,ground:h.grounded,busy:h.busy,pose:h.p,bones:h.bones,clips:h.clips.length,phase:d.m02RidePhase,
   rigQuality:q('#quality').selectedIndex,quality:q('#quality').selectedOptions[0].text,adaptive:q('#adaptive').checked,
   viewport:[innerWidth,innerHeight],canvas:[c.width,c.height],offline:!navigator.onLine&&!navigator.serviceWorker?.controller,
   render:gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER),lost:gl.isContextLost(),
   buffers:p.buffers,guard:g.fallbacks,fallback:p.fallback,vehicles:g.vehicles,lifts:g.lifts,
   authority:owner.authority,noPublic:s.noPublicRouting,closed:s.closedPort,routable:JSON.parse(d.m02RecoveredForge).routable,
   sliders:document.querySelectorAll('[data-m02="speed"]').length,route:q('#route').textContent,
   motion:c.__p0Motion83().revokes||c.__p0Motion83().refused,cabin:c.__p0Cabin85().failure,
   originalKeys:['windstars.save.2','wind-stars-v1','windstars.backup.pre2','windstars.backup.import',
    'windstars.u01-g-copy-v2.windstars.save.2','windstars.m02-through.windstars.save.2'].filter(k=>localStorage.getItem(k)!==null).length,
   candidateKeys:Object.keys(localStorage).filter(k=>k.startsWith('windstars.u01-g-m02-unified-copy-v2.')).length}
 })
}
const ticks=async n=>page.waitForFunction(x=>document.querySelector('#world').__p0SealedRead().steps>=x,n,{timeout:75000})
const details=page.locator('dialog[open] details[data-m04-tour="m04-six-walks"]')
async function tour(){
 await page.keyboard.press('m')
 await details.waitFor({state:'visible',timeout:40000})
 await details.locator('summary').click({timeout:40000})
 return details.locator('summary').innerText()
}
try {
 assert(fresh&&page.url()===game.entry&&['index.html','liora.glb','scenery.glb'].every(k=>seen.has(k)))
 page.setDefaultTimeout(55000)
 await page.evaluate(()=>{
   const inputs=[]
   Object.defineProperty(window,'firstInputs',{value:inputs})
   for(const type of ['keydown','keyup','click'])document.addEventListener(type,e=>{
     const key=e.code||e.target.closest('summary,button')?.textContent?.slice(0,22)
     if(key)inputs.push([document.querySelector('#world').__p0SealedRead().steps,e.type,key,e.isTrusted])
   },true)
 })
 await ticks(36)
 info.start=await state(); console.log('spawn',JSON.stringify(info.start));save()
 await screen('grass')
 info.before=await tour()
 const first=details.locator('button').filter({hasText:'风梳双岩'})
 await first.waitFor({state:'visible'})
 info.choice=await first.innerText()
 await screen('menu')
 await first.click()
 await page.waitForFunction(()=>!document.querySelector('dialog').open&&document.querySelector('#route').textContent.includes('沿草坡往双岩'))
 info.chosen=await state();console.log('tour',info.before,info.choice,info.chosen.route);save()
 await screen('path')
 const begin=await state()
 await page.keyboard.down('s')
 try{await ticks(begin.step+18)}finally{await page.keyboard.up('s')}
 await ticks(begin.step+42)
 info.walk=await state()
 const d=info.walk.pose.map((x,i)=>x-begin.pose[i])
 info.distance=Math.hypot(d[0],d[2])
 info.during=await tour()
 await details.locator('button').filter({hasText:'结束指引'}).click()
 await page.waitForFunction(()=>!document.querySelector('dialog').open&&!document.querySelector('#route').textContent.includes('沿草坡往双岩'))
 info.finish=await state()
 info.inputs=await page.evaluate(()=>window.firstInputs)
 info.assets=seen.size
 console.log('finish',info.distance,info.during,info.inputs);save()
 for(const q of [info.start,info.chosen,info.walk,info.finish]){
    assert(q.ground&&!q.busy&&q.bones===65&&q.clips===28&&q.phase==='walk')
    assert(q.quality==='高'&&q.rigQuality===2&&q.offline&&q.render.includes('SwiftShader')&&!q.lost)
    assert(q.authority==='native-services-only'&&q.noPublic&&!q.routable&&q.closed==='m02.ridge-link.run.end')
    assert(q.vehicles===5&&q.lifts===2&&q.sliders===1&&q.buffers.length===2&&q.buffers.every(Boolean))
    assert(!q.motion&&!q.cabin&&!q.guard&&!q.fallback&&q.active>0&&q.active<7784)
    assert.equal(q.originalKeys,0)
 }
 assert(info.inputs.every(q=>q[3])&&info.inputs.some(q=>q[2]==='KeyS')&&info.inputs.filter(q=>q[1]==='click').length===4)
 assert(info.before.includes('六境游记')&&info.during.includes('风梳双岩')&&info.distance>.1&&info.distance<6)
 assert.equal(errors.length,0)
 info.status='PASS'
} catch(e){
 console.error(e)
 try{await screen('last');console.log('last',JSON.stringify(await state()),(await page.locator('body').innerText()).slice(-460))}catch{}
 throw e
} finally {
 await ctx.close()
 save()
}
assert(!errors.length)
console.log('PASS',info.assets,info.distance)
