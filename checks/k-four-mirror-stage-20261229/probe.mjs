// Two independent menu imports, each in a fresh, private profile. No joined route.
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write,mkdtempSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {join,dirname} from 'node:path'
import {tmpdir} from 'node:os'
process.umask(0o077)
const root=process.cwd(),boot=join(root,'play.mjs'),game=await import(pathToFileURL(boot))
const [browser,home,mode]=process.argv.slice(2),dir=home
assert(['station','lake'].includes(mode))
const fixture=JSON.parse(read(join(home,'inputs.json')))[mode],input=read(join(home,mode+'.local.json'))
const check=JSON.parse(read(join(home,'stage/stage.json')))
const sha=b=>createHash('sha256').update(b).digest('hex')
assert.equal(sha(read(boot)),check.launcher)
assert.equal(check.launcher,'ca808aab0af01e99fecd82333497bcea4ef9025077ee1ff2b8d4459d93c3f2a4')
assert.equal(sha(read(browser)),'78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121')
assert.equal(game.validate().length,101)
assert.equal(game.expected,'a2026983a823e9bb30962fb1ce716eff692b690c5c15e23a44146146e3d5ac73')
assert.equal(sha(input),fixture.sha)
assert.equal(fixture.sha,mode==='station'?'31005b8665855d0a4bf9d7e89547cf610cc737aecf7a8da782aa4c95b6576151':'2dad5c959e19b9941fd3a6fc44be175d609d8fca283d84f795472ca5bc407dab')
assert.equal(JSON.parse(input).sha256,fixture.payloadSha)
const path=join(dir,mode+'.json')
assert(!existsSync(path))
const out={mode,separate:true,notSameBuildEndToEnd:true,manifest:game.expected,launcher:check.launcher,fixture:fixture.sha,entry:game.entry,
 script:sha(read(fileURLToPath(import.meta.url))),layout:[],frames:[],legs:[],photos:[],nav:[],events:[],ready:[],errors:[],crashes:0,boot:[],storage:[],menus:[],states:[]}
const store=()=>write(path,JSON.stringify(out,null,1)+'\n')
const viewport=mode==='station'?{width:740,height:360}:{width:844,height:390},directory=mkdtempSync(join(dir,mode+'-profile-'))
const args=['--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-audio-output','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
const {chromium}=createRequire(boot)('./runtime/index.js'),launch=chromium.launchPersistentContext
const slot='windstars.u01-g-m02-unified-copy-v2.windstars.save.2'
const original=['windstars.save.2','wind-stars-v1','windstars.backup.pre2','windstars.backup.import','windstars.u01-g-copy-v2.windstars.save.2','windstars.u01-g-ridge-link-copy-v2.windstars.save.2']
const backup=slot.replace(/windstars.save.2$/,'windstars.backup.import')
chromium.launchPersistentContext=async function(folder,opts){
 assert(opts.offline&&opts.serviceWorkers==='block')
 const c=await launch.call(this,folder,{...opts,isMobile:true,hasTouch:true,locale:'zh-CN'})
 await c.addInitScript(({entry,slot,backup,original})=>{
  if(location.href!==entry||self!==top)return
  const item=key=>localStorage.getItem(key)
  const current=item(slot),prev=item(backup),old=original.map(k=>item(k)===null)
  const hex=async s=>!s?null:[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(v=>v.toString(16).padStart(2,'0')).join('')
  Promise.all([hex(current),hex(prev)]).then(([before,prior])=>console.log('wsBoot '+JSON.stringify({before,prior,old,park:item('windstars.m02-unified-yard.park.v1')!==null})))
  for(const type of ['pointerdown','pointerup','click','change'])document.addEventListener(type,e=>{
   const t=e.target?.closest?.('button,input,summary,#stick')??e.target
   console.log('wsTouch '+JSON.stringify({type,id:t.dataset?.yard||t.dataset?.m02||t.dataset?.action||t.id||t.parentElement?.id,device:e.pointerType,trusted:e.isTrusted,
    title:t.tagName==='BUTTON'?t.textContent.trim().slice(0,30):undefined,step:document.querySelector('#world')?.__p0SealedRead?.().steps}))
  },{capture:true,passive:true})
 },{entry:game.entry,slot,backup,original})
 const p=c.pages()[0]??await c.newPage()
 p.on('framenavigated',f=>{if(f===p.mainFrame())out.nav.push(f.url()===game.entry)})
 p.on('console',m=>{if(m.text().startsWith('wsTouch '))out.events.push({doc:out.nav.length,...JSON.parse(m.text().slice(8))})})
 p.on('console',m=>{if(m.text().startsWith('wsBoot '))out.boot.push(JSON.parse(m.text().slice(7)))})
 p.on('response',r=>{if(r.status()>=400||new URL(r.url()).origin!==new URL(game.entry).origin)out.errors.push(r.status())})
 p.on('crash',()=>out.crashes++)
 return c
}
const {page,ctx,errors,seen,fresh}=await game.openWorld({high:true,test:{directory,browser,viewport,args}})
chromium.launchPersistentContext=launch
out.fresh=fresh
const at=s=>page.locator(s),mark=(name,data)=>{if(name==='ready')out.ready.push(data)}
const tap=async s=>{const t=at(s);await t.waitFor({state:'visible',timeout:120000});await t.tap({timeout:135000})}
const yard=k=>'#m02-unified-yard-controls [data-yard="'+k+'"]'
async function snap(name){
 try{
  const b=await page.screenshot({type:'png',timeout:135000})
  write(join(dir,mode+'-'+name+'.private.png'),b)
  out.photos.push({name,digest:sha(b)})
 }catch{out.photos.push({name,missing:true})}
 store()
}
const ready=async()=>{
 await page.waitForFunction(()=>document.body?.dataset.ready==='1'||document.querySelector('#loading')?.textContent?.includes('失败'),null,{timeout:600000})
 const info=await page.evaluate(()=>{
   const c=document.querySelector('#world'),j=k=>JSON.parse(c.dataset[k]??'null'),h=c.c03ReadOnly,gl=c.getContext('webgl2')
   return {ready:document.body.dataset.ready,loading:document.querySelector('#loading')?.textContent?.slice(0,60),high:document.querySelector('#quality')?.selectedIndex,
    adaptive:document.querySelector('#adaptive')?.checked,offline:!navigator.onLine&&!navigator.serviceWorker?.controller,
    touch:[matchMedia('(pointer:coarse)').matches,navigator.maxTouchPoints],view:[innerWidth,innerHeight,devicePixelRatio],size:[c.width,c.height],lost:gl?.isContextLost(),
    p:h?.p,deck:j('m02UnifiedYard')?.originalStation,controls:document.querySelector('#importSave')?.hidden}
 })
 mark('ready',{...info,entry:page.url()===game.entry})
 assert(info.ready==='1'&&!info.loading&&info.high===2&&info.touch[0]&&info.touch[1]>0&&!info.lost&&page.url()===game.entry)
 if(out.nav.length>1)assert(!info.adaptive)
 return info
}

async function measure(label){
 const data=await page.evaluate(()=>{
  const q=s=>document.querySelector(s),canvas=q('#world')
  const root=q('#m02-unified-yard-controls'),perf=q('#ws-full-perf'),run=q('#ws-full-perf-run'),copy=q('#ws-full-perf-copy'),toast=q('#toast')
  const geometry=b=>{const {left,top,width,height}=b.getBoundingClientRect();return [left,top,width,height]}
  const peek=b=>{
    const box=geometry(b),[x,y,w,h]=box
    const p=document.elementFromPoint(x+w/2,y+h/2)
    return {box,label:b.innerText.trim(),hidden:b.hidden,display:getComputedStyle(b).display,
     hit:w>0&&h>0&&(b===p||b.contains(p)),disabled:b.disabled}
  }
  const game=canvas.__p0SealedRead(),s=canvas.dataset
  const range=document.createRange();range.selectNodeContents(toast)
  const controls=Object.fromEntries([...root.querySelectorAll('button')].filter(b=>b.getClientRects().length).map(b=>[b.dataset.yard,peek(b)]))
  const coach=JSON.parse(s.m02Coach??"null"),yard=JSON.parse(s.m02UnifiedYard??"null")
  const rail=q('#m02-rail-controls'),active=s.m02DualActive==='m02.ridge-tide'
  const kButtons=Object.fromEntries([...rail?.querySelectorAll('button')??[]].filter(b=>b.getClientRects().length).map(b=>[b.dataset.m02,peek(b)]))
  return {step:game.steps,kButtons,tideVisible:active&&!!rail?.getClientRects().length,stock:JSON.parse(s.m02DualTrains)[2],ground:canvas.c03ReadOnly.grounded,p:canvas.c03ReadOnly.p,quality:q('#quality').selectedIndex,adaptive:q('#adaptive').checked,
   offline:!navigator.onLine,viewport:[innerWidth,innerHeight,devicePixelRatio],coachVisible:root.matches('.m02-coach-panel:not([hidden])'),
   hold:coach?.hold,handles:coach?.handles,receiver:coach?.receiver,donor:coach?.donor,shaft:coach?.shaft,phase:coach?.phase,brake:coach?.brake,door:coach?.door,same:coach?.same,total:coach?.travel.totalM,carS:coach?.s,carV:coach?.v,locked:coach?.lock,buffers:game.buffers,
   panel:geometry(root),controls,settings:peek(q('#settings')),map:peek(q('#map')),run:peek(run),copy:peek(copy),toolbar:geometry(perf),
   toast:[toast.textContent,Number(getComputedStyle(toast).opacity),geometry(toast),geometry(range)]}
 })
 out.layout.push({label,...data})
 console.log(label,data.step,data.phase,data.viewport,data.toast.slice(0,2),Object.keys(data.controls))
 return data
}

const cdp=await ctx.newCDPSession(page)
const offline=async()=>{
 await ctx.setOffline(true)
 await cdp.send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0})
}
const finger=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y,id:1,force:.65}]})
const ui=at
page.on('console',m=>{
 if(m.text().startsWith('wsProof '))out.frames.push(JSON.parse(m.text().slice(8)))
})
async function watch(){
 await page.evaluate(doc=>{
  const q=s=>document.querySelector(s),c=q('#world'),j=k=>JSON.parse(c.dataset[k]??'null')
  let last=-1
  function poll(){
   const a=c.__p0SealedRead(),n=a.steps
   if(last!==n){
    last=n
    const h=c.c03ReadOnly,m=c.__p0SolverRead(),g=c.__p0Guard53(),w=j('m02UnifiedYard'),r=w?.receiver,k=j('m02Coach'),p=j('m02TideShaft')
    const old=r?[+r.closed,+r.bufferEnabled,+r.bufferSolid,+!r.authority,+!w.routeGrant,+!r.donorMounted]:null
    const sealed=p?.noPublicRouting===true&&p?.closedPort==='m02.ridge-link.run.end'&&p?.externalCap?.id==='m02.ridge-link.saddle.limit'
    const diag=['copy','summary','raw'].map(id=>q('#ws-full-perf-'+id)).map(b=>[b.hidden,b.getClientRects().length])
    const details={doc,n,ground:h.grounded,p:h.p,busy:h.busy,solve:m.steps,restore:m.restored,bypass:m.bypass,fallback:!!(a.fallback||g.fallbacks),
      buffers:a.buffers.map(Number),sealed,old,fleet:[g.vehicles,g.lifts],pool:[a.active,a.wokenHandles,a.retiredHandles],diag,
      quality:q('#quality').selectedIndex,adaptive:q('#adaptive').checked,online:navigator.onLine,service:!!navigator.serviceWorker?.controller,
      k:k?[k.phase,k.hold,k.same,k.door,k.s,k.v,k.travel.totalM,k.receiver,!!k.donor,!!k.shaft]:null}
    console.log('wsProof '+JSON.stringify(details))
   }
   requestAnimationFrame(poll)
  }
  poll()
 },out.nav.length)
}
const markStore=async label=>{
 const raw=await page.evaluate(({slot,backup,original})=>({s:localStorage.getItem(slot),b:localStorage.getItem(backup),
  old:original.map(k=>localStorage.getItem(k)===null),park:localStorage.getItem('windstars.m02-unified-yard.park.v1')!==null}),{slot,backup,original})
 const data=raw.s&&JSON.parse(raw.s),p=data?.position
 const info={label,old:raw.old,park:raw.park,candidate:raw.s?sha(raw.s):null,previous:raw.b?sha(raw.b):null,
  format:data?.saveSchemaVersion,keys:data?Object.keys(data):[],counts:data?[data.unlocked.length,data.stars.length,data.visits.length,data.enabled.length]:[],
  quality:data?.prefs?.quality,adaptive:data?.prefs?.adaptive}
 out.storage.push(info);assert(info.old.every(Boolean)&&!info.park)
 return info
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

const observe=async()=>{
 const s=await state()
 out.states.push(s);store()
 console.log('STATE',mode,out.nav.length,s.steps,s.p,s.route,s.notice.text)
 assert(s.ready==='1'&&s.quality===2&&s.steps===s.restored&&!s.bypass&&!s.fallback&&!s.hidden)
 if(out.nav.length===2)assert(!s.auto)
 return s
}
const panel=at('#wayList details[data-m04-lake="koi"]')
const atlas=async()=>{
 await tap('#map');await tap('#wayNavigate')
 await panel.waitFor({state:'visible'})
 const copy=(await panel.innerText()).replace(/\s+/g,' ')
 console.log('LAKE',copy)
 out.menus.push(copy);store()
 return copy
}
const choose=async word=>{
 await panel.getByRole('button',{name:word}).tap({timeout:180000})
 await at('dialog[open]').waitFor({state:'detached'})
}
const info=out
out.input=[];out.path=[];out.notices={}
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
      const slow=attempt>0
      {
        const b=await ui('#stick').boundingBox()
        assert(b)
        const dx=dir*(slow?.245:.39)
        await finger('touchStart',b.x+b.width*(.5+(axis===0?dx:0)),b.y+b.height*(.5+(axis===2?dx:0)))
        info.input.push('摇杆'+(axis===0?dir>0?'东':'西':dir>0?'南':'北')+(slow?'轻推':''))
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
          console.log('WALK',axis,q.steps,q.p.map(v=>v.toFixed(3)),q.route)
          assert(q.steps-step<52&&q.steps-a.steps<=270&&q.fallback===0&&!q.busy,'foot progress')
          step=q.steps
        }while((x-brake)*dir<0)
      }finally{
        await finger('touchEnd');info.input.push('松开摇杆')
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
    if(photo)await snap(label)
    return s
  }

async function lake(){
 const initial=await observe()
 assert(initial.grounded&&Math.hypot(initial.p[0]+15.5,initial.p[2]-75.5)<.36)
 assert((await atlas()).includes('沿花岸看双鲤'))
 await choose(/沿花岸看双鲤/);await waitHint('西灯')
 await notice('depart','沿花岸向西',false)
 await walk(-21.35)
 await walk(73.08,2)
 await waitHint('已看清双鲤')
 const west=await observe()
 assert(Math.hypot(west.p[0]+21.35,west.p[2]-73.08)<1.08&&!west.context.includes('风车'))
 const offer=await atlas()
 assert(offer.includes('朱鲤追霞')&&offer.includes('青鲤逐浪'))
 await choose(/朱鲤追霞/);await waitHint('月顶')
 const now=await notice('orbit','听湖风',false)
 await untilSteps(now.steps+35)
 await waitHint('东灯收小记')
 const crown=await notice('crown','循花岸',false)
 assert(crown.steps>now.steps)
 await walk(75.1,2)
 await walk(-15.5)
 const back=await notice('return','朱鲤衔来',false)
 assert(Math.hypot(back.p[0]+15.5,back.p[2]-75.5)<1.08)
 const done=await atlas()
 assert(done.includes('已收录')&&done.includes('朱鲤衔来'))
 await snap('journal')
 await tap('#close');await at('dialog[open]').waitFor({state:'detached'})
 await observe()
}
async function station(){
 const point=yard('passenger')
 await at(point).waitFor({state:'visible'})
 const arrive=await measure('station')
 assert(arrive.ground&&!arrive.coachVisible&&!arrive.tideVisible&&arrive.controls.passenger.hit)
 assert(Math.hypot(...arrive.p.map((v,i)=>v-fixture.landing[i]))<.25)
 await snap('platform')
 await tap(point)
 await page.waitForFunction(()=>JSON.parse(document.querySelector('#world').dataset.m02Coach??'null')?.phase==='calling',null,{timeout:90000})
 const e=await measure('calling')
 await untilSteps(e.step+16)
 const moving=await measure('moving')
 assert(moving.phase==='calling'&&moving.total>e.total&&Math.abs(moving.carV)>0&&moving.same&&!moving.door)
 store()
 await tap(yard('stop'))
 await page.waitForFunction(()=>{
  const k=JSON.parse(document.querySelector('#world').dataset.m02Coach??'null')
  return k?.phase==='hold'&&k.v===0
 },null,{timeout:180000})
 const hold=await measure('braked')
 await untilSteps(hold.step+18)
 const stable=await measure('held')
 assert(stable.phase==='hold'&&stable.hold==='user-stop'&&stable.carV===0&&stable.total===hold.total&&stable.same&&!stable.door)
 assert.deepEqual(moving.handles,stable.handles)
 await snap('held')
}
async function freshStart(){
 const start=await observe()
 assert(start.grounded)
 await measure('meadow')
 await tap('#map')
 await at('#wayNavigate').waitFor({state:'visible'})
 out.map=await page.evaluate(()=>({open:!!document.querySelector('dialog[open]'),title:document.querySelector('#title').textContent,way:document.querySelector('#wayNavigate').textContent}))
 assert(out.map.open&&out.map.way.includes('步行导航'))
 await tap('#close');await at('dialog[open]').waitFor({state:'detached'})
 await tap('#settings')
 await at('#options').waitFor({state:'visible'})
 const auto=at('#adaptive')
 if(await auto.isChecked())await tap('#adaptive')
 assert(!await auto.isChecked())
 await tap('#close');await at('dialog[open]').waitFor({state:'detached'})
 const b=await at('#stick').boundingBox()
 assert(b)
 const a=await state()
 await finger('touchStart',b.x+b.width*.5,b.y+b.height*.17)
 try{
  await page.waitForFunction(({p,steps})=>{
   const c=document.querySelector('#world'),r=c.c03ReadOnly
   return Math.hypot(r.p[0]-p[0],r.p[2]-p[2])>=.65||c.__p0SolverRead().steps>=steps+90
  },{p:a.p,steps:a.steps},{timeout:120000})
 }finally{await finger('touchEnd')}
 await untilSteps((await state()).steps+30)
 const end=await observe()
 out.normal={distance:Math.hypot(a.p[0]-end.p[0],a.p[2]-end.p[2]),from:a.p,to:end.p,steps:[a.steps,end.steps]}
 assert(out.normal.distance>.35&&end.grounded&&!end.busy&&!end.auto)
 await snap('meadow')
}
try{
 assert(fresh&&page.url()===game.entry)
 await offline();await ready()
 await page.waitForFunction(()=>document.querySelector('#world').c03ReadOnly?.grounded)
 await untilSteps(10)
 await watch()
 if(mode==='station')await freshStart()
 await tap('#settings')
 await at('#options').waitFor({state:'visible'})
 out.settings=await page.evaluate(()=>({open:!!document.querySelector('dialog[open]'),title:document.querySelector('#title').textContent,quality:document.querySelector('#quality').selectedIndex}))
 assert(out.settings.open&&out.settings.title==='世界设置'&&out.settings.quality===2)
 if(!await at('#content[open]').count())await tap('#content > summary')
 const chooseFile=page.waitForEvent('filechooser',{timeout:150000})
 await tap('#importSave')
 const picker=await chooseFile
 assert.equal(await picker.element().getAttribute('id'),'saveFile')
 await picker.setFiles({name:mode+'.json',mimeType:'application/json',buffer:input})
 await at('#previewPack button[data-action="confirm"]').waitFor({timeout:120000})
 const msg=await at('#previewPack').innerText()
 assert(msg.includes('恢复并重启')&&msg.includes('1 个观景点')&&msg.includes('0 枚星光'))
 out.preview=true
 await markStore('beforeImport');store()
 const restart=page.waitForEvent('framenavigated',{predicate:f=>f===page.mainFrame(),timeout:180000})
 await tap('#previewPack button[data-action="confirm"]')
 await restart;await offline();await ready()
 await page.waitForFunction(()=>document.querySelector('#world').c03ReadOnly?.grounded)
 await watch()
 assert.deepEqual(out.nav,[true,true])
 await markStore('imported');store()
 console.log('IMPORT',mode,out.boot.map(b=>b.before),out.nav)
 if(mode==='station')await station()
 else await lake()
 await markStore('final')
 out.end={errors:errors.length,pages:ctx.pages().length,manifest:game.validate().length,seen:seen.size}
 assert(!errors.length&&!out.errors.length&&!out.crashes&&out.end.pages===1&&out.boot.length===2)
 assert(out.boot[0].before===null&&out.boot[1].before===fixture.payloadSha&&out.boot[1].prior)
 assert(out.boot.every(b=>b.old.every(Boolean)&&!b.park))
 out.done=true
 console.log('FINISH',mode,out.end)
}finally{
 try{await ctx.close()}finally{out.closed=true;store()}
}
