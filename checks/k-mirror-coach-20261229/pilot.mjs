// External observer and trusted touch driver. Main script remains play.mjs --high.
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write,appendFileSync as append,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
import {join} from 'node:path'
import {homedir} from 'node:os'
import {setTimeout as delay} from 'node:timers/promises'
process.umask(0o077)
const {WS_OUT:out,CHROMIUM_BIN:browser,WS_STATION:station}=process.env
const game={entry:'https://appassets.androidplatform.net/index.html',expected:'41bd43c07a33c6ba583bd92fac18774ae8a87337bee21f25aa0d3a4fef0cdd16'}
const fixture={sha:'5352230252e643abde802e809c8e4cf5f7283f45b119d62b5b40932d0ddbe6eb',
 origin:[0,18.279682575062147,115],landing:[-61.764250117424474,31.24689663921701,-202.82183217151558]}
const sha=b=>createHash('sha256').update(b).digest('hex')
const boot=join(process.cwd(),'play.mjs')
const profile=join(homedir(),'.local/share/WindStars/R8-63-127K-Four-Mirror-K-Desktop-Test/Profile')
assert.deepEqual(process.argv.slice(1),[boot,'--high'])
assert.equal(sha(read(boot)),'80bcf02b9efc87f0c4df355cbf7ce5002bdaf1606642bf27347db712ce0dbacf')
assert.equal(sha(read(browser)),'78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121')
assert.equal(sha(read('web.manifest.json')),game.expected)
assert.equal(sha(read(station)),fixture.sha)
assert(!existsSync(profile)&&!existsSync(join(out,'events.jsonl'))&&homedir()===join(out,'home'))
const viewport={width:740,height:360}
let page,ctx,cdp,network,done=false,watching=false,closed=false
const errors=[],seen=new Set()
const args=['--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-audio-output','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
const {chromium}=createRequire(boot)('./runtime/index.js'),launch=chromium.launchPersistentContext
const slot='windstars.u01-g-m02-unified-copy-v2.windstars.save.2'
const original=['wind-stars:quest:1:cloud-harbor:dawn','wind-stars:quest:1:cloud-harbor:dusk',slot.replace('windstars.save.2','windstars.backup.pre2'),'windstars.save.2','wind-stars-v1','windstars.backup.pre2','windstars.backup.import','windstars.u01-g-copy-v2.windstars.save.2','windstars.u01-g-ridge-link-copy-v2.windstars.save.2']
const backup=slot.replace(/windstars.save.2$/,'windstars.backup.import')
const rolling=createHash('sha256')
let doc=0,n=0,samples=0,imports=0,crashes=0,extras=0,closes=0,row=null,seq=0,commands=0,drag=0
const pages=[],listeners=new Set(),loadErrors=[],clock=()=>new Date().toISOString()
function mark(kind,data={}){
 const line={k:kind,doc,n,utc:clock(),num:samples,hash:rolling.copy().digest('hex'),...data}
 append(join(out,'events.jsonl'),JSON.stringify(line)+'\n')
 if(!['prefix','point','input','move'].includes(kind))console.log(clock(),kind,doc,n,JSON.stringify(data).slice(0,365))
}
// Passive capture only. Chromium dispatches the actual pointer events.
chromium.launchPersistentContext=async function(dir,opt){
 assert(opt.offline&&opt.serviceWorkers==='block')
 assert(!opt.headless&&opt.chromiumSandbox&&opt.viewport===null&&opt.deviceScaleFactor===undefined)
 assert(dir===profile&&!existsSync(join(dir,'Default'))&&opt.executablePath==='/usr/bin/chromium')
 const c=await launch.call(this,dir,{...opt,executablePath:browser,headless:true,chromiumSandbox:false,
  viewport,deviceScaleFactor:1,args,isMobile:true,hasTouch:true,locale:'zh-CN'})
 chromium.launchPersistentContext=launch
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
   if(samples%50===0){mark('prefix',{network:network()});console.log(clock(),'AT',doc,n,r.stage,r.seat,r.p.map(x=>x.toFixed(2)),r.v,r.s,r.lift,r.call,r.bad)}
   for(const wake of [...listeners])wake(r)
  }
  if(s.startsWith('wsMonitor '))mark('monitor-failure',{message:s.slice(10,126)})
 })
 ctx=c;page=p
 const origin=new URL(game.entry).origin
 const records={requests:0,responses:0,external:0,nonread:0,worker:0,websocket:0,failed:0}
 p.on('request',r=>{records.requests++;if(new URL(r.url()).origin!==origin)records.external++;if(r.method()!=='GET'||r.postData())records.nonread++})
 p.on('requestfailed',()=>records.failed++)
 p.on('response',resp=>{records.responses++;if(resp.fromServiceWorker())records.worker++})
 p.on('websocket',()=>records.websocket++)
 network=()=>({...records})
 p.on('pageerror',()=>errors.push('pageerror'))
 p.on('response',r=>{if(new URL(r.url()).origin===new URL(game.entry).origin)seen.add(new URL(r.url()).pathname)})
 c.once('close',()=>{closed=true;mark('closed',{closes,crashes,errors:errors.length,done})})
 run().catch(e=>{mark('halt',{type:e.name,message:e.message.split('\n')[0].slice(0,120)});process.exitCode=1})
 .finally(async()=>{await end().catch(()=>{});if(!p.isClosed())await p.close({runBeforeUnload:true}).catch(()=>ctx.close())})
 return c
}
process.once('exit',()=>{if(!done||!closed||crashes||errors.length||closes!==1)process.exitCode=1})
const at=s=>page.locator(s),timeout=450000
const send=async(type,touchPoints)=>{
 if(!cdp){assert(doc===2&&type==='touchStart');cdp=await ctx.newCDPSession(page);mark('touch-session',{network:network()})}
 return cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
}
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
    adaptive:document.querySelector('#adaptive')?.checked,offline:!navigator.onLine,serviceWorker:!!navigator.serviceWorker?.controller,
    touch:[matchMedia('(pointer:coarse)').matches,navigator.maxTouchPoints],view:[innerWidth,innerHeight,devicePixelRatio],size:[c.width,c.height],lost:gl?.isContextLost(),
    p:h?.p,deck:j('m02UnifiedYard')?.originalStation,controls:document.querySelector('#importSave')?.hidden}
 })
 mark('ready',{...info,entry:page.url()===game.entry,network:network()})
 assert(!info.serviceWorker&&!network().external&&!network().worker&&!network().websocket&&!network().nonread)
 if(!info.offline)mark('browser-offline-indicator-hold')
 assert(info.ready==='1'&&!info.loading&&info.high===2&&info.touch[0]&&info.touch[1]>0&&!info.lost&&page.url()===game.entry)
 if(doc>1)assert(!info.adaptive)
 return info
}
async function watch(){
 assert(doc===2&&!watching);watching=true
 await page.evaluate(doc=>{
 const q=s=>document.querySelector(s),c=q('#world'),d=c.dataset,j=k=>JSON.parse(d[k]??'null')
 let prev=-1,serial=0
 function tick(){
  try{
   const a=c.__p0SealedRead(),n=a.steps
   const trace=c.__p0Frames55(serial)
   if(trace.length)serial=trace.at(-1).serial
   if(n===prev){requestAnimationFrame(tick);return}
   prev=n
   const g=c.__p0Guard53(),m=c.__p0SolverRead(),h=c.c03ReadOnly,stock=j('m02DualTrains'),w=j('m02UnifiedYard'),k=j('m02Coach'),port=j('m02TideShaft')
   const active=d.m02DualActive==='m02.ridge-tide',t=active?j('m02TideCall'):null,l=active?j('m02LiftRide'):null,z=active?j('m02TideSwitch'):null
   const ya=q('#m02-unified-yard-controls'),ra=q('#m02-rail-controls'),b=ra?.querySelector('[data-m02="call"]')
   const show=e=>!!e?.getClientRects().length,buttons=s=>[...s?.querySelectorAll('button')??[]].filter(show).map(e=>[e.dataset.yard||e.dataset.m02||e.dataset.m02Shaft||e.dataset.m02Destination||'',e.disabled?0:1])
   const receiver=w?.receiver,cap=d.m02AvatarCollider==='true',bad=[]
   const old=receiver?[+receiver.closed,+receiver.bufferEnabled,+receiver.bufferSolid,+!receiver.authority,+!w.routeGrant,+!receiver.donorMounted]:null
   const sealed=port?.noPublicRouting===true&&port?.closedPort==='m02.ridge-link.run.end'&&port?.externalCap?.id==='m02.ridge-link.saddle.limit'
   if(m.bypass||m.steps!==n||m.steps!==m.restored||a.fallback||g.fallbacks||g.vehicles!==5||g.lifts!==2||a.buffers.length!==2||!a.buffers.every(Boolean))bad.push('physical')
   if(q('#quality').selectedIndex!==2||q('#adaptive').checked)bad.push('settings')
   if(!sealed||old?.some(x=>!x)||k&&(!k.same||k.donor||k.shaft||k.hold))bad.push('receiver-or-service')
   if(l?.movingWithPin||l?.phase==='fault'||t?.fault)bad.push('rail')
   const perf=trace.at(-1)
   const r={doc,n,stamp:performance.now(),size:[c.width,c.height],lost:c.getContext('webgl2').isContextLost(),diag:['copy','summary','raw'].every(id=>!q('#ws-full-perf-'+id).getClientRects().length),perf:perf?.ownerSteps===n?perf:null,p:h.p,anim:h.anim,ground:h.grounded,busy:h.busy,hp:parseFloat(q('#hp')?.style.width),guide:q('#route')?.textContent,
    dialog:!!q('dialog[open]'),yard:buttons(ya),rail:buttons(ra),hint:show(ya)?ya.querySelector('output')?.textContent:null,
    dock:w?[w.status,w.grounded,w.mine.berth,w.mine.moving,w.passenger.xyz,w.mine.xyz]:undefined,
    old,stage:k?.phase,seat:k?.seat.phase,coach:k?{id:k.id,v:k.v,s:k.s,brake:k.brake,total:k.travel.totalM,legs:k.legs,permitted:k.permitted,hold:k.hold,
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
 await l.waitFor({state:'visible',timeout})
 const get=()=>l.evaluate(b=>{
  const v=b.getBoundingClientRect(),w=v.width,h=v.height
  const test=(x,y)=>{const hit=document.elementFromPoint(x,y);return hit===b||b.contains(hit)}
  const pick=[[.5,.5],[.5,.25],[.5,.75],[.25,.5],[.75,.5]].map(([u,t])=>[v.x+w*u,v.y+h*t])
  const [x,y]=pick.find(([x,y])=>test(x,y))??pick[0]
  return {x,y,w,h,hit:test(x,y),center:test(...pick[0]),disabled:b.disabled,top:document.elementFromPoint(x,y)?.id||document.elementFromPoint(x,y)?.tagName,
   label:b.tagName==='BUTTON'?b.textContent.trim().slice(0,40):undefined}
 })
 let p=await get()
 if(!p.hit){await l.scrollIntoViewIfNeeded({timeout});p=await get()}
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
 await at('#importSave').waitFor({state:'visible',timeout})
}
const loadFile=async()=>{
 assert(doc===1&&!imports)
 await onMenu()
 const pick=page.waitForEvent('filechooser',{timeout})
 await tap('#importSave')
 const chooser=await pick
 assert.equal(await chooser.element().getAttribute('id'),'saveFile')
 await chooser.setFiles(station,{timeout})
 imports++
 const confirm='#previewPack button[data-action="confirm"]'
 await at(confirm).waitFor({timeout})
 const msg=await at('#previewPack').innerText()
 mark('confirm',{msg,imports,fixture:sha(read(station))})
 assert(msg.includes('恢复并重启')&&msg.includes('2 个观景点')&&msg.includes('3 枚星光'))
}
const confirmFile=async()=>{
 assert(doc===1&&imports===1)
 const restart=page.waitForEvent('framenavigated',{predicate:f=>f===page.mainFrame(),timeout})
 await tap('#previewPack button[data-action="confirm"]')
 await restart;await ready()
 assert(doc===2)
 await watch();await waitFor(r=>r.ground&&r.dock?.[1],120,'landing')
 assert(Math.hypot(...row.p.map((v,i)=>v-fixture.landing[i]))<.25)
 const s=await markStore('imported')
 assert(s.previous&&s.format===2&&s.quality===2&&!s.adaptive&&s.location.yaw===0&&s.counts[1]===3)
 snap('imported')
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
 case 'store':return await markStore(args[0])
 case 'load':return await loadFile()
 case 'confirm':return await confirmFile()
 case 'steps':return await advance(...args)
 case 'yard':return await act(args[0])
 case 'until':await ywait(...args);return snap('enabled-'+args[0])
 case 'rail':await tap(rail(args[0]));await advance(6);return snap('rail-'+args[0])
 default:throw Error('unknown command '+op)
 }
}
async function run(){
 await page.waitForURL(game.entry,{waitUntil:'domcontentloaded',timeout})
 await page.waitForFunction(()=>document.body?.dataset.ready==='1'&&!document.querySelector('dialog[open]')&&
  document.getElementById('quality').selectedIndex===2&&document.getElementById('world').__p0SealedRead().steps>=18,null,{timeout:760000})
 mark('meta',{fresh:true,viewport,boot:sha(read(boot)),engine:ctx.browser().version(),manifest:game.expected,length:101,entry:game.entry,cli:'node play.mjs --high',testArgument:false})
 await ready();const start=await markStore('fresh')
 assert(!start.previous&&start.counts[1]===0)
 let lastCommand=Date.now()
 while(!done){
  const file=join(out,'orders.jsonl')
  const todo=existsSync(file)?read(file,'utf8').split('\n').slice(0,-1):[]
  if(!todo[commands]){assert(Date.now()-lastCommand<1200000,'idle timeout');await delay(600);continue}
  const list=JSON.parse(todo[commands++])
  mark('batch',{commands,actions:list})
  for(const step of list){
   try{
    const [op,...args]=step
    mark('start',{step})
    if(op==='finish'){done=true;break}
    if(op==='drive'){
      const id=args[0];assert(['walk','journey','driving','rail'].includes(id))
      const mod=new URL('./'+id+'.mjs',import.meta.url)
      mark('driver',{id,code:sha(read(mod))})
      const run=(await import(mod.href)).default
      await run({tap,point,yard,rail,waitFor,ywait,advance,enabled,act,send,mark,snap,shot,markStore,
        next:()=>++seq,seen:()=>row,hold:id=>{drag=id},end},args.slice(1))
    }else await command(step)
    mark('done',{step})
   }catch(e){
    await end().catch(()=>{});mark('pause',{step,message:e.message.split('\n')[0].replaceAll(out,'[isolated]').slice(0,220)})
    snap('pause');await buttons().catch(()=>{});break
   }
  }
  lastCommand=Date.now();mark('await',{commands})
 }
 await markStore('final')
 mark('complete',{network:network(),imports,pages,closes,crashes,extras,seen:seen.size,errors:errors.length,loadErrors,online:await page.evaluate(()=>navigator.onLine),manifest:sha(read('web.manifest.json')),entry:page.url()===game.entry,browsers:ctx.pages().length})
 assert(!network().external&&!network().worker&&!network().websocket&&!network().nonread)
 assert(imports===1&&pages.length===2&&pages.every(Boolean)&&doc===2&&closes===0&&!crashes&&!extras&&!errors.length&&!loadErrors.length)
}
