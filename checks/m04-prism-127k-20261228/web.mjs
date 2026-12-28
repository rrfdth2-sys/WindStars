// Use the unmodified K launcher in an isolated temporary directory.
// The only starting state is the same pinned synthetic v2 fixture with the native end-of-walk XZ, looking toward the shelf.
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
const expected={before:'22193dce2b0149bab0dddfdae34aab87594bb4accf87d2bc9199c978b362bc79',after:'59f0ee0644d5dc117f8b04b7627ac277ff02cc2263f1fc4445f28dd59672cd91'}
assert.equal(game.expected,expected[which])
source.position={region:'windstars.base.network.prism-atrium',layer:'L-1',xyz:[6.16,0,3.82],yaw:2.62}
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
  await page.mouse.move(350,245)
  await page.mouse.wheel(0,-680)
  await page.keyboard.press('h')
  await ui('body.hidden').waitFor({state:'attached',timeout:90000})
  await snap(which)
  console.log('CAPTURE',which)
  info.controls.push('wheel -680','H')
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

