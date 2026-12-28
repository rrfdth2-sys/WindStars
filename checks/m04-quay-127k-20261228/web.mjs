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
const [browser,input,out,which,mode='full']=process.argv.slice(2)
assert.equal(sha(read(browser)),'78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121')
assert.equal(sha(read(input)),'490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6')
const launcher=join(process.cwd(),'play.mjs')
const {chromium}=createRequire(launcher)('./runtime/index.js')
const game=await import(pathToFileURL(launcher))
const entry=game.validate(),source=JSON.parse(read(input))
const before='8b9dba583514dd49f275ea385bf23f66282f9263ebbcdb74fa9223146bee26f4'
assert.equal(which==='before',game.expected===before)
assert(['before','after','lantern','return','spawn'].includes(which))
const sites={before:[4.60,0,3.55],after:[4.60,0,3.55],lantern:[-3.96,0,-4.6],return:[0,0,.8],spawn:[0,0,0]}
source.position={region:'windstars.base.site.'+(which==='spawn'?'meadow':'quay'),layer:'L0',xyz:sites[which],yaw:0}
source.prefs.quality=2
const name='windstars.save.2',value=JSON.stringify(source),origin=new URL(game.entry).origin
const directory=mkdtempSync(join(tmpdir(),'ws-m04-')),args=['--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-audio-output','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
mkdirSync(out)
const pre=await chromium.launchPersistentContext(join(directory,'Profile'),{executablePath:browser,headless:true,chromiumSandbox:false,offline:true,serviceWorkers:'block',args})
try{
  await pre.setStorageState({cookies:[],origins:[{origin,localStorage:[{name,value}]}]})
}finally{await pre.close()}
const viewport={width:960,height:600}
const {page,ctx,errors,seen,fresh}=await game.openWorld({test:{directory,browser,viewport,args}})
try{
  assert(['full','actions'].includes(mode))
  const ui=s=>page.locator(s)
  const snap=async file=>{await page.screenshot({path:join(out,file+'.jpg'),type:'jpeg',quality:90,timeout:215000})}
  const info={which,launcher:sha(read(launcher)),manifest:game.expected,entries:entry.length,viewport,fresh,controls:[],errors}
  assert.equal(fresh,false)
  console.log('ready',await ui('#route').textContent())

  info.ready=await ui('#route').innerText()
  info.position=source.position
  if(which==='before'||which==='after'){
    await snap(which)
    console.log('matching camera',which)
  }
  if(which==='after'&&mode==='full'){
    await page.keyboard.press('h')
    await ui('body.hidden').waitFor({state:'attached',timeout:120000})
    await snap('garden')
    await page.keyboard.press('h')
    await ui('body.hidden').waitFor({state:'detached',timeout:120000})
    info.controls.push('H • H')
  }
  await page.keyboard.press('m')
  await ui('#wayNavigate').waitFor({timeout:120000})
  info.title=await ui('#title').innerText()
  info.menu=await ui('#wayList').innerText()
  assert.equal(await ui('#wayNavigate').getAttribute('aria-pressed'),'true')
  if(which!=='spawn')assert.match(info.title,/L0.*3 m/)
  console.log(info.title,info.menu)
  if(which==='before')assert(!info.menu.includes('茶棚'))

  if(which==='after'){
    const tea=ui('#wayList details[data-m04-quay="lantern-tea"]')
    const choose=async text=>{
      const b=tea.locator('button').filter({hasText:text})
      assert.equal(await b.count(),1)
      await b.click({timeout:120000})
      await ui('#wayNavigate').waitFor({state:'hidden',timeout:120000})
      info.controls.push(text)
    }
    const cue=async text=>{
      await page.waitForFunction(s=>document.querySelector('#route')?.textContent?.includes(s),text,{timeout:180000})
      info.controls.push(await ui('#route').innerText())
      console.log('HUD',info.controls.at(-1))
    }
    const atlas=async()=>{
      await page.keyboard.press('m')
      await ui('#wayNavigate').waitFor({timeout:120000})
    }
    assert.match(info.menu,/六境游记 · 已访 0\/6/)
    await choose('看茶罐')
    await cue('地图答题')
    await atlas()
    info.riddle=await tea.innerText()
    console.log(info.riddle)
    assert.match(info.riddle,/两只青罐之间/)
    assert.equal(await ui('#wayClear').isEnabled(),true)
    if(mode==='full')await snap('riddle')
    await choose('一只')
    console.log('correct option clicked')
    await cue('从正门入棚')
    await atlas()
    await ui('#wayClear').click({timeout:120000})
    assert(await ui('#wayClear').isDisabled())
    assert.equal(await ui('#wayList').innerText(),info.menu)
    info.controls.push('清除导航')
  }
  const state=(await ctx.storageState()).origins.find(o=>o.origin===origin).localStorage
  info.originalUnchanged=state.find(e=>e.name===name)?.value===value
  assert(info.originalUnchanged)
  info.quality=await ui('#quality').evaluate(el=>el.selectedIndex)
  assert.equal(info.quality,2)
  assert.deepEqual(errors,[])
  info.seen=seen.size
  writeFileSync(join(out,'web.json'),JSON.stringify(info,null,1)+'\n')
  console.log('PASS',info)
}finally{await ctx.close()}
