// Original production launcher. Synthetic save in a fresh temporary profile.
// No app scripts, control hooks, camera writes, clock or render overrides.
import {mkdtempSync,mkdirSync,readFileSync as read,writeFileSync as write} from "node:fs"
import {tmpdir} from "node:os"
import {resolve,join} from "node:path"
import {createRequire} from "node:module"
import {createHash} from "node:crypto"
import {pathToFileURL} from "node:url"
import assert from "node:assert/strict"
const [browser,fixture,dest,mode]=process.argv.slice(2)
assert(['before','after','trial'].includes(mode))
const file=resolve('play.mjs'),m=await import(pathToFileURL(file))
const req=createRequire(file),{chromium}=req('./runtime/index.js')
const sha=b=>createHash('sha256').update(b).digest('hex')
const entries=m.validate()
assert.equal(entries.length,101)
assert.equal(sha(read(browser)),'78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121')
if(mode==='before')assert.equal(m.expected,'c1c06468ed700c272cf44f0e40394842025030c29c1a4ad5dbe8eb8e4fd59e06')
assert.equal(sha(read(fixture)),'0edee4906e9cc78689d691489b3a9a4e0a92e04051d8b9afb4c74ab5fb5d1809')
if(mode!=='before')assert.equal(m.expected,'a4ca0ad8662317219da5af69f9cfbc1b49299d58474346614fd7d92f8c83d05e')
const data=JSON.parse(read(fixture)),name='windstars.save.2'
assert(!data.position&&data.prefs.quality===2&&!data.prefs.adaptive&&data.clock.hour===10.35&&!data.clock.flow)
data.position={region:'windstars.base.site.mirror',layer:'L0',xyz:[-.5,1.55,3.5],yaw:0}
const value=JSON.stringify(data),origin=new URL(m.entry).origin,viewport={width:992,height:600}
const args=['--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-audio-output','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
mkdirSync(dest)
const directory=mkdtempSync(join(tmpdir(),'ws-m04-mirror-'))
const pre=await chromium.launchPersistentContext(join(directory,'Profile'),{executablePath:browser,headless:true,chromiumSandbox:false,offline:true,serviceWorkers:'block',args})
try{await pre.setStorageState({cookies:[],origins:[{origin,localStorage:[{name,value}]}]})}finally{await pre.close()}
const {page,ctx,errors,seen,fresh}=await m.openWorld({high:true,test:{directory,browser,viewport,args}})
try{
  const ui=s=>page.locator(s)
  const state=async()=>page.evaluate(()=>{
    const c=document.querySelector('#world'),el=id=>document.getElementById(id)
    const g=c.__p0Guard53?.(),s=c.__p0SolverRead?.()
    const r=c.c03ReadOnly,inter=el('context')
    return {context:inter?.hidden?'':inter?.innerText,p:r?.p,grounded:r?.grounded,renderer:r?.renderer,colliders:r?.colliders,bodies:r?.bodies,busy:r?.busy,ready:document.body.dataset.ready,route:el('route')?.innerText,quality:el('quality').selectedIndex,auto:el('adaptive').checked,hidden:document.body.classList.contains('hidden'),
        viewport:[innerWidth,innerHeight],canvas:[c.width,c.height],online:navigator.onLine,steps:s?.steps,restored:s?.restored,bypass:s?.bypass,fallback:g?.fallbacks}
  })
  const info={mode,manifest:m.expected,fixture:sha(read(fixture)),position:data.position,viewport,fresh,entries:entries.length,errors,states:[],input:[]}
  const snap=async label=>{const bytes=await page.screenshot({path:join(dest,label+'.jpg'),type:'jpeg',quality:93,timeout:300000})
    console.log('IMAGE',label,bytes.length,sha(bytes));info[label]=sha(bytes)}
  const observe=async()=>{const s=await state();info.states.push(s);console.log('UI',JSON.stringify(s));assert.equal(s.quality,2);assert(!s.auto&&!s.online&&s.ready==='1');return s}
  await observe()
  await page.keyboard.press('h');info.input.push('KeyH')
  await ui('body.hidden').waitFor({state:'attached',timeout:90000})
  await snap('shore')
  await observe()
  page.setDefaultTimeout(240000)
  const press=async k=>{await page.keyboard.press(k);info.input.push(k)}
  const panel=ui('#wayList details[data-m04-lake="koi"]')
  const atlas=async()=>{
    await press('m')
    await ui('#wayNavigate').click()
    info.input.push('步行导航')
    await panel.waitFor({state:'visible'})
    const copy=(await panel.innerText()).replace(/\s+/g," ")
    console.log('MENU',copy)
    info.menus.push(copy)
    return copy
  }
  const choose=async word=>{
    await panel.getByRole('button',{name:word}).click()
    info.input.push(String(word))
    await ui('dialog[open]').waitFor({state:'detached'})
  }
  const untilSteps=async n=>{
    await page.waitForFunction(goal=>document.querySelector('#world').__p0SolverRead().steps>=goal,n,{timeout:270000})
  }
  const waitHint=async word=>{
    await page.waitForFunction(w=>document.getElementById('route').innerText.includes(w),word,{timeout:330000})
  }
  async function walk(goal,axis=0){
    const initial=await state()
    const path=[initial]
    for(let attempt=0;attempt<3;attempt++){
      const a=await state(),dir=Math.sign(goal-a.p[axis])
      if(Math.abs(goal-a.p[axis])<.57)break
      const key=axis===0?(dir>0?'d':'a'):(dir>0?'s':'w'),slow=attempt>0
      if(slow)await page.keyboard.down('Control')
      await page.keyboard.down(key);info.input.push((slow?'Ctrl+':'')+key+' down')
      const brake=goal-dir*(slow?.19:axis===0?.44:.37)
      try{
        let x=a.p[axis],step=a.steps
        do{
          const boundary=x+dir*.82
          await page.waitForFunction(({boundary,dir,brake,step,axis})=>{
            const c=document.querySelector('#world'),px=c.c03ReadOnly.p[axis]
            return (px-brake)*dir>=0||(px-boundary)*dir>=0||c.__p0SolverRead().steps>step+35
          },{boundary,dir,brake,step,axis},{timeout:180000})
          const q=await state()
          path.push(q);x=q.p[axis]
          console.log('WALK',key,q.steps,q.p.map(v=>v.toFixed(3)),q.route)
          assert(q.steps-step<52&&q.steps-a.steps<=183&&q.fallback===0&&!q.busy,'foot progress')
          step=q.steps
        }while((x-brake)*dir<0)
      }finally{
        await page.keyboard.up(key);if(slow)await page.keyboard.up('Control')
        info.input.push(key+' up')
      }
      await untilSteps((await state()).steps+30)
      path.push(await observe())
    }
    const end=await state()
    info.path.push(path.map(r=>({xyz:r.p,step:r.steps,grounded:r.grounded,busy:r.busy,fallback:r.fallback,route:r.route})))
    assert(end.grounded&&!end.busy&&Math.abs(goal-end.p[axis])<.78,JSON.stringify(end.p))
  }
  async function journey(){
    info.menus=[];info.path=[]
    await press('h')
    assert((await atlas()).includes('沿花岸看双鲤'))
    await choose(/沿花岸看双鲤/)
    await waitHint('西灯')
    await observe()
    await walk(-21.35)
    await walk(73.08,2)
    await waitHint('已看清双鲤')
    const west=await observe()
    assert(Math.hypot(west.p[0]+21.35,west.p[2]-73.08)<1.08&&Math.hypot(west.p[0]+24,west.p[2]-85)>11&&!west.context?.includes('风车'))
    info.west=west.p
    await snap('watch')
    const offer=await atlas()
    assert(offer.includes('朱鲤追霞')&&offer.includes('青鲤逐浪'))
    await snap('choice')
    const cold=mode==='trial'
    await choose(cold?/青鲤逐浪/:/朱鲤追霞/)
    await waitHint('月顶')
    const now=await observe()
    await untilSteps(now.steps+37)
    await snap('orbit');await observe()
    await waitHint('东灯收小记')
    await observe();await snap('crown')
    await walk(75.1,2)
    await walk(-15.5)
    const done=await atlas()
    assert(done.includes('已收录')&&done.includes(cold?'青鲤捎来':'朱鲤衔来'))
    await snap('journal')
    await press('Escape')
    await ui('dialog[open]').waitFor({state:'detached'})
    await observe()
    assert(info.states.every(r=>r.colliders===19623&&r.bodies===627&&r.fallback===0&&r.steps===r.restored&&r.bypass===0&&r.busy===false))
    info.completed=cold?'青鲤':'朱鲤'
  }
  if(mode!=='before')await journey()
  const state2=(await ctx.storageState()).origins.find(o=>o.origin===origin).localStorage
  info.syntheticUnchanged=state2.find(i=>i.name===name)?.value===value
  info.loaded=seen.size;assert(info.syntheticUnchanged&&!fresh);assert.deepEqual(errors,[])
  write(join(dest,'web.json'),JSON.stringify(info,null,1)+'\n');console.log('PASS',mode)
}catch(error){
 console.error(await page.evaluate(()=>({route:document.getElementById("route")?.innerText,menu:document.querySelector("[data-m04-lake]")?.innerText,p:document.querySelector("#world")?.c03ReadOnly?.p})).catch(()=>({})))
 await page.screenshot({path:join(dest,"stop.jpg"),type:"jpeg",quality:89,timeout:80000}).catch(()=>{})
 throw error
}finally{await ctx.close()}
