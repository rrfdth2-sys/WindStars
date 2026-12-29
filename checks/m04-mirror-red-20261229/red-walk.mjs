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
assert(['trail','touch','desk','focus'].includes(mode))
const fromTrail=mode==='trail'
const touch=mode==='touch'
const file=resolve('play.mjs'),m=await import(pathToFileURL(file))
const req=createRequire(file),{chromium}=req('./runtime/index.js')
const sha=b=>createHash('sha256').update(b).digest('hex')
const entries=m.validate()
assert.equal(entries.length,101)
assert.equal(sha(read(browser)),'78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121')
assert.equal(sha(read(fixture)),'0edee4906e9cc78689d691489b3a9a4e0a92e04051d8b9afb4c74ab5fb5d1809')
assert.equal(m.expected,'c54de172de908bce1be7aa7ba975bd047b6fdd474ea946486b9885726df58984')
const data=JSON.parse(read(fixture)),name='windstars.save.2'
assert(!data.position&&data.prefs.quality===2&&!data.prefs.adaptive&&data.clock.hour===10.35&&!data.clock.flow)
// Pre-launch synthetic save. L0 origin meadow (0,18.279682575,115), lake (-15,.473215356,72).
data.position=!fromTrail?{region:'windstars.base.site.mirror',layer:'L0',xyz:[-.5,1.55,3.5],yaw:0}:
  {region:'windstars.base.site.meadow',layer:'L0',xyz:[-13,-10.7,-28.5],yaw:0}
const value=JSON.stringify(data),origin=new URL(m.entry).origin,viewport=touch?{width:844,height:390}:{width:992,height:600}
const args=['--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-audio-output','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
mkdirSync(dest)
const directory=mkdtempSync(join(tmpdir(),'ws-m04-koi-red-'))
const pre=await chromium.launchPersistentContext(join(directory,'Profile'),{executablePath:browser,headless:true,chromiumSandbox:false,offline:true,serviceWorkers:'block',args})
try{await pre.setStorageState({cookies:[],origins:[{origin,localStorage:[{name,value}]}]})}finally{await pre.close()}
const {page,ctx,errors,seen,fresh}=await m.openWorld({high:true,test:{directory,browser,viewport,args}})
try{
  const ui=s=>page.locator(s)
  const cdp=await ctx.newCDPSession(page)
  // A secondary DevTools session may start with default network conditions.
  // Apply the launcher's offline policy to this session too. The launcher's
  // exact local origin, manifest and per-request checks are still in force.
  const offline=async()=>{
    await ctx.setOffline(true)
    await cdp.send('Network.emulateNetworkConditions',{
      offline:true,latency:0,downloadThroughput:0,uploadThroughput:0
    })
  }
  await offline()
  if(touch){
    // Apply device capabilities before the game's own initial pointer queries.
    await cdp.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5})
    await offline()
    await page.reload({waitUntil:'domcontentloaded',timeout:240000})
    await page.waitForFunction(()=>document.body?.dataset.ready==='1',null,{timeout:720000})
    assert.equal(page.url(),m.entry)
    await offline()
  }
  const finger=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',
    {type,touchPoints:type==='touchEnd'?[]:[{x,y,id:1,force:.65}]})
  const tap=async locator=>{
    if(!touch)return locator.click()
    await locator.waitFor({state:'visible'})
    await locator.scrollIntoViewIfNeeded()
    const box=await locator.boundingBox()
    assert(box)
    const x=box.x+box.width/2,y=box.y+box.height/2
    assert(await locator.evaluate((el,{x,y})=>el.contains(document.elementFromPoint(x,y)),{x,y}),'tap target')
    await finger('touchStart',x,y);await finger('touchEnd')
  }
  const state=async()=>page.evaluate(()=>{
    const c=document.querySelector('#world'),el=id=>document.getElementById(id)
    const g=c.__p0Guard53?.(),s=c.__p0SolverRead?.()
    const r=c.c03ReadOnly,inter=el('context')
    const box=node=>{
      if(!node||node.hidden||!node.getClientRects().length)return null
      const b=node.getBoundingClientRect()
      return [b.x,b.y,b.width,b.height].map(v=>+v.toFixed(3))
    }
    const tag=el('toast'),button=el('ws-full-perf-run'),css=getComputedStyle(tag)
    const notice={text:tag.textContent,marker:!!tag.querySelector(':scope > .m04-lake-note'),
      opacity:+css.opacity,target:+tag.style.opacity,box:box(tag),button:box(button),route:box(el('route')),
      map:box(el('map')),stick:box(el('stick')),font:css.fontSize,pointer:css.pointerEvents,
      overflow:[tag.scrollWidth-tag.clientWidth,tag.scrollHeight-tag.clientHeight],
      coarse:matchMedia('(pointer:coarse)').matches}
    return {notice,region:el('name')?.textContent,context:inter?.hidden?'':inter?.innerText,p:r?.p,grounded:r?.grounded,renderer:r?.renderer,colliders:r?.colliders,bodies:r?.bodies,busy:r?.busy,ready:document.body.dataset.ready,route:el('route')?.innerText,quality:el('quality').selectedIndex,auto:el('adaptive').checked,hidden:document.body.classList.contains('hidden'),
        viewport:[innerWidth,innerHeight],canvas:[c.width,c.height],online:navigator.onLine,steps:s?.steps,restored:s?.restored,bypass:s?.bypass,fallback:g?.fallbacks}
  })
  const info={mode,manifest:m.expected,fixture:sha(read(fixture)),position:data.position,viewport,fresh,entries:entries.length,errors,states:[],input:[]}
  const snap=async label=>{const bytes=await page.screenshot({path:join(dest,label+'.jpg'),type:'jpeg',quality:93,timeout:300000})
    console.log('IMAGE',label,bytes.length,sha(bytes));info[label]=sha(bytes)}
  // Passive browser JPEG capture. The original CSS transition and all
  // clocks are unchanged. Keep a few native frames of short-lived text.
  const stream=cdp
  // On touch, keep the window open through the next movement so late
  // compositor updates are recorded even if input has already resumed.
  let recording='',frames=[],lastTime=-1
  const beginFrames=async name=>{
    assert(!recording)
    recording=name;frames=[];lastTime=-1
    stream.on('Page.screencastFrame',recordFrame)
    await stream.send('Page.startScreencast',{format:'jpeg',quality:93,everyNthFrame:1})
  }
  function recordFrame({data,sessionId,metadata}){
    void stream.send('Page.screencastFrameAck',{sessionId}).catch(()=>{})
    if(!recording||metadata.timestamp-lastTime<.12)return
    const raw=Buffer.from(data,'base64'),hash=sha(raw)
    if(frames.at(-1)?.hash===hash)return
    lastTime=metadata.timestamp
    frames.push({hash,raw})
    if(frames.length>32)frames.splice(10,1)
  }
  const endFrames=async()=>{
    await stream.send('Page.stopScreencast')
    stream.off('Page.screencastFrame',recordFrame)
    const key=recording;recording=''
    info.frames??={}
    info.frames[key]=frames.map(({hash,raw},i)=>{
      write(join(dest,key+'-'+i+'.jpg'),raw);return hash
    })
    console.log('FRAMES',key,frames.length)
    frames=[]
    checkpoint()
  }
  const checkpoint=()=>write(join(dest,'partial.json'),JSON.stringify(info,null,1)+'\n')
  const observe=async()=>{const s=await state();info.states.push(s);checkpoint();console.log('UI',JSON.stringify(s));assert.equal(s.quality,2);assert(!s.auto&&!s.online&&s.ready==='1');return s}
  const initial=await observe()
  const start=!fromTrail?[-15.5,75.5]:[-13,86.5]
  assert(Math.hypot(initial.p[0]-start[0],initial.p[2]-start[1])<.36)
  assert.equal(initial.notice.coarse,touch)
  assert(!initial.hidden)
  if(fromTrail)await snap('trail')
  page.setDefaultTimeout(240000)
  const press=async k=>{await page.keyboard.press(k);info.input.push(k)}
  const panel=ui('#wayList details[data-m04-lake="koi"]')
  const atlas=async()=>{
    if(touch){await tap(ui('#map'));info.input.push('地图')}else await press('m')
    await tap(ui('#wayNavigate'))
    info.input.push('步行导航')
    await panel.waitFor({state:'visible'})
    const copy=(await panel.innerText()).replace(/\s+/g," ")
    console.log('MENU',copy)
    info.menus.push(copy)
    return copy
  }
  const choose=async word=>{
    await tap(panel.getByRole('button',{name:word}))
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
      if(touch){
        const b=await ui('#stick').boundingBox()
        assert(b)
        const dx=dir*(slow?.245:.39)
        await finger('touchStart',b.x+b.width*(.5+(axis===0?dx:0)),b.y+b.height*(.5+(axis===2?dx:0)))
        info.input.push('摇杆'+(axis===0?dir>0?'东':'西':dir>0?'南':'北')+(slow?'轻推':''))
      }else{
        if(slow)await page.keyboard.down('Control')
        await page.keyboard.down(key);info.input.push((slow?'Ctrl+':'')+key+' down')
      }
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
          assert(q.steps-step<52&&q.steps-a.steps<=270&&q.fallback===0&&!q.busy,'foot progress')
          step=q.steps
        }while((x-brake)*dir<0)
      }finally{
        if(touch){await finger('touchEnd');info.input.push('松开摇杆')}
        else{await page.keyboard.up(key);if(slow)await page.keyboard.up('Control');info.input.push(key+' up')}
      }
      await untilSteps((await state()).steps+30)
      path.push(await observe())
    }
    const end=await state()
    info.path.push(path.map(r=>({xyz:r.p,step:r.steps,grounded:r.grounded,busy:r.busy,fallback:r.fallback,route:r.route})))
    assert(end.grounded&&!end.busy&&Math.abs(goal-end.p[axis])<.78,JSON.stringify(end.p))
  }
  async function notice(label,word,photo){
    const s=await observe(),n=s.notice
    assert(n.marker&&n.text.includes(word)&&n.button&&n.box&&n.pointer==='none')
    const [x,y,w,h]=n.box
    const overlaps=r=>r&&Math.min(x+w,r[0]+r[2])>Math.max(x,r[0])&&Math.min(y+h,r[1]+r[3])>Math.max(y,r[1])
    for(const k of ['button','map','route','stick'])assert(!overlaps(n[k]),label+' overlaps '+k)
    assert(x>=0&&y>=0&&x+w<=s.viewport[0]&&y+h<=s.viewport[1]&&Math.max(...n.overflow)<=1)
    info.notices[label]=s
    if(photo)await untilSteps(s.steps+24)
    if(photo&&!frames.length)await snap(label)
    return s
  }
  async function journey(){
    info.menus=[];info.path=[]
    info.notices={}
    if(fromTrail){
      await walk(75.5,2)
      await walk(-15.5)
    }
    const east=await observe()
    assert(Math.hypot(east.p[0]+15.5,east.p[2]-75.5)<.98)
    info.east=east.p
    info.approachLegs=info.path.length
    assert((await atlas()).includes('沿花岸看双鲤'))
    await beginFrames('heading')
    await choose(/沿花岸看双鲤/)
    await waitHint('西灯')
    await notice('depart','沿花岸向西',true)
    if(!touch)await endFrames()
    await walk(-21.35)
    await walk(73.08,2)
    await waitHint('已看清双鲤')
    const west=await observe()
    assert(Math.hypot(west.p[0]+21.35,west.p[2]-73.08)<1.08&&Math.hypot(west.p[0]+24,west.p[2]-85)>11&&!west.context?.includes('风车'))
    info.west=west.p
    if(touch)await endFrames()
    const offer=await atlas()
    assert(offer.includes('朱鲤追霞')&&offer.includes('青鲤逐浪'))
    await beginFrames('release')
    await choose(/朱鲤追霞/)
    await waitHint('月顶')
    const now=await notice('orbit','听湖风',!touch)
    await untilSteps(now.steps+35)
    if(!touch)await endFrames()
    await untilSteps(now.steps+112)
    if(touch)await endFrames()
    await beginFrames('homebound')
    await waitHint('东灯收小记')
    const crown=await notice('crown','循花岸',true)
    assert(crown.steps>now.steps)
    if(!touch)await endFrames()
    await walk(75.1,2)
    if(touch)await endFrames()
    await beginFrames('stamp')
    await walk(-15.5)
    const home=await notice('return','朱鲤衔来',false)
    assert(Math.hypot(home.p[0]+15.5,home.p[2]-75.5)<1.08)
    if(!touch)await endFrames()
    const done=await atlas()
    assert(done.includes('已收录')&&done.includes('朱鲤衔来'))
    await snap('journal')
    if(touch)await endFrames()
    if(touch){await tap(ui('#close'));info.input.push('返回游戏')}else await press('Escape')
    await ui('dialog[open]').waitFor({state:'detached'})
    await observe()
    assert(info.states.every(r=>r.colliders===19623&&r.bodies===627&&r.fallback===0&&r.steps===r.restored&&r.bypass===0&&r.busy===false))
    info.completed='朱鲤'
  }
  async function focusCheck(){
    // A short east-lamp check. No movement. Let the browser deliver pending
    // frames, then choose an ordinary WALKING destination from the same atlas.
    info.menus=[];info.notices={}
    assert((await atlas()).includes('沿花岸看双鲤'))
    await beginFrames('heading')
    await choose(/沿花岸看双鲤/)
    await waitHint('西灯')
    const start=await notice('depart','沿花岸向西',false)
    await untilSteps(start.steps+102)
    await endFrames()
    // Extra geometry samples only. Reflow the SAME message after capture.
    // No new navigation, no game field changes. Restore desktop before M.
    for(const [width,height] of [[667,375],[568,320],[992,600]]){
      await page.setViewportSize({width,height})
      await page.waitForFunction(([w,h])=>{
        const c=document.querySelector('#world')
        return innerWidth===w&&innerHeight===h&&c.width===w&&c.height===h
      },[width,height],{timeout:180000})
      const r=await notice('width'+width,'沿花岸向西',false)
      assert(!r.notice.coarse&&!!r.notice.stick===(width<=940))
    }
    assert((await atlas()).includes('结束双鲤指引'))
    const ordinary=ui('#wayList button[data-way-goal][aria-label^="蕨林东口"]')
    const label=(await ordinary.getAttribute('aria-label'))?.split(' · ')[0]
    assert.equal(label,'蕨林东口')
    await tap(ordinary);info.input.push('步行目标 '+label)
    await ui('dialog[open]').waitFor({state:'detached'})
    const world=await observe(),n=world.notice
    assert(!n.marker&&n.text.includes('已设置导航')&&n.text.includes(label))
    assert(Math.abs((n.box[0]+n.box[2]/2)-viewport.width/2)<1&&Math.abs(n.box[1]-.19*viewport.height)<1)
    assert(info.states.every(r=>r.colliders===19623&&r.bodies===627&&r.fallback===0&&r.steps===r.restored&&r.bypass===0&&!r.busy))
    info.ordinary=label
  }
  if(mode==='focus')await focusCheck()
  else await journey()
  const state2=(await ctx.storageState()).origins.find(o=>o.origin===origin).localStorage
  info.syntheticUnchanged=state2.find(i=>i.name===name)?.value===value
  info.loaded=seen.size;assert(info.syntheticUnchanged&&!fresh);assert.deepEqual(errors,[])
  write(join(dest,'web.json'),JSON.stringify(info,null,1)+'\n');console.log('PASS',mode)
}catch(error){
 console.error(await page.evaluate(()=>({route:document.getElementById("route")?.innerText,menu:document.querySelector("[data-m04-lake]")?.innerText,p:document.querySelector("#world")?.c03ReadOnly?.p})).catch(()=>({})))
 await page.screenshot({path:join(dest,"stop.jpg"),type:"jpeg",quality:89,timeout:80000}).catch(()=>{})
 throw error
}finally{await ctx.close()}
