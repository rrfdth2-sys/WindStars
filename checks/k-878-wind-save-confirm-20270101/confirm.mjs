// Confirm the previous isolated receiver exactly once. No change to game code or storage by this driver.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {setTimeout as delay} from 'node:timers/promises'
process.umask(0o077)
const [stage,root,oldHome,base,newGame,browser,receiver,budget]=process.argv.slice(2)
const proof=JSON.parse(fs.readFileSync(path.join(base,'identity.json')))
const closed=JSON.parse(fs.readFileSync(path.join(base,'sealed.json'))).receiver
const cold=stage==='cold'
assert(cold||stage==='confirm')
const J=JSON.stringify, sha=b=>createHash('sha256').update(b).digest('hex'),fileSHA=f=>sha(fs.readFileSync(f))
const parent=(home,name)=>path.join(home,'.local/share/WindStars',name)
const from=parent(oldHome,proof.oldProfile),dir=parent(receiver,proof.newProfile),boot=path.join(newGame,'play.mjs')
const download=path.join(from,'Downloads/WindStars/Desktop-DryBank-P1')
assert.equal(process.env.HOME,receiver)
assert.equal(fileSHA(boot),proof.newLauncher)
assert.equal(fileSHA(browser),proof.browser)
assert(fs.lstatSync(path.join(dir,'Profile/Default')).isDirectory())
const {openWorld,entry,expected}=await import(pathToFileURL(boot))
assert.equal(expected,proof.newWeb)
assert.equal(entry,'https://appassets.androidplatform.net/index.html')
const test={browser,directory:dir,viewport:{width:800,height:400},touch:true,args:[
 '--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding',
 '--disable-audio-output','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-first-run']}
const start=Date.now(),fd=fs.openSync(path.join(root,stage+'.jsonl'),'wx',0o600)
function emit(event,data={}){
 const ms=Date.now()-start
 fs.writeSync(fd,J({event,ms,...data})+'\n')
 if(!['frame','input'].includes(event))console.log(stage,ms,event,J(data).slice(0,115))
}
const fingerprint=s=>s==null?null:{bytes:Buffer.byteLength(s),sha:sha(s)}
const xzDist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const pos=f=>[f.p[0],f.p[2]]
const pfx='windstars.mirror-perf.127k.windstars.u01-g-m02-unified-copy-v2.'
const labels=['main','mirror','backup','pre2']
const keys=['windstars.save.2','wind-stars-v1','windstars.backup.import','windstars.backup.pre2'].map(k=>pfx+k)
const code=x=>sha(J(x))
function brief(raw) {
 if(!raw)return null
 const d=JSON.parse(raw),{position,clock,...stable}=d
 return {...fingerprint(raw),schema:d.saveSchemaVersion,region:position?.region,layer:position?.layer,
  xz:position&&[position.xyz[0],position.xyz[2]+115],heightLocal:position?.xyz[1],yaw:position?.yaw,
  hour:clock.hour,elapsed:clock.elapsed,quality:d.prefs.quality,adaptive:d.prefs.adaptive,
  stars:d.stars,visits:d.visits,unlocked:d.unlocked,items:d.items.length,quests:d.quests.length,
  stable:code(stable),rewards:code([d.unlocked,d.visits,d.stars,d.quests,d.items]),
  fields:Object.fromEntries(Object.entries(d).map(([k,v])=>[k,code(v)]))}
}
function earned(q){
 assert.equal(q.schema,2);assert.equal(q.layer,'L+1');assert.equal(q.region,'windstars.base.site.meadow')
 assert.equal(q.stable,proof.stable);assert.equal(q.rewards,proof.rewards)
 assert.deepEqual(q.stars,['windstars.base.star.030']);assert.deepEqual(q.visits,['windstars.base.trail.wind'])
 assert.deepEqual(q.unlocked,proof.unlocked);assert(q.quality===2&&!q.adaptive)
}
function exported(){
 const files=fs.readdirSync(download)
 assert(files.length===1 && /^WindStars-save-[a-f0-9]{32}\.json$/.test(files[0]))
 const f=path.join(download,files[0]),stat=fs.lstatSync(f)
 assert(stat.isFile()&&!stat.isSymbolicLink()&&stat.size<=1048576)
 const b=fs.readFileSync(f),e=JSON.parse(b)
 assert.equal(e.kind,'windstars-save');assert.equal(sha(e.payload),e.sha256)
 assert.deepEqual(Object.keys(e).sort(),['kind','payload','sha256'])
 assert(b.equals(Buffer.from(J(e))))
 const main=brief(e.payload);earned(main)
 return {file:f,report:{...fingerprint(b),nameSHA:sha(files[0]),main}}
}
const source=exported()
assert.equal(source.report.bytes,719)
assert.equal(source.report.sha,'9f85931eeaf3158256c0b6600146bd6648e75fdd8bec9944f13e937bc837a856')
assert.equal(source.report.main.sha,'098fc7c8466ef597ccc8f24c418bd1fd2b1139b410671413fcc9de6a1eadb848')
const input=[],writes=[],tickets=[],frames=[],downloads=[]
let opened,page,ctx,cdp,active=false,nav=0,picks=0,doc=0,latest
const prior=step=>fs.readFileSync(path.join(root,step+'.jsonl'),'utf8').trim().split('\n').map(x=>JSON.parse(x))
const wait=async(pred,msg,deadline=60000)=>{
 const t=Date.now()
 while(!pred()){
  if(opened?.errors.length||Date.now()-t>deadline)throw Error('wait '+msg)
  await delay(40)
 }
}
async function books(name){
 const a=await page.evaluate(k=>k.map(x=>localStorage.getItem(x)),keys)
 const q={main:brief(a[0]),mirror:fingerprint(a[1]),backup:brief(a[2]),pre2:fingerprint(a[3])}
 emit('books',{name,...q})
 assert(q.main&&q.pre2===null)
 if(a[1])assert.deepEqual(JSON.parse(a[1]),{open:[0],found:q.main.stars.length?[29]:[]})
 return q
}
function monitor(){
 const $=s=>document.querySelector(s),c=$('#world')
 for(const type of ['pointerdown','pointerup','pointercancel','click','change']){
  document.addEventListener(type,e=>{
   const b=e.target.closest('button,input,summary,#stick')||e.target
   const hit=type==='change'||b.contains(document.elementFromPoint(e.clientX,e.clientY))
   const key=b.dataset.action||b.id||b.tagName
   console.log('WS_T '+JSON.stringify({type,key,hit,trusted:e.isTrusted,device:e.pointerType,x:e.clientX,y:e.clientY,bytes:b.files?.[0]?.size}))
  },{capture:true,passive:true})
 }
 let n=-1
 function track(){
  const a=c.__p0SealedRead(),h=c.c03ReadOnly
  if(a.steps!==n){
   n=a.steps
   console.log('WS_F '+JSON.stringify({n,p:h.p,anim:h.anim,busy:h.busy,ground:h.grounded,hp:parseFloat($('#hp').style.width),cap:c.dataset.m02AvatarCollider==='true',
    phase:c.dataset.m02RidePhase,axis:$('#stick').firstElementChild.style.transform,dialog:!!$('dialog[open]'),
    count:$('#count').textContent,level:$('#en').textContent,high:$('#quality').selectedIndex===2&&!$('#adaptive').checked,
    buffers:a.buffers,bones:h.bones,clips:h.clips.length}))
  }
  requestAnimationFrame(track)
 }
 track()
 return {ready:document.body.dataset.ready,gl:!!c.getContext('webgl2'),touch:navigator.maxTouchPoints,visible:document.visibilityState,size:[c.width,c.height]}
}
function listen(){
 page.on('console',m=>{
  const t=m.text()
  if(t.startsWith('WS_T ')){const q=JSON.parse(t.slice(5));input.push(q);emit('input',{doc,...q})}
  if(t.startsWith('WS_F ')){latest=JSON.parse(t.slice(5));frames.push(latest);emit('frame',{doc,...latest})}
 })
 page.on('framenavigated',f=>{if(f===page.mainFrame()){nav++;latest=null;emit('navigation',{nav,valid:f.url()===entry})}})
 page.on('filechooser',()=>picks++)
 page.on('response',r=>{
  const req=r.request(),name=req.headers()['x-windstars-save']
  if(!name)return
  const result=r.headers()['x-windstars-save']||'-',ticket=/^WindStars-save-[a-f0-9]{32}\.json$/.test(result)
  const q={status:r.status(),method:req.method(),noBody:req.postDataBuffer()===null,code:ticket?'ticket':result,nameSHA:sha(ticket?result:name)}
  tickets.push(q);emit('ticket',q)
 })
 page.on('download',d=>{
  const q={local:d.url().startsWith('blob:https://appassets.androidplatform.net/'),nameSHA:sha(d.suggestedFilename())}
  downloads.push(q);emit('download',q)
 })
}
async function storage(){
 cdp=await ctx.newCDPSession(page)
 for(const kind of ['domStorageItemUpdated','domStorageItemAdded','domStorageItemRemoved']){
  cdp.on('DOMStorage.'+kind,e=>{
   const i=keys.indexOf(e.key)
   if(i<0||!e.storageId.isLocalStorage||e.storageId.securityOrigin!==new URL(entry).origin)return
   const info={doc,role:labels[i],kind,before:fingerprint(e.oldValue),after:fingerprint(e.newValue)}
   if(i===0||i===2){
    info.current=e.newValue?brief(e.newValue):null
    info.previousStable=e.oldValue?brief(e.oldValue).stable:null
   }
   writes.push(info);emit('write',info)
  })
 }
 await cdp.send('DOMStorage.enable')
}
const feet=f=>f&&f.ground&&f.cap&&!f.busy&&f.anim==='idle'&&!f.axis&&!f.dialog&&f.hp===100&&f.high
async function ready(){
 doc++;latest=null
 const q=await page.evaluate(monitor)
 emit('ready',{doc,...q})
 assert(q.ready==='1'&&q.gl&&q.touch>0&&q.visible==='visible'&&page.url()===entry)
 await wait(()=>feet(latest)&&latest.n>=18,'settle',115000)
 const f=latest
 emit('settled',{doc,...f})
 assert(f.bones===65&&f.clips===28)
 if(cold||doc===2){
  assert.equal(f.count.trim(),'1');assert(f.level.startsWith('L+1'))
  assert(xzDist(pos(f),proof.sourceXZ)<.08)
 }else assert.equal(f.count.trim(),'0')
 return f
}

const room=()=>Number(budget)*1000-(Date.now()-start)
// Inspect a visible hit before requesting any scrolling. No programmatic control activation.
async function target(selector,label){
 const hit=async()=>page.evaluate(s=>{
  const a=document.querySelector(s)
  if(!a||a.disabled||!a.checkVisibility({opacityProperty:true,visibilityProperty:true}))return null
  const r=a.getBoundingClientRect()
  for(const [u,v]of [[.5,.5],[.3,.3],[.5,.2],[.5,.82],[.7,.5]]){
   const x=Math.round(r.left+r.width*u),y=Math.round(r.top+r.height*v)
   if(x<1||y<1||x>=innerWidth||y>=innerHeight)continue
   if(a.contains(document.elementFromPoint(x,y)))return {x,y,label:a.textContent.trim().slice(0,72),enabled:!a.disabled}
  }
  return null
 },selector)
 let t=await hit(),scrolled=false
 if(!t){
  await page.locator(selector).scrollIntoViewIfNeeded({timeout:85000})
  scrolled=true;t=await hit()
 }
 emit('target',{selector,t,scrolled})
 assert(t&&t.enabled&&t.label.includes(label),'missing hit: '+selector)
 return t
}
async function tap(selector,label=''){
 const t=await target(selector,label)
 const a=input.length
 await page.touchscreen.tap(t.x,t.y)
 await wait(()=>input.length>=a+3,selector,30000)
 const seen=input.slice(a,a+3)
 assert.deepEqual(seen.map(q=>q.type),['pointerdown','pointerup','click'])
 assert(seen.every(q=>q.trusted&&q.device==='touch'&&q.hit))
}
const shortWait=async pred=>page.waitForFunction(pred,null,{polling:110,timeout:100000})
function empty(b){
 assert(b&&b.stars.length===0&&b.visits.length===0&&b.items===0&&b.quests===0)
 assert(b.layer==='L0'&&b.quality===2&&!b.adaptive&&b.schema===2&&b.region==='windstars.base.site.meadow')
}
const snap=v=>({sha:v.sha,bytes:v.bytes})
async function migrate(){
 await tap('#settings')
 await shortWait(()=>!!document.querySelector('dialog[open] #options:not([hidden])'))
 await tap('#content > summary','世界扩展与存档')
 await shortWait(()=>document.querySelector('#content')?.open===true)
 const before=await books('before-choose')
 empty(before.main)
 assert(!before.backup&&!before.pre2&&before.mirror.sha===closed.mirrorLast.sha)
 const checkpoint=writes.length
 const [fc]=await Promise.all([page.waitForEvent('filechooser',{timeout:140000}),tap('#importSave','导入存档')])
 assert.equal(await fc.element().getAttribute('id'),'saveFile')
 assert(!fc.isMultiple())
 await fc.setFiles(source.file)
 const yes='#previewPack [data-action="confirm"]'
 await shortWait(()=>!!document.querySelector('#previewPack [data-action="confirm"]')||document.querySelector('#packStatus').textContent.includes('未完成'))
 const preview=await page.evaluate(()=>({
  text:document.querySelector('#previewPack p')?.textContent,
  status:document.querySelector('#packStatus').textContent,
  enabled:!document.querySelector('#importSave').disabled,
  labels:[...document.querySelectorAll('#previewPack button')].map(b=>b.textContent)
 }))
 emit('preview',{...preview,picks,writes:writes.length-checkpoint,nameSHA:source.report.nameSHA,sha:source.report.sha,bytes:source.report.bytes})
 assert.equal(preview.text,'导入存档 · 1 个观景点 / 1 枚星光。当前进度将先备份。')
 assert.deepEqual(preview.labels,['恢复并重启','取消'])
 assert(preview.enabled&&!preview.status.includes('未完成'))
 assert(picks===1&&input.some(e=>e.key==='saveFile'&&e.type==='change'&&e.trusted&&e.bytes===719))
 assert.deepEqual(await books('preview'),before)
 assert.equal(checkpoint,writes.length)
 emit('confirm-request',{remainingMs:room(),priorWrites:checkpoint})
 await Promise.all([page.waitForEvent('domcontentloaded',{timeout:210000}),tap(yes,'恢复并重启')])
 emit('reload',{entry:page.url()===entry,nav})
 await page.waitForFunction(()=>document.body?.dataset.ready==='1'||document.querySelector('#loading')?.textContent?.includes('失败'),null,{polling:125,timeout:245000})
 assert.equal(nav,1)
 const f=await ready()
 const q=await books('after-reload')
 earned(q.main);empty(q.backup)
 const list=writes.slice(checkpoint)
 const k=list.findIndex(r=>r.role==='backup')
 const primary=list.findIndex(r=>r.role==='main'&&r.after?.sha===source.report.main.sha)
 const mirror=list.findIndex(r=>r.role==='mirror'&&r.after?.sha===proof.sourceMirror)
 const preSaved=list.slice(0,k)
 const last=preSaved.length?preSaved.at(-1).current:before.main
 emit('confirmed',{k,primary,mirror,roles:list.map(x=>x.role),lastEmpty:last?.sha,backup:q.backup?.sha,
  previewEmpty:before.main.sha,sourceMain:source.report.main.sha,backupSameAsPreview:q.backup?.sha===before.main.sha,
  dxz:xzDist(pos(f),source.report.main.xz),deltaHour:q.main.hour-source.report.main.hour,layer:f.level})
 assert(k>=0&&primary===k+1&&mirror>primary,'restore ordering')
 assert.equal(list.filter(r=>r.role==='backup').length,1)
 for(const s of preSaved){assert.equal(s.role,'main');empty(s.current)}
 assert.deepEqual(q.backup,last)
 assert.equal(last.stable,before.main.stable)
 assert.equal(list[k].before,null)
 assert.deepEqual(list[k].after,snap(last))
 assert.deepEqual(list[primary].before,snap(q.backup))
 assert.deepEqual(list[primary].after,snap(source.report.main))
 assert.deepEqual(list[mirror].before,before.mirror)
 assert.equal(q.mirror?.sha,proof.sourceMirror)
 assert.deepEqual(q.mirror,list[mirror].after)
 assert(list.every(r=>r.role!=='pre2'))
 return q
}
async function walk(f){
 const pt=await page.evaluate(()=>{
  const el=document.querySelector('#stick')
  const b=el.getBoundingClientRect(),x=b.left+b.width*.5,y=b.top+b.height*.345
  return {x,y,id:52,hit:el.contains(document.elementFromPoint(x,y))}
 })
 assert(pt.hit);delete pt.hit;emit('stick-press',{n:latest.n,...pt})
 const at=input.length,first=frames.length
 const gap=()=>xzDist(pos(f),pos(latest))
 try{
  active=true;await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[pt]})
  await wait(()=>gap()>=1.06||latest.n-f.n>=85||!latest.ground,'walk',105000)
 }finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});active=false}
 const released=latest
 await wait(()=>feet(latest)&&latest.n>=released.n+18,'brake',90000)
 const end=latest
 const rows=frames.slice(first),controls=input.slice(at)
 emit('step',{start:f.n,released:released.n,stop:end.n,from:f.p,to:end.p,moved:gap(),lost:rows.filter(x=>!x.ground).map(x=>x.n),observed:rows.length})
 assert(gap()>.5&&gap()<3&&end.p[2]<f.p[2]&&rows.every(x=>x.ground&&x.cap&&x.high&&!x.dialog&&x.hp===100))
 assert(controls.some(e=>e.type==='pointerdown')&&controls.some(e=>e.type==='pointerup')&&controls.every(e=>e.key==='stick'&&e.trusted))
}

async function run(){
 emit('opening',{stage,expected,sourceMain:source.report.main.sha,boot:fileSHA(boot),high:true})
 opened=await openWorld({high:true,test});ctx=opened.ctx;page=opened.page
 assert(page.url()===entry&&ctx.pages().length===1&&!opened.fresh&&opened.seen.has('liora.glb'))
 assert.deepEqual(fs.readdirSync(path.dirname(dir)),[proof.newProfile])
 page.setDefaultTimeout(110000)
 emit('opened',{stage,version:ctx.browser().version(),fresh:opened.fresh,offline:true,files:opened.seen.size})
 listen();await storage()
 const f=await ready(),initial=await books('opened')
 if(!cold){
  empty(initial.main)
  assert.equal(initial.mirror?.sha,closed.mirrorLast.sha);assert(!initial.backup)
  const q=await migrate()
  emit('same-process-restored',{remainingMs:room(),backup:q.backup.sha})
 }else{
  const restored=prior('confirm').find(e=>e.event==='books'&&e.name==='after-reload')
  earned(initial.main);assert.deepEqual(initial.backup,restored.backup)
  assert.equal(initial.mirror?.sha,proof.sourceMirror)
  emit('cold-restored',{n:f.n,fromExport:xzDist(pos(f),source.report.main.xz),fromDisk:xzDist(pos(f),initial.main.xz),deltaHour:initial.main.hour-source.report.main.hour,remainingMs:room()})
  if(room()>106000){
   await walk(latest)
   const moved=await books('after-step')
   earned(moved.main);assert.deepEqual(moved.backup,restored.backup)
   assert.equal(moved.mirror?.sha,proof.sourceMirror)
  }else emit('skip-walk',{remainingMs:room()})
 }
 assert.deepEqual(exported().report,source.report)
 assert(opened.errors.length===0&&nav===Number(!cold)&&picks===Number(!cold)&&downloads.length===0)
 emit('complete',{stage,nav,picks,errors:opened.errors.length,events:input.length,remainingMs:room()})
}
try{await run()}catch(e){
 emit('failure',{name:e.name,reason:String(e.message||e).split('\n')[0].replace(/[/][^ ]+/g,'[private]').slice(0,125),at:String(e.stack).match(/confirm\.mjs:\d+:\d+/)?.[0]})
 process.exitCode=1
}finally{
 if(ctx){
  const br=ctx.browser()
  try{
   if(active)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
   if(!page.isClosed()){
    const done=page.waitForEvent('close',{timeout:40000})
    await page.close({runBeforeUnload:true});await done
   }
  }finally{await ctx.close();emit('closed',{stage,closed:page.isClosed(),disconnected:!br.isConnected(),errors:opened.errors.length})}
 }
 fs.closeSync(fd)
}
