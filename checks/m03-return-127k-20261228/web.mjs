// Use the unmodified K launcher in an isolated temporary directory.
// The only starting state is the same pinned synthetic v2 fixture as the native host.
import assert from 'node:assert/strict'
import {mkdirSync,mkdtempSync,readFileSync as read,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
const sha=b=>createHash('sha256').update(b).digest('hex')
const [browser,input,out]=process.argv.slice(2)
assert.equal(sha(read(browser)),'78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121')
assert.equal(sha(read(input)),'490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6')
const launcher=join(process.cwd(),'play.mjs')
const {chromium}=createRequire(launcher)('./runtime/index.js')
const game=await import(pathToFileURL(launcher))
const entry=game.validate(),source=JSON.parse(read(input))
source.position={region:'windstars.base.site.meadow',layer:'L0',xyz:[-86.00006866455078,-8.985643192127576,-202.43472290039062],yaw:0}
source.prefs.quality=2
const name='windstars.save.2',value=JSON.stringify(source),origin=new URL(game.entry).origin
const directory=mkdtempSync(join(tmpdir(),'ws-m03-')),args=['--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-audio-output','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
mkdirSync(out)
const pre=await chromium.launchPersistentContext(join(directory,'Profile'),{executablePath:browser,headless:true,chromiumSandbox:false,offline:true,serviceWorkers:'block',args})
try{
  await pre.setStorageState({cookies:[],origins:[{origin,localStorage:[{name,value}]}]})
}finally{await pre.close()}
const viewport={width:960,height:600}
const {page,ctx,errors,seen,fresh}=await game.openWorld({test:{directory,browser,viewport,args}})
try{
  const ui=s=>page.locator(s)
  const snap=async file=>{await page.screenshot({path:join(out,file+'.jpg'),type:'jpeg',quality:89,timeout:155000})}
  const info={launcher:sha(read(launcher)),manifest:game.expected,entries:entry.length,viewport,fresh,controls:[],errors}
  assert.equal(fresh,false)
  console.log('ready',await ui('#route').textContent())
  await page.keyboard.press('m')
  await ui('#wayNavigate').waitFor({timeout:105000})
  info.title=await ui('#title').innerText()
  console.log('map',info.title,await ui('#wayList').innerText())
  assert.match(info.title,/L0.*9 m/)
  assert.equal(await ui('#wayNavigate').getAttribute('aria-pressed'),'true')
  const tour=ui('#wayList details[data-m04-tour="m04-six-walks"]')
  assert.notEqual(await tour.getAttribute('open'),null)
  const option=tour.locator('button').filter({hasText:'松岭南站'})
  assert.equal(await option.count(),1)
  await option.scrollIntoViewIfNeeded({timeout:105000})
  info.controls.push('M','步行导航',await tour.locator('summary').innerText(),await option.innerText())
  assert.equal(await ui('#wayClear').isDisabled(),true)
  await snap('map')
  await option.click({timeout:105000})
  await page.waitForFunction(()=>document.querySelector('#route')?.textContent?.includes('出梯'),null,{timeout:105000})
  info.hud=await ui('#route').innerText()
  console.log('hud',info.hud)
  assert.match(info.hud,/↑ 出梯沿坡向北 · 6 m/)
  await page.mouse.move(12,12)
  await snap('hud')
  await ui('#map').click({timeout:105000})
  assert.equal(await ui('#wayClear').isEnabled(),true)
  await ui('#wayClear').click({timeout:105000})
  assert.equal(await ui('#wayClear').isDisabled(),true)
  info.controls.push('星图','清除导航')
  info.reselect=await option.isVisible()
  assert(info.reselect)
  const state=(await ctx.storageState()).origins.find(o=>o.origin===origin).localStorage
  info.oldUnchanged=state.find(e=>e.name===name)?.value===value
  assert(info.oldUnchanged)
  assert.deepEqual(errors,[])
  info.seen=seen.size
  for(const file of ['map','hud'])info[file+'Sha256']=sha(read(join(out,file+'.jpg')))
  info.quality=await ui('#quality').evaluate(el=>el.selectedIndex)
  assert.equal(info.quality,2)
  writeFileSync(join(out,'web.json'),JSON.stringify(info,null,2)+'\n')
  console.log('PASS',info)
}finally{await ctx.close()}
