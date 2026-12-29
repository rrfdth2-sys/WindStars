// Run from the exact extracted Four package under a single exclusive render lock.
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write,appendFileSync as append,mkdtempSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {join,dirname} from 'node:path'
import {tmpdir} from 'node:os'
import {setTimeout as delay} from 'node:timers/promises'
process.umask(0o077)
const {WS_OUT:out,CHROMIUM_BIN:browser}=process.env, fixture=JSON.parse(read(join(dirname(out),'fixture.json')))
const input=read(join(dirname(out),'station.local.json'))
const sha=b=>createHash('sha256').update(b).digest('hex')
const root=process.cwd(),boot=join(root,'play.mjs'),game=await import(pathToFileURL(boot))
assert.equal(sha(read(boot)),'647b797d0bbc33dfe15cd4480c93fc97de7715c207150233fbe2c34b4179c749')
assert.equal(sha(read(browser)),'78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121')
assert.equal(game.validate().length,101)
assert.equal(game.expected,'c1c06468ed700c272cf44f0e40394842025030c29c1a4ad5dbe8eb8e4fd59e06')
assert.equal(sha(input),fixture.sha)
assert.equal(fixture.sha,'31005b8665855d0a4bf9d7e89547cf610cc737aecf7a8da782aa4c95b6576151')
assert(!existsSync(join(out,'events.jsonl')))
const viewport={width:740,height:360},directory=mkdtempSync(join(tmpdir(),'ws-four-transfer-'))
const args=['--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-audio-output','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
const {chromium}=createRequire(boot)('./runtime/index.js'),launch=chromium.launchPersistentContext
const slot='windstars.u01-g-m02-unified-copy-v2.windstars.save.2'
const original=['windstars.save.2','wind-stars-v1','windstars.backup.pre2','windstars.backup.import','windstars.u01-g-copy-v2.windstars.save.2','windstars.u01-g-ridge-link-copy-v2.windstars.save.2']
const backup=slot.replace(/windstars.save.2$/,'windstars.backup.import')
const rolling=createHash('sha256')
let doc=0,n=0,samples=0,imports=0,crashes=0,extras=0,disconnected=false,closes=0,row=null,seq=0,commands=0,drag=0
const pages=[],listeners=new Set(),loadErrors=[],clock=()=>new Date().toISOString()
function mark(kind,data={}){
 const line={k:kind,doc,n,num:samples,hash:rolling.copy().digest('hex'),...data}
 append(join(out,'events.jsonl'),JSON.stringify(line)+'\n')
 if(!['prefix','point','input','move'].includes(kind))console.log(clock(),kind,doc,n,JSON.stringify(data).slice(0,365))
}
// Passive capture only. Chromium dispatches the actual pointer events.
chromium.launchPersistentContext=async function(dir,opt){
 assert(opt.offline&&opt.serviceWorkers==='block'&&opt.deviceScaleFactor===1)
 const c=await launch.call(this,dir,{...opt,isMobile:true,hasTouch:true,locale:'zh-CN'})
 await c.addInitScript(({entry,slot,backup,original})=>{
  if(location.href!==entry||self!==top)return
  const item=key=>localStorage.getItem(key)
  const current=item(slot),prev=item(backup),old=original.map(k=>item(k)===null)
  const hex=async s=>!s?null:[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(v=>v.toString(16).padStart(2,'0')).join('')
  Promise.all([hex(current),hex(prev)]).then(([before,prior])=>console.log('wsBoot '+JSON.stringify({before,prior,old,park:item('windstars.m02-unified-yard.park.v1')!==null})))
  for(const t of ['pointerdown','pointerup','pointermove','pointercancel','click','keydown','keyup','change']){
   document.addEventListener(t,e=>{
    const c=document.querySelector('#world'),b=e.target?.closest?.('button,#stick,summary,input')??e.target
    if(e.type==='pointermove'&&e.pointerType!=='touch')return
    const p=c?.__p0SealedRead?.()
    console.log('wsTouch '+JSON.stringify({event:t,step:p?.steps,trusted:e.isTrusted,device:e.pointerType,id:e.pointerId,key:e.code,
     button:b?.dataset?.yard?'yard/'+b.dataset.yard:b?.dataset?.m02?'rail/'+b.dataset.m02:b?.id||b?.parentElement?.id||b?.tagName,
     label:b?.tagName==='BUTTON'?b.textContent.trim().slice(0,30):undefined,disabled:b?.disabled,x:e.clientX,y:e.clientY}))
   },{passive:true,capture:true})
  }
 },{entry:game.entry,slot,backup,original})
 const p=c.pages()[0]??await c.newPage()
 p.on('framenavigated',f=>{if(f!==p.mainFrame())return
   doc++;n=0;row=null;pages.push(f.url()===game.entry);mark('navigation',{entry:pages.at(-1)})})
 p.on('close',()=>closes++)
 p.on('crash',()=>{crashes++;mark('crash')})
 c.on('page',()=>extras++)
 p.on('response',r=>{if(new URL(r.url()).origin!==new URL(game.entry).origin||r.status()>=400)loadErrors.push(r.status())})
 p.on('console',m=>{
  const s=m.text()
  if(s.startsWith('wsTouch ')){mark('input',JSON.parse(s.slice(8)));return}
  if(s.startsWith('wsBoot ')){mark('boot',JSON.parse(s.slice(7)));return}
  if(s.startsWith('wsFrame ')){
   const line=s.slice(8)+'\n',r=JSON.parse(line)
   if(r.doc!==doc||r.n<=n){mark('stale-frame',{sample:[r.doc,r.n]});return}
   row=r;n=r.n;samples++;rolling.update(line);append(join(out,'frames.jsonl'),line)
   if(samples%50===0){mark('prefix');console.log(clock(),'AT',doc,n,r.stage,r.seat,r.p.map(x=>x.toFixed(2)),r.v,r.s,r.lift,r.call,r.bad)}
   for(const wake of [...listeners])wake(r)
  }
  if(s.startsWith('wsMonitor '))mark('monitor-failure',{message:s.slice(10,126)})
 })
 return c
}
const {page,ctx,errors,seen,fresh}=await game.openWorld({high:true,test:{directory,browser,viewport,args}})
chromium.launchPersistentContext=launch
const cdp=await ctx.newCDPSession(page)
const at=s=>page.locator(s),timeout=160000
const send=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
const end=async()=>{if(drag){await send('touchEnd',[]);drag=0}}
const markStore=async label=>{
 const raw=await page.evaluate(({slot,backup,original})=>({s:localStorage.getItem(slot),b:localStorage.getItem(backup),
  old:original.map(k=>localStorage.getItem(k)===null),park:localStorage.getItem('windstars.m02-unified-yard.park.v1')!==null}),{slot,backup,original})
 const data=raw.s&&JSON.parse(raw.s),p=data?.position
 const info={label,old:raw.old,park:raw.park,candidate:raw.s?sha(raw.s):null,previous:raw.b?sha(raw.b):null,
  format:data?.saveSchemaVersion,keys:data?Object.keys(data):[],counts:data?[data.unlocked.length,data.stars.length,data.visits.length,data.enabled.length]:[],
  location:p&&{region:p.region,layer:p.layer,at:p.xyz.map((v,i)=>v+(p.region==='windstars.base.site.meadow'?fixture.origin[i]:0)),yaw:p.yaw},
  quality:data?.prefs?.quality,adaptive:data?.prefs?.adaptive}
 mark('storage',info);assert(info.old.every(Boolean)&&!info.park)
 return info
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
 assert(info.ready==='1'&&!info.loading&&info.offline&&info.high===2&&info.touch[0]&&info.touch[1]>0&&!info.lost&&page.url()===game.entry)
 if(doc>1)assert(!info.adaptive)
 return info
}
async function watch(){
 await page.evaluate(doc=>{
 const q=s=>document.querySelector(s),c=q('#world'),d=c.dataset,j=k=>JSON.parse(d[k]??'null')
 let prev=-1
 function tick(){
  try{
   const a=c.__p0SealedRead(),n=a.steps
   if(n===prev){requestAnimationFrame(tick);return}
   prev=n
   const g=c.__p0Guard53(),m=c.__p0SolverRead(),h=c.c03ReadOnly,stock=j('m02DualTrains'),w=j('m02UnifiedYard'),k=j('m02Coach'),port=j('m02TideShaft')
   const active=d.m02DualActive==='m02.ridge-tide',t=active?j('m02TideCall'):null,l=active?j('m02LiftRide'):null,z=active?j('m02TideSwitch'):null
   const ya=q('#m02-unified-yard-controls'),ra=q('#m02-rail-controls'),b=ra?.querySelector('[data-m02="call"]')
   const show=e=>!!e?.getClientRects().length,buttons=s=>[...s?.querySelectorAll('button')??[]].filter(show).map(e=>[e.dataset.yard||e.dataset.m02||e.dataset.m02Shaft||e.dataset.m02Destination||'',e.disabled?0:1])
   const receiver=w?.receiver,cap=d.m02AvatarCollider==='true',bad=[]
   const old=receiver?[+receiver.closed,+receiver.bufferEnabled,+receiver.bufferSolid,+!receiver.authority,+!w.routeGrant,+!receiver.donorMounted]:null
   const sealed=port?.noPublicRouting===true&&port?.closedPort==='m02.ridge-link.run.end'&&port?.externalCap?.id==='m02.ridge-link.saddle.limit'
   if(m.bypass||m.steps!==m.restored||a.fallback||g.fallbacks||g.vehicles!==5||g.lifts!==2||a.buffers.length!==2||!a.buffers.every(Boolean)||a.active!==106+a.wokenHandles-a.retiredHandles)bad.push('physical')
   if(navigator.onLine||q('#quality').selectedIndex!==2||q('#adaptive').checked)bad.push('settings')
   if(!sealed||old?.some(x=>!x)||k&&(!k.same||k.donor||k.shaft||k.hold))bad.push('receiver-or-service')
   if(l?.movingWithPin||l?.phase==='fault'||t?.fault)bad.push('rail')
   const r={doc,n,p:h.p,anim:h.anim,ground:h.grounded,busy:h.busy,hp:parseFloat(q('#hp')?.style.width),guide:q('#route')?.textContent,
    dialog:!!q('dialog[open]'),yard:buttons(ya),rail:buttons(ra),hint:show(ya)?ya.querySelector('output')?.textContent:null,
    dock:w?[w.status,w.grounded,w.mine.berth,w.mine.moving,w.passenger.xyz,w.mine.xyz]:undefined,
    old,stage:k?.phase,seat:k?.seat.phase,coach:k?{v:k.v,s:k.s,brake:k.brake,total:k.travel.totalM,legs:k.legs,permitted:k.permitted,hold:k.hold,
     blocked:k.blocked,berth:k.berth,same:k.same,foot:k.foot,stand:k.stand,edge:k.edge,sill:k.sill,player:k.player,body:k.body,deck:k.deck,
     floor:k.coachFloor,point:k.point,door:k.door,fixed:k.fixed,lock:k.lock,pass:k.seat,receiver:k.receiver,donor:k.donor,shaft:k.shaft,mine:k.mine,handles:k.handles}:null,
    cap,active,station:d.m02Station,phase:active?d.m02RidePhase:'',stock,s:stock[2][1],v:stock[2][2],
    railText:show(b)?b.textContent:'',call:t?.calling,dir:t?.direction,arm:t?.arm,railBody:t?.body,section:t?.block,fault:t?.fault,
    lift:l?.phase,side:l?.side,height:l?.y,dy:l?.dy,rider:l?.rider,owner:l?.owner,brake:l?.brake,pins:l?.pins,gate:l?.gate,permit:l?.permit,
    fit:l?.deckFit,grant:l?.emptyGrant,aligned:l?.align,points:z?.real,selected:z?.selected,pending:z?.pending,
    sealed,buffers:a.buffers.map(Number),fleet:[g.vehicles,g.lifts],solve:m.steps,restore:m.restored,bypass:m.bypass,
    phys:[a.active,a.wokenHandles,a.retiredHandles,g.owned,a.total],fallback:!!(a.fallback||g.fallbacks),fixedHigh:q('#quality').selectedIndex===2&&!q('#adaptive').checked,
    offline:!navigator.onLine,broken:bad.length?bad:undefined}
   console.log('wsFrame '+JSON.stringify(r))
  }catch(e){console.log('wsMonitor '+String(e));return}
  requestAnimationFrame(tick)
 }
 tick()
 },doc)
}
async function point(sel,enabled=true){
 const l=at(sel)
 await l.waitFor({state:'visible',timeout:25000})
 const get=()=>l.evaluate(b=>{
  const v=b.getBoundingClientRect(),w=v.width,h=v.height
  const test=(x,y)=>{const hit=document.elementFromPoint(x,y);return hit===b||b.contains(hit)}
  const pick=[[.5,.5],[.5,.25],[.5,.75],[.25,.5],[.75,.5]].map(([u,t])=>[v.x+w*u,v.y+h*t])
  const [x,y]=pick.find(([x,y])=>test(x,y))??pick[0]
  return {x,y,w,h,hit:test(x,y),center:test(...pick[0]),disabled:b.disabled,top:document.elementFromPoint(x,y)?.id||document.elementFromPoint(x,y)?.tagName,
   label:b.tagName==='BUTTON'?b.textContent.trim().slice(0,40):undefined}
 })
 let p=await get()
 if(!p.hit){await l.scrollIntoViewIfNeeded({timeout:26000});p=await get()}
 mark('point',{sel,...p})
 assert(p.hit&&p.w>0&&p.h>0&&(!enabled||!p.disabled),'target '+sel+' '+JSON.stringify(p))
 return p
}
const tap=async(sel,enabled=true)=>{
 assert(!drag)
 const p=await point(sel,enabled)
 await page.touchscreen.tap(p.x,p.y)
}
function waitFor(pred,limit=220,what='condition'){
 const from=n,born=doc
 return new Promise((resolve,reject)=>{
  const stop=(ok,x)=>{clearTimeout(timer);listeners.delete(wake);ok?resolve(x):reject(Error(x))}
  const late=()=>stop(false,'blocked '+what)
  let timer=setTimeout(late,150000)
  const wake=r=>{
    clearTimeout(timer);timer=setTimeout(late,150000)
    if(doc!==born||r.n-from>limit||crashes||errors.length||r.broken?.length)return stop(false,'guard '+what+' '+JSON.stringify([r.n,r.broken,r.p,r.stage,r.seat,r.v,r.railText,errors.length]))
    if(pred(r))stop(true,r)
  }
  listeners.add(wake);if(row)wake(row)
 })
}
const advance=steps=>{const to=n+steps;return waitFor(r=>r.n>=to,steps+72,'advance')}
function snap(label){
 if(!row){mark('no-frame',{label});return}
 const r=row
 mark('snapshot',{label,p:r.p,anim:r.anim,ground:r.ground,busy:r.busy,stage:r.stage,seat:r.seat,hint:r.hint,yard:r.yard,rail:r.rail,coach:r.coach,railText:r.railText,side:r.side,s:r.s,v:r.v,dir:r.dir,call:r.call,lift:r.lift,broken:r.broken})
}
const buttons=async()=>mark('ui',{buttons:await page.evaluate(()=>[...document.querySelectorAll('button,summary,input')].filter(b=>b.getClientRects().length).map(b=>[b.id||b.dataset.yard||b.dataset.m02||b.parentElement.id,b.textContent.trim().slice(0,28),b.disabled]))})
const shot=async label=>{
 assert(/^[a-z0-9-]+$/.test(label))
 try{const b=await page.screenshot({type:'png',timeout:38000});write(join(out,label+'.private.png'),b);mark('shot',{label,sha:sha(b)})}catch{mark('shot-missed',{label})}
}
const onMenu=async()=>{
 if(!await at('dialog[open]').count())await tap('#settings')
 if(!await at('#content[open]').count())await tap('#content > summary')
 await at('#importSave').waitFor({state:'visible',timeout:16000})
}
const loadFile=async()=>{
 assert(doc===1&&!imports)
 await onMenu()
 const pick=page.waitForEvent('filechooser',{timeout:40000})
 await tap('#importSave')
 const chooser=await pick
 assert.equal(await chooser.element().getAttribute('id'),'saveFile')
 await chooser.setFiles({name:'station.json',mimeType:'application/json',buffer:input})
 imports++
 const confirm='#previewPack button[data-action="confirm"]'
 await at(confirm).waitFor({timeout:30000})
 const msg=await at('#previewPack').innerText()
 mark('confirm',{msg,imports,fixture:sha(input)})
 assert(msg.includes('恢复并重启')&&msg.includes('1 个观景点')&&msg.includes('0 枚星光'))
}
const confirmFile=async()=>{
 assert(doc===1&&imports===1)
 const restart=page.waitForEvent('framenavigated',{predicate:f=>f===page.mainFrame(),timeout:90000})
 await tap('#previewPack button[data-action="confirm"]')
 await restart;await ready()
 assert(doc===2)
 await watch();await waitFor(r=>r.ground&&r.dock?.[1],120,'landing')
 assert(Math.hypot(...row.p.map((v,i)=>v-fixture.landing[i]))<.25)
 const s=await markStore('imported')
 assert(s.previous&&s.format===2&&s.quality===2&&!s.adaptive)
 snap('imported')
}
const exportCheck=async()=>{
 await onMenu();await tap('#exportSave')
 await page.waitForFunction(()=>/导出尚未就绪|系统中选择|下载存档|操作未完成/.test(document.querySelector('#packStatus').textContent),null,{timeout:35000})
 const status=await at('#packStatus').innerText()
 mark('export',{status});await markStore('export-attempt')
 await tap('#close');await at('dialog[open]').waitFor({state:'hidden',timeout:24000})
}
const refresh=async()=>{
 assert(doc===2&&imports===1&&!drag)
 await markStore('before-reload');snap('before-reload')
 await page.reload({waitUntil:'domcontentloaded',timeout:180000});await ready()
 assert(doc===3)
 await watch();await waitFor(r=>r.ground&&!r.busy,160,'restore')
 await markStore('after-reload');snap('after-reload')
}
const yard=k=>'#m02-unified-yard-controls [data-yard="'+k+'"]',rail=k=>'#m02-rail-controls [data-m02="'+k+'"]'
const enabled=(list,k)=>list?.some(([name,on])=>name===k&&on===1)
const ywait=(k,budget)=>waitFor(r=>enabled(r.yard,k),budget,'yard/'+k)
const act=async k=>{await tap(yard(k));await advance(6);snap('tap-'+k)}
async function command([op,...args]){
 switch(op){
 case 'read':return snap(args[0])
 case 'shot':return await shot(args[0])
 case 'ui':return await buttons()
 case 'tap':return await tap(...args)
 case 'store':return await markStore(args[0])
 case 'load':return await loadFile()
 case 'confirm':return await confirmFile()
 case 'export':return await exportCheck()
 case 'refresh':return await refresh()
 case 'watch':return await watch()
 case 'ready':return await ready()
 case 'steps':return await advance(...args)
 case 'yard':return await act(args[0])
 case 'until':await ywait(...args);return snap('enabled-'+args[0])
 case 'rail':await tap(rail(args[0]));await advance(6);return snap('rail-'+args[0])
 default:throw Error('unknown command '+op)
 }
}
let done=false
try{
 assert(fresh&&page.url()===game.entry)
 mark('meta',{fresh,viewport,boot:sha(read(boot)),engine:ctx.browser().version(),manifest:game.expected,length:game.validate().length,entry:game.entry})
 await ready();await markStore('fresh')
 while(!done){
  const file=join(out,'orders.jsonl')
  const todo=existsSync(file)?read(file,'utf8').split('\n').slice(0,-1):[]
  if(!todo[commands]){await delay(400);continue}
  const list=JSON.parse(todo[commands++])
  mark('batch',{commands,actions:list})
  for(const step of list){
   try{
    const [op,...args]=step
    mark('start',{step})
    if(op==='finish'){done=true;break}
    if(op==='drive'){
      const id=args[0];assert(/^[a-z]+$/.test(id))
      const mod=new URL('./'+id+'.mjs',import.meta.url)
      mark('driver',{id,code:sha(read(mod))})
      const run=(await import(mod.href)).default
      await run({tap,point,yard,rail,waitFor,ywait,advance,enabled,act,send,mark,snap,shot,markStore,
        next:()=>++seq,seen:()=>row,hold:id=>{drag=id},end},args.slice(1))
    }else await command(step)
    mark('done',{step})
   }catch(e){
    await end().catch(()=>{});mark('pause',{step,message:e.message.slice(0,260)})
    snap('pause');await buttons().catch(()=>{});break
   }
  }
  mark('await',{commands})
 }
 await markStore('final')
 mark('complete',{imports,pages,closes,crashes,extras,seen:seen.size,errors:errors.length,loadErrors,online:await page.evaluate(()=>navigator.onLine),manifest:game.validate().length,entry:page.url()===game.entry,browsers:ctx.pages().length})
}finally{
 await end().catch(()=>{})
 await ctx.close()
 mark('closed',{closes,crashes,errors:errors.length})
}

